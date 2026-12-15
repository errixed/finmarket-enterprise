import { enqueueEvent } from "../automation/outbox/index.js";

// The forward-only lifecycle permits each target state exactly once per lead.
export function buildLeadEvent(eventType, lead, ownerId, occurredAt, previousStatus) {
    const entityId = String(lead._id);
    const suffix = eventType === "LEAD_STATUS_CHANGED" ? `:${lead.status}` : "";
    return {
        eventId: `lead:${entityId}:${eventType}${suffix}`,
        eventType,
        ownerId: String(ownerId),
        entityType: "LEAD",
        entityId,
        occurredAt: occurredAt.toISOString(),
        metadata: {
            status: lead.status,
            ...(previousStatus ? { previousStatus } : {})
        }
    };
}

export function publishLeadEvent(eventType, lead, ownerId, occurredAt, session, previousStatus) {
    return enqueueEvent(buildLeadEvent(eventType, lead, ownerId, occurredAt, previousStatus), { session });
}
