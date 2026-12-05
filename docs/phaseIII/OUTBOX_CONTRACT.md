# Transactional Outbox Integration Contract

Status: Proposed contract awaiting M1 and M5 validation.

## 1. Ownership

M1 owns:

- MongoDB replica-set infrastructure
- Shared transaction helper
- Worker startup and shutdown integration
- Environment configuration
- Cross-module integration validation

M5 owns:

- Outbox persistence model
- Outbox repository
- Event validation
- Durable enqueue adapter
- Event dispatch worker
- Retry behavior
- Deduplication
- Failure tracking

M2, M3 and M4 own their respective business event
publishers.

## 2. Shared Transaction Helper

```javascript
import {
    runInTransaction
} from "../../utils/runInTransaction.js";
```

Business operations requiring event publication must
execute inside a MongoDB transaction.

The same session must be supplied to both the business
write and the outbox insert.

## 3. Enqueue Interface

The proposed internal interface is:

```javascript
await enqueueEvent(event, {
    session
});
```

M5 must confirm the final export path and exact response
contract before feature development begins.

The enqueue operation must not start or commit an
independent transaction.

## 4. Event Structure

Proposed common envelope:

```javascript
{
    eventId,
    eventType,
    ownerId,
    entityType,
    entityId,
    campaignId,
    occurredAt,
    metadata
}
```

Required fields:

- eventId
- eventType
- ownerId
- entityType
- entityId
- occurredAt

campaignId is included where applicable.

metadata must contain only approved non-sensitive
business information.

M5's validated event schema is authoritative.

## 5. Event Publishers

M2:

- LEAD_CREATED
- LEAD_STATUS_CHANGED
- CONSULTATION_REQUESTED

M3:

- CAMPAIGN_ACTIVATED
- Other approved campaign events

M4:

- DELIVERY_SENT
- DELIVERY_FAILED
- Other approved delivery events

Only events confirmed by the shared event schema may
be published.

## 6. Atomicity

The business operation and outbox insert must both
succeed or both roll back.

An event must not become available for dispatch before
the business transaction commits.

## 7. Idempotency

Event IDs must remain stable across transaction retries
and repeated processing of the same logical operation.

Duplicate event IDs must not produce duplicate effects.

Workers must support safe retry and deduplication.

## 8. Security

Events must not contain:

- Passwords
- JWTs
- Contact email addresses
- Phone numbers
- Provider credentials
- Sensitive private notes

ownerId represents the owning User identifier where
required by the automation contract.

## 9. Publication Example

```javascript
await runInTransaction(async session => {
    const record = await createBusinessRecord(
        input,
        { session }
    );

    await enqueueEvent(
        buildBusinessEvent(record),
        { session }
    );

    return record;
});
```

This example demonstrates the integration contract.
The feature owner must use the actual business repository
and approved event builder.

## 10. Foundation Acceptance Criteria

Before parallel feature development:

- MongoDB transactions must be available.
- The outbox model and repository must exist.
- The enqueue adapter must be implemented.
- The event schema must be agreed.
- Successful business and event writes must be atomic.
- Failed transactions must leave neither record.
- Duplicate events must be handled safely.
- The foundation and adapter must be merged into dev.

The complete event dispatch worker and remaining automation
features may be completed during M5's assigned feature work.

The contract status may be changed to Approved only after
M1 and M5 verify the implementation and tests.