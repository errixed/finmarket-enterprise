# Campaigns and Templates — Phase III M3

## Architecture and scope

The existing App Router pages delegate to this feature. All requests use the shared
`apiClient` and JWT session. Express is the authoritative security and persistence
layer; there are no Next.js business API routes. The archived Vite reference is
retained under docs (shared ownership); no runtime dependency on it remains.

## Routes and APIs

| UI | REST (relative to /api/v1) |
| --- | --- |
| /campaigns | GET /campaigns |
| /campaigns/create | POST /campaigns |
| /campaigns/[id], /edit | GET, PATCH /campaigns/:campaignId |
| /campaigns/[id]/audience | GET /campaigns/:campaignId/audience |
| /campaigns/[id]/specialists | GET, POST /campaigns/:campaignId/specialists; DELETE /campaigns/:campaignId/specialists/:userId |
| /templates, /create, /[id] | GET, POST /campaigns/templates; GET /campaigns/templates/:templateId |
| /deliveries/create?campaignId=... | M4 owns this form and its eligibility checks |

Advisor identity comes from AuthContext/backend, never an editable advisor ID.
Advisors manage only their own campaigns, templates and specialist assignments.
Specialists must have an accepted relationship AND an assignment; only permitted
content fields can be edited; audience preview is count-only. Admin cannot use
campaign APIs. The UI mirrors but does not replace backend checks.

## M1 integration required (not modified here)

Import `startCampaignScheduler` and `stopCampaignScheduler` from
`./modules/campaigns/campaignScheduler.js` in shared server startup. Start only
after MongoDB and model initialization; await stop before disconnecting MongoDB.
Do not start a scheduler in a test process unless explicitly testing it. The
worker polls every five seconds, with up to 25 due records per poll. A versioned
conditional transition is both atomic claim and activation, so no durable lease
can be stranded. Validation failures are stored in `activationFailure`, excluded
from polling until an advisor corrects the campaign or changes its status.
Infrastructure failures are retried on the next poll. M1 should coordinate any
worker configuration and shutdown deadline changes. Confirm the outbox collection
and indexes are initialized before any publisher runs.

## M4 contract

`GET /api/v1/campaigns/:campaignId/recipients` returns
`{success:true,data:{campaignId,count,recipients:[{leadId}]}}`. Advisors and
accepted/assigned specialists only; no email, phone, notes or names. This is a
selection snapshot, not delivery authorization. M4 must recheck campaign state,
relationship, assignment and consent when queuing/sending. Coordinate the UI's
recipient identifier labels with M4; no delivery code is changed here.

## Events

`CAMPAIGN_CREATED`, `CAMPAIGN_ACTIVATED`, and `CAMPAIGN_COMPLETED` are inserted via
the M5 outbox with the same session as the business write. IDs are
`<EVENT_TYPE>:<campaignId>`; ownerId is the advisor User ID, not profile ID.
The lifecycle is monotonic after activation, so each event type occurs at most
once per campaign. Repeated status PATCH does not enqueue again. A distinct
POST creates a distinct campaign; HTTP create-request idempotency keys are not
part of the current API contract.

## Validation

Use the repository's Node version (.nvmrc), shared npm manifests and Docker
replica set. Run from the repository root:

```sh
docker compose up -d --build
# use a test-only replica-set URI, never the development database
docker compose exec -e NODE_ENV=test -e 'MONGO_URI=mongodb://mongodb:27017/finmarket_test?replicaSet=rs0' backend npm run test:campaigns
docker compose exec -e 'CAMPAIGN_TEST_MONGO_URI=mongodb://mongodb:27017/finmarket_test?replicaSet=rs0' backend node --test src/modules/campaigns/tests/*.test.js
cd frontend
npm ci
npm run lint
npm run typecheck
npm run test
npm run build
```

Import `backend/src/modules/campaigns/tests/phase3.postman_collection.json` and
set local collection variables; supply an advisor or assigned specialist token
at runtime (never export populated credentials). Use synthetic seed data only.
Verify create template/campaign, preview audience, assign accepted specialist,
activate, revoke and deny access, then sign out/in and verify persistence after
restart with volume retained. Capture screenshots from actual execution.

## Known limitations and integration checks

- Existing template list/detail endpoints expose active templates only; no
  unsupported edit or delete actions are provided. Coordinate inactive template
  history with M1 if required. The current Lead schema has no archive state;
  the M3 query limits selection to existing eligible lifecycle statuses. M2 must
  coordinate any future archive field with campaign eligibility.
- The scheduler uses existing activation validation and optimistic concurrency;
  cross-module consent changes must also be checked by M4 at delivery time.
- M1 owns deployment, dependency versions, route guards and startup wiring.
- Full build, live API tests and deployment evidence remain mandatory before PR.
