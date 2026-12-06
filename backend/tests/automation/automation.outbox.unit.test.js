import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
    computeBackoffMs,
    isPermanentError,
    sanitizeError,
    readOutboxConfig,
    OUTBOX_DEFAULTS
} from "../../src/modules/automation/outbox/outboxConfig.js";
import { createOutboxWorker } from "../../src/modules/automation/outbox/outboxWorker.js";
import { createOutboxService } from "../../src/modules/automation/outbox/outboxService.js";
import AppError from "../../src/utils/AppError.js";

// Outbox logic that does not need MongoDB. The database behaviour
// (transactions, claims, leases) is covered in automation.outbox.test.js.

const OWNER = "64b000000000000000000001";
const LEAD = "64b000000000000000000002";
const CAMPAIGN = "64b000000000000000000003";

const leadEvent = (overrides = {}) => ({
    eventId: "lead-created:64b000000000000000000002",
    eventType: "LEAD_CREATED",
    entityType: "LEAD",
    entityId: LEAD,
    ownerId: OWNER,
    occurredAt: "2026-12-01T10:00:00.000Z",
    ...overrides
});

const activeSession = { inTransaction: () => true };

// In-memory stand-in for outboxRepository with the same claim semantics.
function memoryRepository() {
    const records = [];
    let nextId = 1;

    const find = (id) => records.find((record) => record._id === id);

    return {
        records,

        async findByEventId(eventId) {
            return records.find((record) => record.eventId === eventId) ?? null;
        },

        async insert(record) {
            const stored = { _id: nextId++, attempts: 0, ...record };
            records.push(stored);
            return { ...stored };
        },

        async claimNext({
            now,
            workerId,
            leaseMs,
            maxAttempts = Number.MAX_SAFE_INTEGER
        }) {
            const record = records
                .filter(item =>
                    item.attempts < maxAttempts &&
                    (
                        (
                            item.status === "PENDING" &&
                            item.nextAttemptAt <= now
                        ) ||
                        (
                            item.status === "PROCESSING" &&
                            item.lockedUntil <= now
                        )
                    )
                )
                .sort(
                    (a, b) =>
                        a.nextAttemptAt -
                        b.nextAttemptAt
                )[0];

            if (!record) return null;

            Object.assign(record, {
                status: "PROCESSING",
                lockedBy: workerId,
                lockedUntil: new Date(
                    now.getTime() + leaseMs
                ),
                attempts: record.attempts + 1
            });

            return { ...record };
        },

        async failExhaustedEvents({
            now,
            maxAttempts
        }) {
            let modified = 0;

            for (const record of records) {
                const exhausted =
                    record.attempts >= maxAttempts;

                const eligible =
                    record.status === "PENDING" ||
                    (
                        record.status === "PROCESSING" &&
                        record.lockedUntil <= now
                    );

                if (!exhausted || !eligible) {
                    continue;
                }

                Object.assign(record, {
                    status: "FAILED",
                    failedAt: now,
                    lockedBy: null,
                    lockedUntil: null,
                    lastError:
                        "Dispatch attempt limit reached; review the final outcome.",
                    lastErrorCode: "RETRIES_EXHAUSTED"
                });

                modified += 1;
            }

            return modified;
        },
        async markDispatched(id, { workerId, now }) {
            const record = find(id);
            if (record?.lockedBy !== workerId) return null;
            Object.assign(record, { status: "DISPATCHED", dispatchedAt: now, lockedBy: null });
            return record;
        },

        async scheduleRetry(id, { workerId, nextAttemptAt, error }) {
            const record = find(id);
            if (record?.lockedBy !== workerId) return null;
            Object.assign(record, {
                status: "PENDING",
                nextAttemptAt,
                lockedBy: null,
                lastError: error.message
            });
            return record;
        },

        async markFailed(id, { workerId, now, error }) {
            const record = find(id);
            if (record?.lockedBy !== workerId) return null;
            Object.assign(record, {
                status: "FAILED",
                failedAt: now,
                lockedBy: null,
                lastError: error.message,
                lastErrorCode: error.code
            });
            return record;
        }
    };
}

const testConfig = {
    ...OUTBOX_DEFAULTS,
    maxAttempts: 3,
    baseDelayMs: 1000,
    maxDelayMs: 4000,
    leaseMs: 10_000
};

