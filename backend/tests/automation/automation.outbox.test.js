import { describe, test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import {
    connectTestDatabase,
    disconnectTestDatabase,
    restartDatabaseConnection,
    clearAutomationData,
    createTestContext,
    createAdvisor,
    ruleBody,
    Lead,
    ActivityEvent,
    AutomationExecution
} from "./helpers/automationTestKit.js";

import OutboxEvent from "../../src/modules/automation/models/OutboxEvent.js";
import { enqueueEvent, createOutboxWorker } from "../../src/modules/automation/outbox/index.js";
import { OUTBOX_DEFAULTS } from "../../src/modules/automation/outbox/outboxConfig.js";
import { runInTransaction } from "../../src/utils/runInTransaction.js";
import outboxRepository from "../../src/modules/automation/outbox/outboxRepository.js";

// Transactional outbox against a real MongoDB replica set (transactions
// require one). Run with the Docker database, see docs/phaseIII/DEVELOPMENT.md.

const config = { ...OUTBOX_DEFAULTS, maxAttempts: 3, baseDelayMs: 100, maxDelayMs: 400, leaseMs: 1_000 };
const silentLogger = { warn() { }, error() { } };

const leadCreatedEvent = (lead, ownerId) => ({
    eventId: `lead-created:${lead._id}`,
    eventType: "LEAD_CREATED",
    entityType: "LEAD",
    entityId: String(lead._id),
    ownerId,
    occurredAt: lead.createdAt ?? new Date()
});

// The publisher pattern from OUTBOX_CONTRACT.md: business write and outbox
// insert share one transaction.
async function createLeadWithEvent(advisor, { failAfterEnqueue = false } = {}) {
    return runInTransaction(async (session) => {
        const [lead] = await Lead.create(
            [
                {
                    advisorId: advisor.advisorId,
                    name: "Outbox Lead",
                    email: `${randomUUID()}@example.com`,
                    interest: "Retirement planning",
                    status: "NEW",
                    marketingConsent: true
                }
            ],
            { session }
        );

        await enqueueEvent(leadCreatedEvent(lead, advisor.userId), { session });

        if (failAfterEnqueue) throw new Error("business step failed");

        return lead;
    });
}

describe("Transactional outbox (MongoDB)", () => {
    let context;
    let advisor;

    const workerFor = (workerId, { dispatch, clock } = {}) =>
        createOutboxWorker({
            dispatch: dispatch ?? context.service.publishEvent,
            config,
            clock,
            workerId,
            logger: silentLogger
        });

    before(async () => {
        await connectTestDatabase("outbox");
        await OutboxEvent.init();
        await Promise.all([
            OutboxEvent.createCollection(),
            Lead.createCollection(),
            ActivityEvent.createCollection(),
            AutomationExecution.createCollection()
        ]);
        context = createTestContext();
        advisor = await createAdvisor();
    });

    beforeEach(async () => {
        await clearAutomationData();
        await OutboxEvent.deleteMany({});
    });

    after(async () => {
        await disconnectTestDatabase();
    });

    test("a committed transaction stores the business record and its event", async () => {
        const lead = await createLeadWithEvent(advisor);

        assert.ok(await Lead.findById(lead._id));

        const record = await OutboxEvent.findOne({ eventId: `lead-created:${lead._id}` }).lean();

        assert.equal(record.status, "PENDING");
        assert.equal(record.payload.ownerId, advisor.userId);
        assert.equal(record.payload.email, undefined, "no contact details in the event");
    });

    test("a rolled-back transaction leaves neither the record nor the event", async () => {
        // Leads from earlier tests are kept, so compare before and after.
        const leadsBefore = await Lead.countDocuments();

        await assert.rejects(createLeadWithEvent(advisor, { failAfterEnqueue: true }), /business step failed/);

        assert.equal(await Lead.countDocuments(), leadsBefore);
        assert.equal(await OutboxEvent.countDocuments(), 0);
    });

    test("an event is not dispatchable before its transaction commits", async () => {
        const worker = workerFor("worker-early");
        let summary;

        await runInTransaction(async (session) => {
            const [lead] = await Lead.create(
                [{ advisorId: advisor.advisorId, name: "Pending", email: `${randomUUID()}@example.com`, interest: "Tax", status: "NEW", marketingConsent: true }],
                { session }
            );

            await enqueueEvent(leadCreatedEvent(lead, advisor.userId), { session });

            summary = await worker.tick();
        });

        assert.equal(summary.claimed, 0);
        assert.equal(await OutboxEvent.countDocuments({ status: "PENDING" }), 1);
    });

    test("enqueueing the same eventId twice keeps one record", async () => {
        const lead = await createLeadWithEvent(advisor);

        const again = await runInTransaction((session) =>
            enqueueEvent(leadCreatedEvent(lead, advisor.userId), { session })
        );

        assert.equal(again.duplicate, true);
        assert.equal(await OutboxEvent.countDocuments(), 1);
    });

    test("the worker dispatches to automation and the rule executes once", async () => {
        await context.service.createRule(
            { userId: advisor.userId, role: "ADVISOR", advisorId: advisor.advisorId },
            ruleBody({ name: "Outbox rule", enabled: true })
        );

        const lead = await createLeadWithEvent(advisor);
        const summary = await workerFor("worker-a").tick();

        assert.equal(summary.dispatched, 1);

        const eventId = `lead-created:${lead._id}`;
        const record = await OutboxEvent.findOne({ eventId }).lean();

        assert.equal(record.status, "DISPATCHED");
        assert.ok(record.dispatchedAt);
        assert.equal((await ActivityEvent.findOne({ eventId }).lean()).source, "INTERNAL");
        assert.equal(await AutomationExecution.countDocuments({ eventId }), 1);
    });

    test("after a crash and restart the lease expires and no action is duplicated", async () => {
        await context.service.createRule(
            { userId: advisor.userId, role: "ADVISOR", advisorId: advisor.advisorId },
            ruleBody({ name: "Restart rule", enabled: true })
        );

        const lead = await createLeadWithEvent(advisor);
        const eventId = `lead-created:${lead._id}`;

        // Worker A delivers the event to automation, then "crashes" before it
        // can mark the outbox record as dispatched.
        let crashed = false;
        const workerA = workerFor("worker-a", {
            dispatch: async (payload) => {
                await context.service.publishEvent(payload);
                crashed = true;
                throw Object.assign(new Error("process stopped"), { statusCode: 503 });
            }
        });

        await workerA.tick();
        assert.ok(crashed);

        await restartDatabaseConnection();

        // Simulate the lease running out by forcing the record back into a
        // stale PROCESSING claim.
        await OutboxEvent.updateOne(
            { eventId },
            { $set: { status: "PROCESSING", lockedBy: "worker-a", lockedUntil: new Date(Date.now() - 1) } }
        );

        const summary = await workerFor("worker-b").tick();

        assert.equal(summary.dispatched, 1);
        assert.equal((await OutboxEvent.findOne({ eventId }).lean()).status, "DISPATCHED");
        assert.equal(await ActivityEvent.countDocuments({ eventId }), 1);
        assert.equal(await AutomationExecution.countDocuments({ eventId }), 1, "deduplicated by execution key");
    });

    test("an event whose entity is gone fails permanently and is kept", async () => {
        const lead = await createLeadWithEvent(advisor);

        await Lead.deleteOne({ _id: lead._id });
        await workerFor("worker-a").tick();

        const record = await OutboxEvent.findOne({ eventId: `lead-created:${lead._id}` }).lean();

        assert.equal(record.status, "FAILED");
        assert.equal(record.attempts, 1);
        assert.ok(record.lastError);
        assert.ok(!/at .+\.js:\d+/.test(record.lastError), "no stack trace stored");
    });

    test("transient failures retry until the attempt limit", async () => {
        await createLeadWithEvent(advisor);

        const worker = workerFor("worker-a", {
            dispatch: async () => {
                throw new Error("temporarily unavailable");
            }
        });

        for (let i = 0; i < config.maxAttempts; i += 1) {
            await OutboxEvent.updateMany({ status: "PENDING" }, { $set: { nextAttemptAt: new Date(0) } });
            await worker.tick();
        }

        const record = await OutboxEvent.findOne().lean();

        assert.equal(record.status, "FAILED");
        assert.equal(record.attempts, config.maxAttempts);
    });
    test(
        "expired claims at the attempt limit are not dispatched again",
        async () => {
            const lead = await createLeadWithEvent(
                advisor
            );

            const eventId =
                `lead-created:${lead._id}`;

            await OutboxEvent.updateOne(
                {
                    eventId
                },
                {
                    $set: {
                        status: "PROCESSING",
                        attempts: config.maxAttempts,
                        lockedBy: "crashed-worker",
                        lockedUntil: new Date(
                            Date.now() - 1000
                        )
                    }
                }
            );

            let calls = 0;

            const worker = workerFor(
                "recovery-worker",
                {
                    dispatch: async () => {
                        calls += 1;
                    }
                }
            );

            const summary = await worker.tick();

            const record = await OutboxEvent.findOne({
                eventId
            }).lean();

            assert.equal(calls, 0);
            assert.equal(summary.claimed, 0);
            assert.equal(record.status, "FAILED");

            assert.equal(
                record.attempts,
                config.maxAttempts
            );

            assert.equal(
                record.lastErrorCode,
                "RETRIES_EXHAUSTED"
            );

            assert.equal(record.lockedBy, null);
            assert.equal(record.lockedUntil, null);
        }
    );
    test(
        "an active claim is not failed before its lease expires",
        async () => {
            const lead = await createLeadWithEvent(
                advisor
            );

            const eventId =
                `lead-created:${lead._id}`;

            await OutboxEvent.updateOne(
                {
                    eventId
                },
                {
                    $set: {
                        status: "PROCESSING",
                        attempts: config.maxAttempts,
                        lockedBy: "active-worker",
                        lockedUntil: new Date(
                            Date.now() + 60000
                        )
                    }
                }
            );

            let calls = 0;

            const worker = workerFor(
                "second-worker",
                {
                    dispatch: async () => {
                        calls += 1;
                    }
                }
            );

            await worker.tick();

            const record = await OutboxEvent.findOne({
                eventId
            }).lean();

            assert.equal(calls, 0);

            assert.equal(
                record.status,
                "PROCESSING"
            );

            assert.equal(
                record.lockedBy,
                "active-worker"
            );
        }
    );
    test(
        "a stale claim cannot overwrite a newer worker claim",
        async () => {
            await createLeadWithEvent(advisor);

            const now = new Date(
                Date.now() + 1000
            );

            const first =
                await outboxRepository.claimNext({
                    now,
                    workerId: "first-claim",
                    leaseMs: 1000,
                    maxAttempts: 3
                });

            assert.ok(first);

            const secondTime = new Date(
                now.getTime() + 1001
            );

            const second =
                await outboxRepository.claimNext({
                    now: secondTime,
                    workerId: "second-claim",
                    leaseMs: 1000,
                    maxAttempts: 3
                });

            assert.ok(second);

            assert.equal(
                String(first._id),
                String(second._id)
            );

            const staleResult =
                await outboxRepository.markDispatched(
                    first._id,
                    {
                        workerId: "first-claim",
                        now: secondTime
                    }
                );

            assert.equal(staleResult, null);

            const validResult =
                await outboxRepository.markDispatched(
                    second._id,
                    {
                        workerId: "second-claim",
                        now: secondTime
                    }
                );

            assert.ok(validResult);

            assert.equal(
                validResult.status,
                "DISPATCHED"
            );
        }
    );
});
