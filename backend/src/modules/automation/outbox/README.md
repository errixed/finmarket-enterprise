# Transactional Outbox (M5)

Implements `docs/phaseIII/OUTBOX_CONTRACT.md`. Business events are written to
the `outboxEvents` collection in the same MongoDB transaction as the business
change, then dispatched to automation by a background worker after commit.

## Publisher usage (M2, M3, M4)

```javascript
import { runInTransaction } from "../../utils/runInTransaction.js";
import { enqueueEvent } from "../automation/outbox/index.js";

const lead = await runInTransaction(async (session) => {
    const [created] = await Lead.create([input], { session });

    await enqueueEvent(
        {
            eventId: `lead-created:${created._id}`,
            eventType: "LEAD_CREATED",
            entityType: "LEAD",
            entityId: String(created._id),
            ownerId: advisorUserId,
            occurredAt: created.createdAt,
            metadata: { status: created.status }
        },
        { session }
    );

    return created;
});
```

## `enqueueEvent(event, { session })`

| | |
|---|---|
| Export path | `backend/src/modules/automation/outbox/index.js` |
| `session` | Required. Must be the caller's active transaction session. `enqueueEvent` never starts, commits or aborts a transaction. |
| Validation | Same rules as `automationService.publishEvent` (`parseEvent`, internal mode). Invalid events throw `400 VALIDATION_ERROR` inside the caller's transaction, so the business change rolls back too. |
| Returns | `{ eventId, status, duplicate }`. `duplicate: true` when a record with that `eventId` already exists; nothing new is written. |

### Event envelope

| Field | Required | Notes |
|---|---|---|
| `eventId` | Yes | Stable for the logical operation, e.g. `lead-created:<leadId>`. 1–100 chars: letters, numbers, `. : _ -`. Must not change when the transaction is retried. |
| `eventType` | Yes | A trigger event: `LEAD_CREATED`, `LEAD_STATUS_CHANGED`, `CONSULTATION_REQUESTED`, campaign and delivery triggers. `AUTOMATION_*` events are audit-only and rejected. |
| `entityType` | Yes | Must match the event type (`LEAD`, `CAMPAIGN`, `DELIVERY_JOB`). |
| `entityId` | Yes | Id of the changed record. |
| `ownerId` | Yes | **User** id of the owning advisor (not the AdvisorProfile id). |
| `occurredAt` | Recommended | Defaults to the enqueue time. |
| `campaignId` | Where applicable | Accepted at the top level or as `metadata.campaignId`. |
| `metadata` | No | Safe business data only. Keys such as password, token, secret, email and phone are rejected. |

## Dispatch worker

Started by `initializeAutomation()` and stopped by `stopAutomationWorker()`,
which `server.js` already calls on startup and shutdown.

| Outcome | Result |
|---|---|
| Automation accepted the event (or had already processed it) | `DISPATCHED` |
| Transient error with attempts left | `PENDING`, retried after bounded exponential backoff |
| Permanent error (4xx: invalid event, owner or entity) | `FAILED` immediately |
| Attempts exhausted | `FAILED`, kept for inspection with `lastError` |

- Claims are atomic and leased; a record left in `PROCESSING` after a crash
  is claimed again once `lockedUntil` passes.
- A record is marked `DISPATCHED` only after automation has stored the
  `ActivityEvent`. Re-dispatch is safe: automation deduplicates by `eventId`
  and by the `(eventId, rule)` execution key.
- Uncertain delivery outcomes stay `UNCERTAIN` in automation and are never
  retried automatically.
- `lastError` is sanitized (no stack traces, connection strings or tokens).

## Configuration

| Variable | Default |
|---|---|
| `OUTBOX_WORKER_ENABLED` | `true` |
| `OUTBOX_WORKER_INTERVAL_MS` | `5000` |
| `OUTBOX_BATCH_SIZE` | `25` |
| `OUTBOX_MAX_ATTEMPTS` | `8` |
| `OUTBOX_RETRY_BASE_MS` | `5000` |
| `OUTBOX_RETRY_MAX_MS` | `300000` |
| `OUTBOX_LEASE_MS` | `60000` |

## Tests

```bash
# No database needed
node --test tests/automation/automation.outbox.unit.test.js

# Real MongoDB replica set (Docker)
docker compose exec \
  -e NODE_ENV=test \
  -e 'MONGO_URI=mongodb://mongodb:27017/finmarket_test?replicaSet=rs0' \
  backend node --test tests/automation/automation.outbox.test.js
```

Covered: commit and rollback atomicity, no dispatch before commit, duplicate
`eventId`, end-to-end rule execution, crash/restart lease recovery without
duplicate actions, permanent failure, retry exhaustion.

## Graceful Shutdown

The shared server awaits stopAutomationWorker(), which
drains both the Automation and Outbox workers.

Worker stop functions are asynchronous. They cancel future
polling and wait for active processing to finish.

An event already claimed during shutdown is allowed to
finish. Additional events are not claimed after shutdown
has been requested.

Each claim uses a unique ownership identifier to prevent
stale workers from overwriting newer claims.

Expired leases may be recovered only while the configured
attempt limit has not been reached.

An exhausted event is retained for operational review.
The final downstream outcome must be inspected before any
manual replay is considered.

Stored dispatch errors use controlled messages rather than
raw exception messages.

## Shared Shutdown Configuration

SHUTDOWN_TIMEOUT_MS defaults to 60000 milliseconds.

Docker Compose provides a 70-second backend stop grace
period by default.

The Docker grace period must remain longer than the
application shutdown deadline.