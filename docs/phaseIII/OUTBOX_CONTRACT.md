# Transactional Outbox Integration Contract

Status: Implemented; final integration validation and approval pending.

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

The transactional outbox is exposed through:

`backend/src/modules/automation/outbox/index.js`

Business feature publishers must use:

```javascript
import { enqueueEvent } from "../automation/outbox/index.js";

const result = await enqueueEvent(event, { session });
```

The operation returns:

```javascript
{
    eventId,
    status,
    duplicate
}
```

The session must belong to an active MongoDB transaction.

The enqueue operation does not start, commit or abort an
independent transaction.

The event and business record must use the same session.

The event must not become available to the dispatch worker
until the transaction commits.

Duplicate event identifiers return the existing outbox record
information. Publishers must reuse the identifier for retries
of the same logical operation.

The authoritative event validation rules are implemented in
the Automation module.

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

## 11. Worker Lifecycle and Recovery

Automation and Outbox workers are initialized after MongoDB
connects and their required indexes have been initialized.

Shutdown stops accepting additional HTTP connections and
prevents workers from starting additional processing passes.

Active worker operations must finish before the shared
MongoDB connection is closed.

The Outbox uses atomic claims and a unique identifier for
each claim. An outdated claim cannot overwrite the outcome
of a newer claim.

Expired claims may be recovered while dispatch attempts
remain available.

Exhausted events are retained with FAILED status and
RETRIES_EXHAUSTED error code for operational inspection.

FAILED does not guarantee that the downstream operation
never occurred. An interrupted dispatch may have reached
Automation before its final acknowledgement was persisted.

Downstream event and execution idempotency remains mandatory.

Dispatch errors are stored using controlled messages and
validated error codes. Raw provider error messages and
credentials must not be persisted.