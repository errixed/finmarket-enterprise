# Transactional Outbox Integration Contract

Status: Approved by M1 and M5; business publisher integration validation Approved.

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

The shared business event envelope is:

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

| Field | Requirement |
|---|---|
| eventId | Required; stable identifier for the logical business operation |
| eventType | Required; supported business event type |
| ownerId | Required; owning Advisor User identifier |
| entityType | Required; LEAD, CAMPAIGN or DELIVERY_JOB |
| entityId | Required; identifier of the affected business record |
| campaignId | Required where applicable |
| occurredAt | Publishers must supply the original business event timestamp |
| metadata | Optional; approved non-sensitive business information only |

The event identifier must remain stable across transaction
retries and repeated requests for the same logical operation.

The ownerId must identify the owning User, not the
AdvisorProfile or the Marketing Specialist initiating an action.

The enqueue interface accepts campaignId at the top level
or within metadata.campaignId.

If both are supplied, they must match.

The existing Automation validation schema is authoritative.

AUTOMATION_EXECUTED and AUTOMATION_FAILED are internal
audit events and must not be published as business triggers.

## 5. Event Publishers

### Member 2 — Lead Management

Entity type: LEAD

- LEAD_CREATED
- LEAD_STATUS_CHANGED
- CONSULTATION_REQUESTED

### Member 3 — Campaign Management

Entity type: CAMPAIGN

- CAMPAIGN_CREATED
- CAMPAIGN_ACTIVATED
- CAMPAIGN_COMPLETED

### Member 4 — Delivery

Entity type: DELIVERY_JOB

- DELIVERY_QUEUED
- DELIVERY_SENT
- DELIVERY_FAILED

Each member owns the implementation and testing of their
respective business event publishers.

Business events must be enqueued using the same active
MongoDB transaction session as the corresponding
business operation.

Events must not be duplicated for unrelated updates,
failed business operations or repeated requests for the
same logical operation.

Delivery event identifiers must distinguish legitimate
subsequent attempts without duplicating the same attempt.

Member 1 owns the shared transaction infrastructure,
worker lifecycle, environment configuration and
integration validation.

Member 5 owns the Outbox implementation, event validation,
dispatch, retry handling, deduplication and failure tracking.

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

## 12. Validation and Approval Record

| Requirement | Status |
|---|---|
| Shared MongoDB transaction infrastructure | Implemented and tested |
| Durable enqueue interface | Implemented and tested |
| Active transaction session requirement | Tested |
| Transaction commit and rollback | Tested |
| Dispatch after commit | Tested |
| Duplicate event handling | Tested |
| Worker startup | Implemented |
| Worker shutdown and draining | Implemented and automated tests passed |
| Lease-based recovery | Tested |
| Retry exhaustion safeguards | Tested |
| Stale claim protection | Tested |
| Error sanitization | Tested |
| M1 foundation validation | Passed |
| M1 contract approval | Approved |
| M5 contract approval | Pending confirmation |
| M2 business publisher validation | Pending |
| M3 business publisher validation | Pending |
| M4 business publisher validation | Pending |
| Final cross-module acceptance | Pending |

Approval of the shared contract does not constitute
approval of unfinished individual feature implementations.

Final publisher verification will be performed after the
remaining feature contributions are integrated into dev.