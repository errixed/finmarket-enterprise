import OutboxEvent from "../models/OutboxEvent.js";

// All outbox database access. Claiming is a single atomic findOneAndUpdate,
// so two workers can never hold the same record at the same time.

const outboxRepository = {
    async findByEventId(eventId, { session } = {}) {
        return OutboxEvent.findOne({ eventId })
            .session(session ?? null)
            .select("-__v")
            .lean();
    },

    // Inserted with the caller's session: becomes visible only on commit.
    async insert(record, { session }) {
        const [created] = await OutboxEvent.create([record], { session });

        return created.toObject({ versionKey: false });
    },

    // Claims one due record: a PENDING record whose nextAttemptAt has
    // passed, or a PROCESSING record whose lease expired (worker crashed).
    async claimNext({ now, workerId, leaseMs }) {
        return OutboxEvent.findOneAndUpdate(
            {
                $or: [
                    { status: "PENDING", nextAttemptAt: { $lte: now } },
                    { status: "PROCESSING", lockedUntil: { $lt: now } }
                ]
            },
            {
                $set: {
                    status: "PROCESSING",
                    lockedBy: workerId,
                    lockedUntil: new Date(now.getTime() + leaseMs)
                },
                $inc: { attempts: 1 }
            },
            {
                sort: { nextAttemptAt: 1 },
                returnDocument: "after"
            }
        )
            .select("-__v")
            .lean();
    },

    // Only the worker that holds the lease may record the outcome.
    async markDispatched(id, { workerId, now }) {
        return OutboxEvent.findOneAndUpdate(
            { _id: id, status: "PROCESSING", lockedBy: workerId },
            {
                $set: {
                    status: "DISPATCHED",
                    dispatchedAt: now,
                    lockedBy: null,
                    lockedUntil: null,
                    lastError: null,
                    lastErrorCode: null
                }
            },
            { returnDocument: "after" }
        ).lean();
    },

    async scheduleRetry(id, { workerId, nextAttemptAt, error }) {
        return OutboxEvent.findOneAndUpdate(
            { _id: id, status: "PROCESSING", lockedBy: workerId },
            {
                $set: {
                    status: "PENDING",
                    nextAttemptAt,
                    lockedBy: null,
                    lockedUntil: null,
                    lastError: error.message,
                    lastErrorCode: error.code
                }
            },
            { returnDocument: "after" }
        ).lean();
    },

    // Terminal failure: kept for inspection, never claimed again.
    async markFailed(id, { workerId, now, error }) {
        return OutboxEvent.findOneAndUpdate(
            { _id: id, status: "PROCESSING", lockedBy: workerId },
            {
                $set: {
                    status: "FAILED",
                    failedAt: now,
                    lockedBy: null,
                    lockedUntil: null,
                    lastError: error.message,
                    lastErrorCode: error.code
                }
            },
            { returnDocument: "after" }
        ).lean();
    },

    async listByStatus(status, { limit = 50 } = {}) {
        return OutboxEvent.find({ status })
            .sort({ updatedAt: -1 })
            .limit(limit)
            .select("-__v")
            .lean();
    }
};

export default outboxRepository;