const silentLogger = { warn() { }, error() { } };

describe("Outbox configuration", () => {
    test("backoff grows exponentially and is capped", () => {
        const config = { baseDelayMs: 1000, maxDelayMs: 5000 };

        assert.deepEqual(
            [1, 2, 3, 4, 5].map((attempts) => computeBackoffMs(attempts, config)),
            [1000, 2000, 4000, 5000, 5000]
        );
    });

    test("invalid environment values fall back to defaults", () => {
        const config = readOutboxConfig({
            OUTBOX_MAX_ATTEMPTS: "zero",
            OUTBOX_LEASE_MS: "5",
            OUTBOX_WORKER_ENABLED: "false"
        });

        assert.equal(config.maxAttempts, OUTBOX_DEFAULTS.maxAttempts);
        assert.equal(config.leaseMs, OUTBOX_DEFAULTS.leaseMs);
        assert.equal(config.enabled, false);
    });

    test("client errors are permanent; server and network errors are transient", () => {
        assert.equal(isPermanentError(new AppError("bad", 400, "VALIDATION_ERROR")), true);
        assert.equal(isPermanentError(new AppError("gone", 404, "ENTITY_NOT_FOUND")), true);
        assert.equal(isPermanentError(new AppError("slow", 429, "RATE_LIMITED")), false);
        assert.equal(isPermanentError(new AppError("down", 503, "UNAVAILABLE")), false);
        assert.equal(isPermanentError(new Error("connection reset")), false);
    });

    test("stored errors never contain connection strings or tokens", () => {
        const safe = sanitizeError(
            new Error("failed mongodb://user:pass@db:27017/app with Bearer abc.def.ghi")
        );

        assert.ok(!safe.message.includes("user:pass"));
        assert.ok(!safe.message.includes("abc.def.ghi"));
    });
});

describe("enqueueEvent", () => {
    test("requires the caller's active transaction session", async () => {
        const { enqueueEvent } = createOutboxService({ repository: memoryRepository() });

        await assert.rejects(enqueueEvent(leadEvent()), /active transaction/);
        await assert.rejects(
            enqueueEvent(leadEvent(), { session: { inTransaction: () => false } }),
            /active transaction/
        );
    });

    test("stores a validated payload as PENDING", async () => {
        const repository = memoryRepository();
        const { enqueueEvent } = createOutboxService({ repository });

        const result = await enqueueEvent(leadEvent(), { session: activeSession });

        assert.deepEqual(result, {
            eventId: leadEvent().eventId,
            status: "PENDING",
            duplicate: false
        });
        assert.equal(repository.records.length, 1);
        assert.equal(repository.records[0].payload.occurredAt, "2026-12-01T10:00:00.000Z");
    });

    test("rejects invalid events before anything is written", async () => {
        const repository = memoryRepository();
        const { enqueueEvent } = createOutboxService({ repository });

        await assert.rejects(
            enqueueEvent(leadEvent({ eventType: "NOT_A_TRIGGER" }), { session: activeSession }),
            (error) => error.statusCode === 400
        );
        await assert.rejects(
            enqueueEvent(leadEvent({ metadata: { password: "x" } }), { session: activeSession }),
            (error) => error.statusCode === 400
        );
        assert.equal(repository.records.length, 0);
    });

    test("a top-level campaignId is carried in metadata", async () => {
        const repository = memoryRepository();
        const { enqueueEvent } = createOutboxService({ repository });

        await enqueueEvent(leadEvent({ campaignId: CAMPAIGN }), { session: activeSession });

        assert.equal(repository.records[0].payload.metadata.campaignId, CAMPAIGN);
    });

    test("the same eventId is never stored twice", async () => {
        const repository = memoryRepository();
        const { enqueueEvent } = createOutboxService({ repository });

        await enqueueEvent(leadEvent(), { session: activeSession });
        const again = await enqueueEvent(leadEvent(), { session: activeSession });

        assert.equal(again.duplicate, true);
        assert.equal(repository.records.length, 1);
    });
});

