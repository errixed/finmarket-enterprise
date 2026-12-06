import outboxRepository from "./outboxRepository.js";
import { parseEvent, validationError } from "../automationValidation.js";

// Durable enqueue interface for business event publishers (M2, M3, M4).
// Usage example: outbox/README.md.
//
// The outbox record is written with the caller's session, so it commits or
// rolls back together with the business change. enqueueEvent never starts,
// commits or aborts a transaction of its own.

function assertActiveTransaction(session) {
    if (!session || typeof session.inTransaction !== "function" || !session.inTransaction()) {
        throw new TypeError(
            "enqueueEvent requires { session } from an active transaction (use runInTransaction)."
        );
    }
}

// The shared envelope allows a top-level campaignId. The automation
// validator reads it from metadata.campaignId, so it is moved there.
function toEventInput(event) {
    if (!event || typeof event !== "object" || Array.isArray(event)) {
        throw validationError("Event must be an object.");
    }

    const { campaignId, ...rest } = event;

    if (campaignId === undefined || campaignId === null) return rest;

    const metadata = { ...(rest.metadata ?? {}) };

    if (
        metadata.campaignId !== undefined &&
        String(metadata.campaignId).toLowerCase() !== String(campaignId).toLowerCase()
    ) {
        throw validationError("campaignId and metadata.campaignId must match.");
    }

    metadata.campaignId = String(campaignId);

    return { ...rest, metadata };
}

export function createOutboxService({
    repository = outboxRepository,
    clock = () => new Date()
} = {}) {
    async function enqueueEvent(event, { session } = {}) {
        assertActiveTransaction(session);

        // Same validation as automation applies, so a bad event fails inside
        // the publisher's transaction instead of later in the worker.
        const parsed = parseEvent(toEventInput(event), { mode: "internal" });
        const occurredAt = parsed.occurredAt ?? clock();

        const payload = {
            eventId: parsed.eventId,
            eventType: parsed.eventType,
            entityType: parsed.entityType,
            entityId: parsed.entityId,
            ownerId: parsed.ownerId,
            metadata: parsed.metadata,
            occurredAt: occurredAt.toISOString()
        };

        // A retried transaction or a repeated logical operation reuses the
        // same eventId: return the existing record instead of a duplicate.
        // (Checked first because a duplicate-key error would abort the
        // caller's whole transaction.)
        const existing = await repository.findByEventId(payload.eventId, { session });

        if (existing) {
            return {
                eventId: existing.eventId,
                status: existing.status,
                duplicate: true
            };
        }

        const record = await repository.insert(
            {
                eventId: payload.eventId,
                eventType: payload.eventType,
                payload,
                status: "PENDING",
                nextAttemptAt: clock()
            },
            { session }
        );

        return {
            eventId: record.eventId,
            status: record.status,
            duplicate: false
        };
    }

    return { enqueueEvent };
}

const defaultService = createOutboxService();

export const enqueueEvent = defaultService.enqueueEvent;

export default createOutboxService;
