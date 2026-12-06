import { randomUUID } from "node:crypto";
import outboxRepository from "./outboxRepository.js";
import {
    readOutboxConfig,
    computeBackoffMs,
    isPermanentError,
    sanitizeError
} from "./outboxConfig.js";

export function createOutboxWorker({
    repository = outboxRepository,
    dispatch,
    config = readOutboxConfig(),
    clock = () => new Date(),
    workerId = `outbox_${randomUUID().slice(0, 8)}`,
    logger = console
} = {}) {
    if (typeof dispatch !== "function") {
        throw new TypeError(
            "createOutboxWorker requires a dispatch(payload) function."
        );
    }

    let timer = null;
    let activePass = null;
    let stopped = true;
    let stopping = false;
    let stopRequested = false;

    async function handle(record, claimId) {
        try {
            await dispatch(record.payload);
        } catch (error) {
            const safe = sanitizeError(error);
            const now = clock();

            if (
                isPermanentError(error) ||
                record.attempts >= config.maxAttempts
            ) {
                const failed = await repository.markFailed(
                    record._id,
                    {
                        workerId: claimId,
                        now,
                        error: safe
                    }
                );

                if (!failed) return "lostLease";

                logger.warn?.(
                    `Outbox event failed: ${safe.code ?? "DISPATCH_FAILED"}`
                );

                return "failed";
            }

            const delay = computeBackoffMs(
                record.attempts,
                config
            );

            const retried = await repository.scheduleRetry(
                record._id,
                {
                    workerId: claimId,
                    nextAttemptAt: new Date(
                        now.getTime() + delay
                    ),
                    error: safe
                }
            );

            return retried ? "retried" : "lostLease";
        }

        const dispatched = await repository.markDispatched(
            record._id,
            {
                workerId: claimId,
                now: clock()
            }
        );

        return dispatched ? "dispatched" : "lostLease";
    }

    async function tick({
        limit = config.batchSize
    } = {}) {
        if (activePass || stopping || stopRequested) {
            return null;
        }

        activePass = Promise.resolve().then(async () => {
            const summary = {
                claimed: 0,
                dispatched: 0,
                retried: 0,
                failed: 0,
                lostLease: 0
            };

            try {
                if (stopRequested) return summary;

                if (
                    typeof repository.failExhaustedEvents ===
                    "function"
                ) {
                    await repository.failExhaustedEvents({
                        now: clock(),
                        maxAttempts: config.maxAttempts
                    });
                }

                while (
                    !stopRequested &&
                    summary.claimed < limit
                ) {
                    const claimId =
                        `${workerId}_${randomUUID()}`;

                    const record = await repository.claimNext({
                        now: clock(),
                        workerId: claimId,
                        leaseMs: config.leaseMs,
                        maxAttempts: config.maxAttempts
                    });

                    if (!record) break;

                    summary.claimed += 1;

                    const outcome = await handle(
                        record,
                        claimId
                    );

                    summary[outcome] += 1;
                }

                return summary;
            } catch (error) {
                logger.error?.(
                    "Outbox worker pass failed:",
                    sanitizeError(error).message
                );

                return summary;
            }
        });

        try {
            return await activePass;
        } finally {
            activePass = null;
        }
    }

    function schedule() {
        if (stopped || stopping || timer !== null) {
            return;
        }

        timer = setTimeout(async () => {
            timer = null;

            await tick();

            schedule();
        }, config.intervalMs);

        timer.unref?.();
    }

    return {
        workerId,
        tick,

        start() {
            if (!stopped || stopping) return;

            stopped = false;
            stopRequested = false;

            schedule();
        },

        async stop() {
            stopped = true;
            stopping = true;
            stopRequested = true;

            clearTimeout(timer);
            timer = null;

            try {
                if (activePass) {
                    await activePass;
                }
            } finally {
                stopping = false;
            }
        },

        get isRunning() {
            return !stopped;
        }
    };
}

export default createOutboxWorker;