describe("Outbox worker", () => {
    async function setup({ dispatch, now = new Date("2026-12-01T12:00:00Z") }) {
        const repository = memoryRepository();
        const clock = { now };
        const { enqueueEvent } = createOutboxService({ repository, clock: () => clock.now });

        await enqueueEvent(leadEvent(), { session: activeSession });

        const worker = createOutboxWorker({
            repository,
            dispatch,
            config: testConfig,
            clock: () => clock.now,
            workerId: "worker-a",
            logger: silentLogger
        });

        return { repository, worker, clock };
    }

    test("a successful dispatch is marked DISPATCHED with the original payload", async () => {
        const received = [];
        const { repository, worker } = await setup({
            dispatch: async (payload) => received.push(payload)
        });

        const summary = await worker.tick();

        assert.equal(summary.dispatched, 1);
        assert.equal(repository.records[0].status, "DISPATCHED");
        assert.equal(received[0].eventId, leadEvent().eventId);
    });

    test("a transient failure is retried with backoff, keeping the same eventId", async () => {
        const seen = [];
        let calls = 0;
        const { repository, worker, clock } = await setup({
            dispatch: async (payload) => {
                seen.push(payload.eventId);
                calls += 1;
                if (calls === 1) throw new Error("database unavailable");
            }
        });

        assert.equal((await worker.tick()).retried, 1);
        assert.equal(repository.records[0].status, "PENDING");
        assert.equal(
            repository.records[0].lastError,
            "Event dispatch failed due to a temporary or unknown error."
        );

        // Not due yet: nothing is claimed.
        assert.equal((await worker.tick()).claimed, 0);

        clock.now = new Date(clock.now.getTime() + testConfig.baseDelayMs);

        assert.equal((await worker.tick()).dispatched, 1);
        assert.deepEqual(seen, [leadEvent().eventId, leadEvent().eventId]);
    });

    test("exhausted retries end in FAILED and are kept for inspection", async () => {
        const { repository, worker, clock } = await setup({
            dispatch: async () => {
                throw new Error("still down");
            }
        });

        for (let i = 0; i < testConfig.maxAttempts; i += 1) {
            await worker.tick();
            clock.now = new Date(clock.now.getTime() + testConfig.maxDelayMs);
        }

        assert.equal(repository.records[0].status, "FAILED");
        assert.equal(repository.records[0].attempts, testConfig.maxAttempts);
        assert.equal((await worker.tick()).claimed, 0, "failed records are not claimed again");
    });

    test("a permanent error fails immediately without retrying", async () => {
        const { repository, worker } = await setup({
            dispatch: async () => {
                throw new AppError("LEAD not found.", 404, "ENTITY_NOT_FOUND");
            }
        });

        await worker.tick();

        assert.equal(repository.records[0].status, "FAILED");
        assert.equal(repository.records[0].attempts, 1);
        assert.equal(repository.records[0].lastErrorCode, "ENTITY_NOT_FOUND");
    });

    test("an expired lease is recovered by another worker", async () => {
        const { repository, clock } = await setup({ dispatch: async () => { } });

        // Worker A claims the record and then "crashes" before finishing.
        await repository.claimNext({ now: clock.now, workerId: "crashed", leaseMs: testConfig.leaseMs });

        const workerB = createOutboxWorker({
            repository,
            dispatch: async () => { },
            config: testConfig,
            clock: () => clock.now,
            workerId: "worker-b",
            logger: silentLogger
        });

        assert.equal((await workerB.tick()).claimed, 0, "lease still valid");

        clock.now = new Date(clock.now.getTime() + testConfig.leaseMs + 1);

        assert.equal((await workerB.tick()).dispatched, 1);
        assert.equal(repository.records[0].status, "DISPATCHED");
    });

    test("overlapping passes do not run at the same time", async () => {
        let release;
        const { worker } = await setup({
            dispatch: () => new Promise((resolve) => (release = resolve))
        });

        const first = worker.tick();
        assert.equal(await worker.tick(), null);

        await new Promise((resolve) => setImmediate(resolve));
        release();
        assert.equal((await first).dispatched, 1);
    });

    test("start and stop control the polling loop", async () => {
        const worker = createOutboxWorker({
            repository: memoryRepository(),
            dispatch: async () => { },
            config: testConfig,
            logger: silentLogger
        });

        worker.start();
        assert.equal(worker.isRunning, true);
        await worker.stop();
        assert.equal(worker.isRunning, false);
    });
});
