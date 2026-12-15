# Lead Management (CRM)

Lead Management stores each advisor's prospective clients in MongoDB. The module owns lead validation, lifecycle changes, marketing consent, advisor scoping, search, and pagination. Campaign, delivery, and automation behavior remains in the corresponding modules.

## Run and verify

Start the shared MongoDB and backend from the repository root with `docker compose up --build`. For the lead HTTP tests, set `MONGO_URI` to a disposable MongoDB database whose name contains `_test`, configure the JWT environment variables, then run `npm run test:leads` from `backend/`. The test helper creates a unique database for the suite and drops it at the end.

## API

All endpoints require a valid Bearer JWT. The caller must have the `ADVISOR` role and an associated AdvisorProfile. Administrators have no implicit CRM bypass; marketing specialists cannot access private leads through these routes.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/leads` | Create a lead for the authenticated advisor |
| GET | `/api/v1/leads` | Search and list only the authenticated advisor's leads |
| GET | `/api/v1/leads/:id` | Retrieve an owned lead |
| PATCH | `/api/v1/leads/:id` | Update an owned active lead |
| DELETE | `/api/v1/leads/:id` | Archive an owned lead (proposed policy; approval pending) |

Creation requires `name`, `email`, and `interest`. Optional fields are `phone`, `status`, `marketingConsent`, `source`, and `notes`. Unknown fields, client-supplied consent timestamps, and empty update objects are rejected. `advisorId` may be sent for compatibility only when it matches the authenticated advisor profile; ownership is always derived from the JWT context.

## Schema and identifiers

The `leads` collection uses the `Lead` Mongoose model. It stores contact details, interest, lifecycle status, source, marketing consent, consent and unsubscribe timestamps, plus timestamps managed by Mongoose. **`advisorId` references `AdvisorProfile._id`, not `User._id`.** The reference is checked against the Identity module before creation.

Email addresses are trimmed and lowercased before storage. A unique compound index on `{ advisorId, email }` prevents duplicate email addresses for the same advisor while allowing different advisors to manage the same contact independently. Advisor/status, advisor/source, and advisor/interest indexes support common queries.

## Lifecycle

Statuses are `NEW`, `CONTACTED`, `CONSULTATION_REQUESTED`, and `CONVERTED`. Allowed changes are `NEW → CONTACTED → CONSULTATION_REQUESTED → CONVERTED`. Keeping the current status is allowed; skipping a stage or moving backward is rejected.

## Consent

Consent defaults to `false`. Explicit consent records `consentRecordedAt`; withdrawal sets `unsubscribedAt`. Re-consent records a fresh consent time and clears the unsubscribe time. Unrelated lead edits do not change consent. Campaign audience lookup only returns leads with consent and no unsubscribe timestamp. Delivery checks consent again before processing.

## Query parameters

`GET /api/v1/leads` supports `status`, `marketingConsent=true|false`, `source`, `interest`, `search`, `page`, and `limit`. `advisorId` is accepted only when it matches the caller's profile. The additional archived=true filter lists archived records (active records are the default). Filters run in MongoDB, sort by newest first, and paginate there. Defaults are page `1` and limit `20`; the maximum limit is `100`.

The response contains `data` and `pagination` with `page`, `limit`, `total`, and `totalPages`.

## Internal contracts

The service exports `findLeadForDelivery(leadId, advisorId)` for an ownership-scoped lookup and `findMarketingEligibleLeads(advisorId, filters)` for consent-eligible campaign targeting. These functions return no lead outside the requested advisor scope. Campaign audience selection and delivery processing remain owned by their respective modules.

Lead API tests cover MongoDB persistence, consent, lifecycle, duplicate handling, input validation, pagination, missing authentication, role restrictions, and cross-advisor access. Integration tests exercise campaign and delivery use of the Lead contracts.

## Phase III changes — review draft

- Successful create and forward lifecycle changes use the shared MongoDB
  transaction helper; the same session is passed to the approved outbox
  adapter. The owning **User** ID, lead ID, event time and non-sensitive status
  metadata are included. Event IDs are derived from the lead ID, event type
  and (for a status transition) target stage. A repeated successful status
  PATCH does not emit a second event; a duplicate create fails, without an
  event. No separate retry mechanism or external provider calls are introduced.
- Proposed removal policy (requires M1/instructor approval): DELETE is an
  idempotent, owner-scoped archive. It sets archivedAt, clears marketing
  consent and records unsubscribe time if consent was previously granted.
  Archived records are retained as read-only and excluded from active lists
  and campaign eligibility. GET /leads?archived=true lists archived records
  owned by the caller. GET /leads/:id continues to return the owned historical
  record. Duplicate emails remain reserved, including archived records.
- Delivery's existing processing-time consent check rejects archived leads
  because their consent is revoked. Delivery already handed to a provider
  cannot be recalled. M4 must verify queued-job integration end to end; M3/M5
  must approve any further audience or analytics adjustments. No other module
  has been modified.
- No new environment variables or shared dependencies are required. The
  existing replica-set configuration is mandatory for transaction support.
- New HTTP integration cases inspect committed outbox records directly,
  verify rollback and repeat IDs, test archival, cross-advisor access,
  marketing eligibility and persisted records after login.

Instructor approval of archival is **not yet confirmed**. Do not merge or
represent the policy as accepted until M1 receives confirmation.
