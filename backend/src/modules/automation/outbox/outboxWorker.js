import { randomUUID } from "node:crypto";
import outboxRepository from "./outboxRepository.js";
import {
    readOutboxConfig,
    computeBackoffMs,
    isPermanentError,
    sanitizeError
} from "./outboxConfig.js";

// Outbox dispatch worker.
//
// Each pass claims due records one at a time (atomic claim with a lease),
// hands the stored payload to automation's publishEvent() and records the
// outcome:
//   * accepted (including "already processed")  -> DISPATCHED
//   * transient error, attempts left            -> PENDING, retried later
//   * permanent error or attempts exhausted     -> FAILED (kept for review)
//
// A record is marked DISPATCHED only after publishEvent() returns, which
// means automation has durably stored the ActivityEvent. If the process
// stops in between, the lease expires and the record is dispatched again;
// automation deduplicates by eventId and (eventId, rule) execution keys, so
// no action runs twice. Uncertain delivery outcomes are handled inside
// automation (UNCERTAIN executions are never retried automatically).

export function createOutboxWorker({
    repository = outboxRepository,
    dispatch,
    config = readOutboxConfig(),
    clock = () => new Date(),
    workerId = `outbox_${randomUUID().slice(0, 8)}`,
    logger = console
} = {}) {
    if (typeof dispatch !== "function") {
        throw new TypeError("createOutboxWorker requires a dispatch(payload) function.");
    }

    let timer = null;
    let running = false;
    let stopped = true;

    async function handle(record) {
        try {
            await dispatch(record.payload);

            await repository.markDispatched(record._id, { workerId, now: clock() });

            return "dispatched";
        } catch (error) {
            const safe = sanitizeError(error);
            const now = clock();

            if (isPermanentError(error) || record.attempts >= config.maxAttempts) {
                await repository.markFailed(record._id, { workerId, now, error: safe });
                logger.warn?.(`Outbox event ${record.eventId} failed: ${safe.message}`);

                return "failed";
            }

            const delay = computeBackoffMs(record.attempts, config);

            await repository.scheduleRetry(record._id, {
                workerId,
                nextAttemptAt: new Date(now.getTime() + delay),
                error: safe
            });

            return "retried";
        }
    }

    // One pass over due records. Returns a summary, or null if a pass is
    // already running.
    async function tick({ limit = config.batchSize } = {}) {
        if (running) return null;

        running = true;

        const summary = { claimed: 0, dispatched: 0, retried: 0, failed: 0 };

        try {
            while (summary.claimed < limit) {
                const record = await repository.claimNext({
                    now: clock(),
                    workerId,
                    leaseMs: config.leaseMs
                });

                if (!record) break;

                summary.claimed += 1;
                summary[await handle(record)] += 1;
            }

            return summary;
        } catch (error) {
            // A failed pass never crashes the server; the next pass resumes.
            logger.error?.("Outbox worker pass failed:", sanitizeError(error).message);

            return summary;
        } finally {
            running = false;
        }
    }

    function schedule() {
        if (stopped) return;

        timer = setTimeout(async () => {
            await tick();
            schedule();
        }, config.intervalMs);

        timer.unref?.();
    }

    return {
        workerId,
        tick,

        start() {
            if (!stopped) return;

            stopped = false;
            schedule();
        },

        stop() {
            stopped = true;
            clearTimeout(timer);
            timer = null;
        },

        get isRunning() {
            return !stopped;
        }
    };
}

export default createOutboxWorker;
