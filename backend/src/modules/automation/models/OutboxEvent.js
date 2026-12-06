import mongoose from "mongoose";

// Transactional outbox record. A publisher inserts one of these in the SAME
// MongoDB transaction as its business change, so the event exists if and
// only if the change committed. The outbox worker then hands the stored
// payload to automation (publishEvent) and records the outcome.

export const OUTBOX_STATUSES = Object.freeze([
    "PENDING",
    "PROCESSING",
    "DISPATCHED",
    "FAILED"
]);

const outboxEventSchema = new mongoose.Schema(
    {
        // Stable business event id. Unique: the same logical event is never
        // stored twice, even if the publisher's transaction is retried.
        eventId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            maxlength: 100
        },
        eventType: {
            type: String,
            required: true
        },
        // The validated event envelope exactly as automation will receive it.
        payload: {
            type: mongoose.Schema.Types.Mixed,
            required: true
        },
        status: {
            type: String,
            enum: OUTBOX_STATUSES,
            default: "PENDING",
            required: true
        },
        attempts: {
            type: Number,
            default: 0,
            min: 0
        },
        nextAttemptAt: {
            type: Date,
            default: () => new Date(),
            required: true
        },
        // Claim lease. A record stuck in PROCESSING past lockedUntil (for
        // example after a crash) is claimed again by any worker.
        lockedBy: {
            type: String,
            default: null
        },
        lockedUntil: {
            type: Date,
            default: null
        },
        // Short, sanitized message only. Never a stack trace.
        lastError: {
            type: String,
            default: null,
            maxlength: 500
        },
        lastErrorCode: {
            type: String,
            default: null,
            maxlength: 100
        },
        dispatchedAt: {
            type: Date,
            default: null
        },
        failedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true,
        collection: "outboxEvents"
    }
);

// Worker claim query: due pending records and expired leases.
outboxEventSchema.index({ status: 1, nextAttemptAt: 1 });
outboxEventSchema.index({ status: 1, lockedUntil: 1 });

const OutboxEvent =
    mongoose.models.OutboxEvent ||
    mongoose.model("OutboxEvent", outboxEventSchema);

export default OutboxEvent;
