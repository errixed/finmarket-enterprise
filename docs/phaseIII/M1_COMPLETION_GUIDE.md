# FinMarket Enterprise — Member 1 completion guide

**Owner:** @errixed (M1 — Identity, Administration & Shared Infrastructure)  
**Baseline:** December 5, 2026  
**Inputs:** `finmarket-enterprise(20261205-215558).zip` and `FinMarket-Enterprise_PhaseIII_M1_Revised(2).docx` (14 pages).  
**Scope:** finish Step 13.3, Step 13.4 and Step 14, close deferred obligations, and submit the complete project. This is a runbook, not an assertion that future code or hosting has been validated.

## 1. Where development stands

Steps 1–11 (foundation) were merged into dev and main according to the project owner. Steps 12, 13.1 and 13.2 (identity screens, backend security and tests) have been implemented. The uploaded repository is on `feature/identity-p3-m1` according to its archived Git HEAD; verify the live remote before making changes. No need to rebuild the identity feature from scratch.

| Item | Baseline evidence | Remaining action |
|---|---|---|
| Shared Next.js foundation, identity pages, JWT/RBAC, transaction helper | Present in archive | Preserve and regression-test |
| Frontend | Last supplied run: 31 files, 259 passing tests; lint/typecheck/build passed | Rerun after integration |
| Backend | Last supplied run: 310 passing tests, 110/110 syntax files, 8/8 model checks | Rerun; include new worker/outbox tests |
| Gateway | Last supplied run: 14/14 passed | Rerun after Nginx correction and deployment |
| Nginx | Earlier `nginx -t` failed because `/etc/nginx/conf.d/default.conf` was missing despite successful gateway requests | Verify mount and repeat full validation; resolution not supplied |
| Identity acceptance | `docs/phaseIII/IDENTITY_VALIDATION.md` marks automated and functional checks Passed | Attach actual dated evidence; do not treat checklist alone as proof |
| Seed | Seed test exists; excluded by `validateFoundation.sh`; acceptance file marks repeatability Passed | Obtain or rerun isolated seed test evidence |
| Outbox | `docs/phaseIII/OUTBOX_CONTRACT.md` still Proposed; no dedicated outbox implementation visible | Approve and merge M5 adapter, then verify real publishers and worker |
| Worker lifecycle | `server.js` starts Automation only; existing Delivery and Automation stops do not drain active work | Step 13.3 |
| Other feature screens | 4 Leads, 9 Campaign/Template, 3 Delivery and 8 Automation/Dashboard/Analytics pages still use `FeaturePlaceholder` | Owners replace; M1 checks all integrated routes |
| Postman | Existing collections present; updates deferred by user | Required before final submission (§10, §12.2) |
| Hosting | Not selected | Follow December 9 class instructions and complete Step 14 only after integration |

This guide was created by inspecting the source archive and specification, not by running the Docker stack or inspecting the live GitHub repository. Test counts are historical evidence, not fixed future targets. Do not copy secrets from the archived `.env` or `.git` into any deliverable.

## 2. Dependency gates and work order

1. Obtain the M5 early outbox adapter now, not after every feature finishes. Specification §§4.3, 5.8, 6.3 and 12.5 require approved contracts and a working adapter in dev **before** parallel feature development. Since foundation merges already occurred, document the outstanding gate and resolve it immediately; do not pretend it was met earlier. Feature PRs depending on it cannot pass final acceptance until it is satisfied.
2. Close outstanding local validation and submit M1's individual PR to dev; preserve the existing implementation.
3. Collect and review each member's completed feature branch, tests and interfaces. Integrate into dev only after review and mandatory CI.
4. Complete Step 13.3 (shared worker lifecycle) when interfaces are supplied. It can begin before all UI pages are complete.
5. Complete Step 13.4 (integrated regression, real event flow, security, persistence) when all required features are integrated.
6. Attend December 9 class and record hosting instructions. Prepare configuration in advance, but do not select an independent hosting solution or release production until Step 13 passes.
7. Complete Step 14 (production security, deployment, verification, documentation, final merge/release, rehearsal and submission).

### What to request from teammates

| Owner / branch | Required handoff |
|---|---|
| M2 Deren / `feature/leads-p3-m2` | CRM screens/routes and APIs; lead ownership, lifecycle, consent/unsubscribe and removal behavior; real transaction-bound lead event publishers; tests and README. Confirm archival versus deletion with instructor first. |
| M3 Wilson / `feature/campaigns-p3-m3` | Campaign/template/audience/assignment screens; activation publisher; explicit specialist campaign authorization; scheduler start/stop/drain interface if scheduling needs an autonomous worker; tests and README. Explicitly confirm whether a scheduler is needed. |
| M4 Bruno / `feature/delivery-p3-m4` | Delivery screens and queue/process/retry/history APIs; mock/approved real providers; atomic job claims, idempotency, consent recheck; delivery event publishers; start/stop-and-drain interface, config and tests. |
| M5 Godwin / `feature/automation-p3-m5` | Early outbox model/repository/schema/enqueue adapter; dispatch/retry worker, deduplication, failure recovery; existing automation worker drain; Dashboard/Automation/Analytics screens; scoped analytics and real event integration; config, tests and README. |

For each handoff require PR URL, commit SHA, changed files and endpoint/response contracts, required npm/env changes, start/stop signatures and return types, migration/index requirements, test commands/results, screenshots, known limitations and security notes. Confirm who owns each unresolved defect. M1 reviews shared changes separately and approves dependency versions. No one should modify shared layouts, auth, API client, manifests, Docker or server startup independently.

**Instructor decision:** ask whether archival satisfies lead deletion/removal; record the answer and communicate to M2; test the agreed outcome. Confirm actual hosting platform, domain/TLS approach, submission deadline, real versus mock delivery requirements and group presentation expectations on/after December 9. Set team deadlines and rehearse.

## 3. Close the independent work before integration

### 3.1 Local validation

Run from repository root with local development configuration, never production:

```bash
git status --short
git branch --show-current
git diff --check
docker compose config --quiet
test -f docker/nginx/default.conf
docker compose up -d --build --wait
docker compose ps
docker compose exec -T nginx ls -la /etc/nginx/conf.d/
docker compose exec -T nginx nginx -t
```

If the prior Nginx failure recurs, verify the host file is readable and the container has a read-only file bind mount to `/etc/nginx/conf.d/default.conf`. Inspect only mounts, not all environment values:

```bash
docker inspect --format '{{json .Mounts}}' "$(docker compose ps -q nginx)"
docker compose up -d --force-recreate --no-deps nginx
docker compose exec -T nginx nginx -t
node --test scripts/testGateway.mjs
```

If the file is missing, restore the tracked config from the correct branch after checking local changes. If the mount repeatedly fails, consider changing to an image that COPYs the tracked config or a validated directory mount; review as an M1 infrastructure PR and retest clean startup. Do not disable Nginx validation. A running master can serve an old loaded config even when a new config test fails. Never delete MongoDB volumes to troubleshoot this.

```bash
./scripts/validateFoundation.sh
```

This script runs npm ci, lint, typecheck, frontend tests/build, Docker startup, syntax/model checks, backend `test:ci`, Nginx validation and gateway tests. It uses isolated test URIs, mock providers and deliberately clears `SEED_TEST_MONGO_URI`. Run the seed suite separately with a fresh dedicated test DB:

```bash
docker compose exec -T -e NODE_ENV=test \
  -e 'SEED_TEST_MONGO_URI=mongodb://mongodb:27017/finmarket_seed_test?replicaSet=rs0' \
  backend npm run test:seed
```

If it rejects a nonempty database, verify the test source and database name before resetting **only** the disposable `finmarket_seed_test` database on the local development stack. Never run the reset against a remote or production database. Prefer an empty isolated test environment. Review `backend/tests/seed/developmentSeed.test.js` for its environment setup before changing its invocation. Record actual results. Test local repeatable seeding with approved synthetic credentials using `seed:dev` and `ALLOW_DEV_SEED=true` in development only; compare IDs/counts and verify existing passwords are not overwritten. Do not commit credentials.

### 3.2 Review remaining identity requirements and evidence

Test the real website via the gateway, using disposable accounts rather than modifying standard fixtures. Register both supported roles; reject public ADMIN registration; valid/invalid login; name/email updates (current password for email); password change invalidates old JWT; private/public profile visibility and owner-only updates; invite by email or ID; accept/decline/revoke; all four history states; admin filtering/sorting/status confirmation and permissions; self-deactivation rejected; unauthorized routes and API calls denied. Verify loading/empty/error and duplicate-submit behavior. Verify refresh requires login, logout clears cached private data, 401 clears invalid auth, 403 does not clear valid auth, incorrect current password does not unnecessarily log out. Use sign-out/sign-in and restart persistence checks (same record ID). Do not claim that ordinary logout revokes server-side JWTs; baseline only clears the browser.

`frontend/src/features/identity/README.md` and `docs/phaseIII/IDENTITY_VALIDATION.md` already exist. Add date, commit, exact commands, actual pass/fail/skip counts, evidence file or screenshot path and reviewer. Preserve the existing Delivery fixture fix: `createUserToken` supplies role, tokenVersion and expiry; do not relax JWT validation for older test tokens. The Phase III identity suite is `backend/tests/identity/identityPhaseIII.test.js` (33 tests in archive).

### 3.3 Individual PR and branch management

```bash
git fetch origin --prune
git switch feature/identity-p3-m1
git status --short
git merge origin/dev
```

Resolve conflicts deliberately; do not overwrite other owners' changes. Run validation and push the individual branch. Open a PR base `dev`, compare `feature/identity-p3-m1` with summary, screenshots, API/test evidence, env changes, known limitations and deferred integration/Postman. Ensure at least five meaningful commits per student across the project. Check current remote status first; if already merged, do not duplicate PRs. Use separate reviewed shared integration branches from latest dev for Step 13.3/13.4 and production configuration. No force pushes to shared branches.

## 4. Step 13.3 — Shared worker lifecycle and transactional outbox

### 4.1 Current source and ownership

| File | Current finding / required follow-up |
|---|---|
| `backend/src/server.js` | Connects DB, initializes identity and Automation, starts HTTP; shutdown awaits `stopAutomationWorker()` then closes HTTP and disconnects. No Delivery/outbox start. Existing stop does not truly drain. Startup failure disconnects without coordinated partial-worker cleanup. |
| `backend/src/modules/automation/initializeAutomation.js` | Initializes rule/event/execution indexes and starts polling unless `AUTOMATION_WORKER_ENABLED=false`. `stopAutomationWorker()` calls synchronous stop and nulls reference. |
| `backend/src/modules/automation/automationWorker.js` | Polls with timeout; avoids overlapping passes; stop cancels future timer only. Ask M5 to expose awaitable drain of current pass. |
| `backend/src/modules/delivery/services/deliveryWorker.js` | Exports `processDueDeliveries`, `startDeliveryWorker`, `stopDeliveryWorker`, `isDeliveryWorkerRunning`; uses interval and batch guard. Stop clears timer only. Ask M4 for async drain, including active batch. |
| `backend/src/utils/runInTransaction.js` | Existing Mongoose transaction helper uses primary reads, snapshot read concern and majority write concern. Reuse; don't add competing helper. |
| `docker-compose.yml`, `.env.example`, `backend/src/config.js` | Worker flags/intervals not fully wired; add only confirmed settings with validation. |
| `docs/phaseIII/OUTBOX_CONTRACT.md` | Proposed interface; approve actual exports, event types, metadata, IDs, failure policy and tests with M5. |

Do not assume future file names or signatures. First inspect the delivered code and document exact import paths and interfaces. M5 and M4 implement worker internals; M1 integrates and tests them. An optional campaign scheduler must be supplied by M3 if required; do not invent a scheduler just because a scheduled campaign status exists.

### 4.2 Approve outbox contract and publishers

Before integration confirm that M5's actual enqueue interface accepts the caller's Mongoose session, does not create/commit an independent transaction, validates the event schema, persists an indexed stable unique event ID, and does not dispatch before commit. `ownerId` is the owning User ID where the automation contract specifies; `advisorId` is AdvisorProfile ID; `specialistUserId` is User ID. Never interchange these IDs. Confirm approved event names (proposed names: `LEAD_CREATED`, `LEAD_STATUS_CHANGED`, `CONSULTATION_REQUESTED`, `CAMPAIGN_ACTIVATED`, `DELIVERY_SENT`, `DELIVERY_FAILED`). Actual schema controls what is valid. Update `OUTBOX_CONTRACT.md`, `API_CONTRACT.md`, `DEVELOPMENT.md` and fixture docs; mark Approved only after tests and M1/M5 agreement. Communicate exact dev commit to all members.

Publisher pattern (illustrative only; actual repository functions and event builder must be supplied by owners):

```javascript
const eventId = createStableEventIdForOperation(operationId);
return runInTransaction(async session => {
    const record = await writeBusinessRecord(input, { session });
    await enqueueEvent(buildApprovedEvent(record, eventId), { session });
    return record;
});
```

Generate/reuse a stable logical operation ID outside transaction retries; don't create a fresh event ID each time a retry callback executes. Validate the same session reaches every relevant write. No network sends inside the Mongo transaction. For Delivery, an external provider call cannot be made atomically with MongoDB; the persisted state transition plus outbox event must be atomic, with provider idempotency and uncertain-result recovery handled by M4. Do not promise exactly-once external delivery if the provider cannot guarantee it. No duplicate direct publication plus outbox publication for the same logical event. No private notes, contact details, passwords, tokens or provider credentials in metadata.

Acceptance tests (actual DB with replica set):

- [ ] Successful business write and outbox insert commit together.
- [ ] Forced publisher/enqueue failure rolls both back; forced business failure leaves no event.
- [ ] Uncommitted events are invisible to dispatcher; committed events survive restart.
- [ ] Concurrent duplicate IDs cannot cause duplicate effects; unrelated operations remain distinct.
- [ ] Dispatcher claims work atomically across two worker instances; stale claims recover according to agreed lease policy.
- [ ] Temporary failures retry with stable event ID and bounded backoff; permanent failures are recorded; exhausted attempts visible for authorized operational review.
- [ ] Crash after downstream effect but before acknowledgement/redelivery does not duplicate action; uncertain external outcomes are handled safely.
- [ ] Unsupported event types, unsafe metadata, invalid IDs and cross-owner events are rejected.
- [ ] Real M2/M3/M4 events reach M5, not just simulated events; no recursive delivery-trigger loop.
- [ ] Tests cover restart, due time, disabled rules and deduplication; no separate publisher retry engines.

### 4.3 Integrate server startup and shutdown

Agree a lifecycle contract with owners: initialization waits for indexes; start is idempotent and reports failures; stop disables new scheduling/claims and resolves only after in-flight work settles or has a safe documented timeout/recovery path. A synchronous `stop()` returning undefined cannot prove draining, even if called with `await`.

Edit `backend/src/server.js` once interfaces are known. Recommended orchestration:

1. Validate configuration before any service starts. Install signal handling early enough to handle startup interruption. Connect to writable MongoDB replica set.
2. Await identity indexes and all required feature/outbox model initialization. Do not expose healthy HTTP before essential startup succeeds. Avoid starting the old Automation worker twice; if M5 separates index initialization and start, use the new interface.
3. Start enabled workers only after dependencies are ready. Use actual exports from M4/M5 and approved M3 scheduler. Keep a list of successfully started services and their stop/drain functions. Fail startup safely if required initialization fails, stop any partial starts, disconnect, log sanitized error and exit nonzero.
4. Start HTTP listening and handle listening errors. Readiness must report unavailable during shutdown or loss of DB; keep health probes and startup order aligned.
5. On SIGTERM/SIGINT, guard against duplicate shutdown, stop accepting new requests and prevent new worker claims, allow active requests and batches to finish. Define shutdown order with owners so events produced by draining work are durably queued and safe to resume on next startup. Wait for HTTP and worker drain before disconnecting MongoDB. If multiple stops fail, still attempt remaining cleanup and log errors safely. Set a bounded shutdown deadline and nonzero exit on failure; Docker `stop_grace_period` must exceed application drain timeout with margin. Do not pretend a forced shutdown was graceful. Keep durable claims recoverable.

Suggested structural interface (adapt, not a drop-in replacement):

```javascript
const startedWorkers = [];

async function startWorker(name, start, stopAndDrain) {
    await start();
    startedWorkers.push({ name, stopAndDrain });
}

async function stopWorkers() {
    const results = await Promise.allSettled(
        [...startedWorkers].reverse().map(worker =>
            Promise.resolve().then(() => worker.stopAndDrain())
        )
    );
    if (results.some(result => result.status === "rejected")) {
        throw new Error("Worker shutdown failed.");
    }
}
```

Use concurrent draining only if owners confirm workers are independent; otherwise explicitly order stops according to dependency graph. This illustration does not implement readiness, HTTP close or partial failure cleanup itself. Test those in the actual lifecycle. If a start can partially succeed then throw, the owner must make that start self-cleaning or provide a cleanup hook before invocation.

### 4.4 Configuration and startup wiring

Actual baseline settings used by existing worker code: `AUTOMATION_WORKER_ENABLED` (defaults enabled unless false), `AUTOMATION_WORKER_INTERVAL_MS` (default 30000), `DELIVERY_WORKER_INTERVAL_MS` (default 30000). Delivery rate limiter reads `DELIVERY_MAX_CONCURRENT_SENDS`, `DELIVERY_RATE_LIMIT_MAX`, `DELIVERY_RATE_LIMIT_WINDOW_MS`; Facebook reads `META_GRAPH_API_VERSION`. Determine accepted values from final owner code. The baseline Compose does not pass these worker settings through. Ask owners to agree explicit enable flags, intervals, batch/lease sizes, retry delays and max attempts for new workers; don't invent final env names. Ensure simulation is disabled in production, using the actual final setting (inspect automation config). Validate numbers and booleans, reject unsafe values, document defaults and units. Tests should disable background polling unless testing it intentionally. Forward all approved env settings to backend only and update `.env.example`, CI and root README; no frontend provider secrets.

Example Compose environment additions for **existing** names (other final names depend on handoff):

```yaml
AUTOMATION_WORKER_ENABLED: ${AUTOMATION_WORKER_ENABLED:-true}
AUTOMATION_WORKER_INTERVAL_MS: ${AUTOMATION_WORKER_INTERVAL_MS:-30000}
DELIVERY_WORKER_INTERVAL_MS: ${DELIVERY_WORKER_INTERVAL_MS:-30000}
```

In CI Docker smoke/seed jobs, avoid worker races with synthetic pending fixtures: explicitly disable autonomous workers for repeatability if necessary, and run dedicated worker-enabled lifecycle tests separately. Existing health endpoint should not claim readiness when DB is down. Confirm all collections have indexes before worker claims. Atomic DB claims, not in-process timer flags alone, must prevent duplicate processing across containers.

### 4.5 Step 13.3 verification and completion

Add tests using controllable fake workers for ordering and failure cleanup and real isolated DB tests for claim/drain/restart. Check startup with workers enabled/disabled, duplicate start, no overlapping work, shutdown during slow batch, transient error recovery, failed startup cleanup, invalid env, DB unavailable, multi-instance claim and event recovery. Use `docker compose stop -t <approved-seconds> backend` and inspect sanitized logs; restart using `docker compose up -d --wait backend` and confirm persisted work. Do not run crash tests against production or real provider accounts.

Run `./scripts/validateFoundation.sh`, dedicated outbox/worker tests supplied by owners, and CI. Update docs, record actual outcomes and open integration PR to dev. Step 13.3 is complete only when all required workers are integrated, drain correctly, configuration is documented, and approved outbox flow is proven. A timer that stops but abandons current database operations is not complete.

## 5. Step 13.4 — Integrate member features and validate the complete application

### 5.1 Merge and review procedure

Use a clean clone or dedicated integration worktree; use isolated local Compose project/database volumes (review actual project names and port conflicts before starting). Fetch remote branches and review each PR against current dev. Integrate the approved foundation adapter first, then individual feature PRs in dependency order (typically M1 identity, M2 CRM, M3 campaigns, M4 delivery, M5 final automation; actual dependency graph and reviewed PRs determine order). Worker lifecycle changes can be reviewed separately when their contracts are ready. For each PR:

- Inspect changed paths, commits, API and data model changes, new dependencies, environment variables, migrations and tests. Make owners resolve feature-specific defects in their branch; M1 supplies shared corrections separately.
- Require real pages, no placeholder/static mock data for final features. Ensure all routes import feature-owned pages, no extra frontend or direct Next.js DB/business API access. Preserve the single API client and Next.js application.
- Check CI on latest merged base and rerun local regression after each merge; never merge red checks. Check secrets in changes, logs and screenshots. Keep evidence with exact commit.
- Check feature README, actual API response shapes, IDs (`id` vs `_id`), pagination, error codes and route links. Use existing validation; do not silently change contracts to make tests pass.

Example integration workflow (choose unique branch name and do not duplicate an existing branch):

```bash
git fetch origin --prune
git switch dev
git pull --ff-only origin dev
git switch -c feature/shared-integration-p3
```

Use GitHub PRs into dev for members' changes rather than copying whole folders from ZIPs. After feature PRs merge, sync integration branch with dev and resolve only necessary shared conflicts. Run full validation. Push integration branch and submit reviewed PR into dev. Repeat if dev changes after validation. Do not merge into main until the final integrated candidate is approved.

### 5.2 Frontend route and role review

Compare `frontend/src/config/routes.ts`, `navigation.ts`, `permissions.ts`, `src/auth/`, shared layouts and real backend guards with the authorization matrix on pages 3–4 of the Member 1 specification. Check routes for every role, not just menu visibility. Use client-side navigation or authenticate again after a browser refresh (in-memory token baseline). Confirm guest pages redirect authenticated users appropriately and unknown/malformed IDs safely fail. Review the following route groups; actual paths in `src/app/` remain authoritative:

| Routes | Expected access |
|---|---|
| `/`, `/advisors`, `/advisors/[id]` | Public; only active public profiles |
| `/login`, `/register` | Guest; public ADMIN registration prohibited |
| `/dashboard`, `/account`, `/account/security` | Authenticated; role-scoped content |
| `/account/advisor-profile`, `/collaboration` | Advisor only |
| `/collaboration/invitations` | Specialist only |
| `/admin/users`, `/admin/users/[id]`, `/admin/roles`, `/admin/assignments` | Admin only |
| `/leads`, `/leads/create`, `/leads/[id]`, `/leads/[id]/edit` | Advisor; owned lead only |
| `/campaigns`, `/campaigns/[id]`, `/campaigns/[id]/edit` | Advisor owned; Specialist explicitly assigned, restricted edits |
| `/campaigns/create`, `/campaigns/[id]/specialists` | Advisor only; owned campaign |
| `/campaigns/[id]/audience`, `/templates`, `/templates/[id]` | Advisor owned; Specialist only authorized content, no private lead data |
| `/templates/create` | Advisor only |
| `/deliveries`, `/deliveries/[id]` | Admin read-only; Advisor own; Specialist assigned/authorized |
| `/deliveries/create` | Advisor own; Specialist assigned/authorized; no admin send |
| `/automations`, `/automations/[id]`, `/automations/events`, `/automations/executions` | Admin authorized read-only; Advisor own; Specialist assigned |
| `/automations/create` | Advisor only |
| `/automations/[id]/edit` | Advisor own; Specialist only explicitly permitted modifications |
| `/analytics` | Admin authorized summary; Advisor own; Specialist assigned, no private lead data |
| `/unauthorized`, not-found | Safe message and appropriate return/sign-in |
| `/dev-ui` and subpaths | Local reference only; unavailable via production gateway |

Check shared navigation, responsive layout, keyboard focus, labels, readable contrast, text status indicators, table responsiveness, dialogs, disabled submissions, retry states, errors, empty results, success feedback and API refresh after updates. Verify server-side pagination where supported; client filtering must not expose unauthorized records. Check no fictional analytics or unsupported controls. `FeaturePlaceholder` can remain as a reusable component but no required route should render it in final release. Search tracked files:

```bash
git grep -n FeaturePlaceholder -- frontend/src/features
```

Investigate any matches, don't delete the shared component blindly. Review shared CSS tokens and scoped styles; ensure no added React Router/Vite, alternate fetch layer, unchecked any or type suppressions.

### 5.3 Cross-module functional and security test matrix

Use isolated test DB plus synthetic data. Start with two advisors (A and B), two specialists (S and T), admin and inactive user. Create a new run-specific record and record its ID securely; don't hardcode IDs in screens. Perform positive and negative tests through API **and** UI; hidden UI is not proof of backend authorization. Have owners add missing automated regression cases. Do not send real marketing messages in test environments.

| Test | Expected outcome |
|---|---|
| Register/login Advisor A and Specialist S | Transactional advisor profile; specialist no profile; real JWT and `/auth/me` identity |
| A invites S, S accepts | Accepted relationship; other advisor/specialist cannot read/respond/revoke improperly |
| A creates consenting, nonconsenting, unsubscribed leads, B creates separate leads | A sees own only; B and S cannot access A private data; admin no general CRM bypass |
| Lead lifecycle and agreed deletion/archive | Valid transitions, invalid state rejected; approved removal behavior and event consistency |
| A creates email/Facebook template and campaign, previews audience | Only eligible owned leads; channel/template validation; safe audience counts for specialist |
| A assigns S to one campaign | Accepted relationship AND explicit assignment required; S sees assigned campaign only; T denied; S cannot assign others or change restricted lifecycle |
| Campaign activation and schedule | Valid audience/template, correct state, real committed event; no duplicate activation effects; due scheduling matches approved implementation |
| Queue delivery to eligible lead (mock) | Owner or authorized assigned specialist only; valid campaign/channel/consent; record created and safe history |
| Nonconsent, unsubscribe, spoofed advisor/lead IDs, channel mismatch, inactive account | Rejected; no unauthorized send; recheck consent and relationship at processing time according to approved policy |
| Process due job, concurrent processing, retry | Not early; atomic claims; one logical send; bounded safe retries, no blind uncertain retries, durable history |
| M5 creates rule then new real business event | Outbox committed, dispatcher runs, real event stored once, matching rule creates expected execution; delayed actions run only when due |
| Rule disabled / foreign campaign / duplicate event | No forbidden or duplicate effect; correct recorded result |
| Analytics/dashboard | A own, B separate, S only assigned; admin explicitly authorized summaries; counts match DB; no fictional metrics |
| Admin review deliveries/automation | Authorized read-only, no mutation/creation of business records |
| A revokes S or admin revokes relationship | Existing token no longer grants collaboration even if campaign assignment remains; direct API and links reject. Test queued delivery/automation policies per owners. |
| Deactivate/reactivate S | Login/protected token denied while inactive; previously issued token remains invalid after reactivation |
| Change password | Old credentials and old tokens rejected; new login works |
| JWT malformed, missing claims, wrong issuer/audience/signature, expired | 401; no resource leakage; preserve 403 sessions and invalid-password behavior |
| Persistence | Save record, sign out/in, retrieve same ID, restart containers retaining volumes, retrieve same ID; unrelated user denied |
| Unexpected failures | 400 validation, 401 reauth, 403 denied, 404 missing/concealed, 409 invalid state/duplicate, 429 rate limit, 500/503 safe error; no stacks, tokens or credentials |

Important baseline review: `backend/src/modules/delivery/middleware/deliveryAuth.js` delegates to shared `authenticate` when present, but contains a fallback custom JWT verifier that does not enforce all strengthened claims. Ask M4 to remove that fallback or fail closed when shared auth is unavailable; ensure every module uses shared authoritative authentication. Verify direct API calls with manually crafted missing-role/tokenVersion claims fail for all protected modules. Review all owner authorization paths including delivery processing/retry and automation adapters. Do not grant broad ADMIN bypass. Check queued work cannot bypass current authorization or consent requirements. Respect approved semantics for owner-authorized automation independent of specialist access.

### 5.4 Automated and CI verification

From integrated root (development/test only):

```bash
./scripts/validateFoundation.sh
node --test scripts/testGateway.mjs
docker compose exec -T nginx nginx -t
```

Run isolated seed suite as in §3.1 and all new owner-specific suites, including dedicated outbox/worker tests; inspect actual scripts in `backend/package.json`. Existing test scripts: `test:identity`, `test:leads`, `test:campaigns`, `test:delivery`, `test:automation`, `test:transactions`, `test:seed`, `test:ci`. Do not use production URI or real providers for any integration test. Ensure CI sets required new test DB environment variables and uses the actual new test scripts. Ensure all expected suites actually execute rather than skip because an env var is missing. Record updated counts and reasons for intentional skips.

Inspect `.github/workflows/ci.yaml`: baseline includes backend validate/test, frontend lint/typecheck/test/build and standalone check, Docker build/integration (seed twice, gateway, networking and restart), backend/frontend dependency audits and aggregate CI Status. Verify all six visible checks pass (or all checks after approved workflow changes). Preserve Node version and lockfiles, `npm ci`, standalone output and private services. Add new lifecycle/outbox tests, model/index checks and approved env settings to CI. CI's volume deletion is appropriate only on its isolated disposable runner; never copy to production. Check secrets with available repository secret scanning or an approved local scanner including history; do not print secrets. Audit production dependencies and resolve or document approved risks, not blind `npm audit fix --force`.

Record actual results in `docs/phaseIII/IDENTITY_VALIDATION.md` and a new suggested `docs/phaseIII/INTEGRATION_VALIDATION.md`: commit SHA, date, test command, DB/test environment, counts, result, screenshot/log reference and owner. Update fixtures to reflect agreed models, real event examples where available and no broken seed assumptions. Verify existing seeded counts and repeatability after schema changes; avoid automatic background workers mutating fixtures during checks. Test clean clone startup in a fresh local environment. No release while required tests or feature placeholders fail.

### 5.5 Deferred Postman work (required before final submission)

User chose to defer this in Step 13.2, not remove the requirement. Specification §§10 and 12.2 require updated requests. Existing `postman/` includes `complete.postman_collection.json`, Phase I/II collections and previous test run JSON. Inspect current collection before editing; use one clearly named final Phase III collection or update the approved consolidated one, preserve historical collections. Add `GET /api/v1/advisors/me` (owner private profile), `GET /api/v1/advisor-assignments/history` (participant scoped) and update changed request/response/error contracts for all identity endpoints and new member endpoints. Set base URL to variable `{{baseUrl}}` (local http://localhost:8080), use variable-based tokens/IDs from login/create responses, no real passwords or access tokens in exports. Include admin/advisor/specialist test flows, invalid credentials/role/ownership/expired token cases, duplicate invitation/email and inactive advisor acceptance; ensure saved examples are synthetic. Run against isolated local test stack and sanitize reports. Each feature owner supplies their requests; M1 consolidates and validates. Postman is test evidence, not required for end-user operation.

### 5.6 Step 13 completion gate

- [ ] M1/M5 contract approved, adapter and all publishers integrated and proven atomic.
- [ ] Required worker start/stop/drain and restart recovery validated.
- [ ] All owner PRs merged into dev with mandatory checks and real screens.
- [ ] All role/ownership/consent/revocation and real event regression cases pass.
- [ ] Foundation, seed, Nginx, Docker, gateway, security checks and clean clone pass.
- [ ] All feature docs and final shared integration docs updated; test evidence captured.
- [ ] Any outstanding Postman work completed before final submission.
- [ ] Integrated release candidate reviewed, no unresolved release-blocking defects.

## 6. Step 14 — Production readiness and deployment (after December 9 and Step 13)

The specification intentionally does not name a hosting provider. Do not assume a VM, PaaS, managed MongoDB or specific DNS platform. Exact commands depend on the class instructions and approved target. This section provides a deployment decision checklist and a conditional Docker-host procedure because the baseline uses Compose. If the approved platform uses another model, translate the same controls into that platform's configuration and document actual commands. No unapproved deployment.

### 6.1 Record hosting decision and release plan

Fill in after December 9:

| Decision | Actual approved value |
|---|---|
| Hosting provider/service and deployment method | TBD |
| Domain/live HTTPS URL and DNS owner | TBD |
| TLS termination and trusted proxy topology | TBD |
| MongoDB service, replica set, auth/TLS and backup mechanism | TBD |
| Secret manager / runtime environment configuration | TBD |
| Build/deploy mechanism and immutable release identifier | TBD |
| Provider modes (mock or verified real), approved demo recipients | TBD |
| Worker settings and scaling strategy | TBD |
| Backup schedule, retention, restore target, RPO/RTO | TBD |
| Rollback procedure, operators, cost limits and deadline | TBD |

Agree maintenance window, rollback owner and data migration strategy. Use a separate staging environment if possible. Do not reuse local `.env`, seed data, test passwords or a production database for testing.

### 6.2 Production configuration: gaps in the baseline

| Source | What must change or be verified |
|---|---|
| `docker-compose.yml` | Local MongoDB is a single-node rs0 without authentication, private bridge and named volume. Private network alone is not sufficient production DB security. Use approved authenticated/TLS-protected private persistent replica set, restricted DB users and backup strategy. Keep transaction support. |
| `docker/nginx/default.conf` | HTTP port 80; forwards `$scheme`; if TLS terminates upstream, current scheme can be wrong. Configure real HTTPS and trusted proxy headers based on topology. Keep `/api/v1/` and `/_next/` routing and `/dev-ui` blocking. |
| `backend/src/config.js` | Validates port, URI, secret length/placeholders; add production-specific safeguards as needed (no localhost public origin, no unsafe DB/provider settings, simulation disabled, validated worker config). Do not expose secret values. |
| `backend/src/app.js` | CORS uses configured origin; Helmet present. Set precise deployed HTTPS origin. Configure Express trust proxy only for known hops/networks if needed; never blindly trust arbitrary forwarded headers. |
| `frontend/next.config.mjs`, `frontend/Dockerfile` | Standalone Next build, internal backend proxy; verify actual internal service names/ports for target. Relative `/api/v1` should work via public gateway. No secret browser env variables. |
| `.env.example` | Local placeholders; extend documented variables and production notes; keep real `.env` ignored. |
| `backend/scripts/provisionAdmin.js` | Controlled creation uses `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (minimum 12 chars, max 1024 bytes), rejects existing email and hashes password. Use unique securely supplied production credentials. |
| `backend/scripts/seedDevelopment.js` | Development only; never run in production. Verify all new fixture services reject production. |
| `scripts/testGateway.mjs` | Uses `GATEWAY_URL` default localhost:8080; adapt HTTPS smoke execution and expected statuses for approved target. No production mutations in smoke suite. |

For approved self-managed MongoDB use authentication, least-privilege app database account, secure replica-set member authentication/keyfile or equivalent, persistent volume, restricted firewall/private network, TLS where required, reliable health probe, and backups. Do not simply enable auth on an existing populated production volume without a planned migration/bootstrap procedure. A managed replica set may be simpler if approved; validate private access, TLS and transactions and remove local Mongo dependency from production Compose only if appropriate. Never publish 27017. Only the approved public ingress should be internet-accessible; internal backend/frontend ports must remain private. Use dedicated secrets and rotation procedure. Verify storage encryption and access controls per provider. Document that a single-node replica set supports transactions but is not high availability.

### 6.3 Configure environment and security

Use the host's secret manager or restricted non-versioned env file. Generate a unique random JWT secret (e.g. `openssl rand -hex 32` in a secure local session; store output securely, don't paste into logs). Configure `NODE_ENV=production`, production `MONGO_URI`, exact `CORS_ORIGIN=https://<approved-domain>`, JWT issuer/audience/lifetime, production worker settings and approved provider selection. `JWT_SECRET` must have >=32 bytes and must not be a placeholder. Keep `ALLOW_DEV_SEED=false`; no development credentials. Inspect final simulation flag and enforce disabled in production. Configure real provider credentials only if approved, with least privilege and limited recipients; mock may be the correct course-approved mode. Never claim mock delivery is real. Document configuration key names, not values. Restrict access to logs and sanitize them (backend request logger strips query strings; check Nginx access logs, worker errors and provider failures too). Never include tokens/passwords in URLs. Verify network/firewall and container non-root runtime. Pin approved images or deploy immutable build artifacts; record exact version/digest. Restrict SSH/management interfaces to authorized operators. Update security headers; enable HSTS only once HTTPS works consistently and approved domain scope is understood.

TLS options (select approved topology): if Nginx terminates TLS, configure cert/key securely, port 443, HTTP-to-HTTPS redirect (health checks must still work), correct `$scheme`; automate renewal and verify certificate. If a trusted platform load balancer terminates TLS, restrict origin access to trusted ingress, use its verified forwarded scheme instead of blindly accepting public `X-Forwarded-Proto`; set accurate host/IP headers and ensure backend trusts only approved hops. Never forward untrusted incoming headers as authoritative. Test TLS chain, redirects, HTTPS API and static assets, no mixed content. Configure CORS allowed origin accurately; verify disallowed origin doesn't receive allow-origin header. CORS is not authorization.

### 6.4 Backup and restore before release

Select an approved backup method suitable for the actual deployment (managed snapshots/point-in-time recovery or consistent MongoDB backup). Document schedule/retention, RPO/RTO, encrypted storage separate from primary DB, access control, monitoring and restore steps. Suggested starting policy if no course requirement: daily backup with 7-day retention, plus pre-release backup; confirm cost and acceptable recovery window. Do not assume a raw copy of a live Mongo volume is consistent. For a self-managed replica set, use a supported consistent dump/snapshot strategy; `mongodump --oplog` requires an appropriate full replica-set dump and oplog replay rules. If using database-scoped dump, use approved quiescence/snapshot consistency mechanism instead. Use matching supported tools and secure connection configuration, not inline credentials exposed via process arguments/logs. Never restore over production as a test.

Restore drill: take a backup from approved staging or a sanitized authorized production snapshot; restore to a **separate isolated authenticated replica set** with workers and real providers disabled; verify indexes/unique constraints and transactions, counts, same record IDs and relationships, login/profile retrieval with appropriate test credentials, event/outbox recovery without external sends. Record backup date, restore start/end, recovery point, checks, actual duration and success. Restrict/delete temporary restore data per policy. Confirm production restoration runbook includes maintenance mode, stopping workers, verified target, rollback and revalidation. Do not declare backup complete until restore was tested.

### 6.5 Release and deploy (conditional Compose example)

After green dev integration, review final dev-to-main PR with all members' approvals and evidence. Ensure production config is reviewed and secrets remain outside repository. Follow actual approved release process (if a staging deploy is required before main merge, do that first). Tag the reviewed release candidate only when appropriate; record full Git SHA and deployed image versions. Don't deploy an unreviewed mutable branch. On an approved Docker host, with a production configuration created/reviewed for the actual platform, commands may follow this pattern:

```bash
git fetch origin --tags
git checkout <approved-release-commit>
docker compose --env-file <secure-env-file> -f <approved-production-compose-file> config --quiet
docker compose --env-file <secure-env-file> -f <approved-production-compose-file> up -d --build --wait
docker compose --env-file <secure-env-file> -f <approved-production-compose-file> ps
```

These are placeholders, not executable as written. Use the exact reviewed file stack (include base `-f docker-compose.yml` if the production file is an override). For platform deployment, use its approved build/release mechanism instead. Never publish a plaintext local stack unchanged. Check DB migration/index requirements with owners before deploy; perform pre-release backup, test backward compatibility and avoid destructive changes. For staged deployment validate health, then provision admin securely through the existing `npm run admin:provision` in backend runtime with production DB and credentials supplied by the approved secret mechanism. The provisioning script rejects existing email; do not overwrite it or run a dev seed to obtain admin. Verify login and rotate/access credentials as agreed. Use temporary secret injection without printing values and remove provisioning variables when no longer needed.

Rollback: record prior known-good image/commit and compatible configuration; if deployment or health/security verification fails, stop rollout and revert to previous approved release if schema permits. If schema is incompatible, use agreed migration/restore plan with authorization and understand potential data loss. Preserve volumes; never run `docker compose down -v` on persistent environment. Verify health, data and workers after rollback. Document actual commands and owners.

### 6.6 Production smoke and feature acceptance

Run read-only smoke against approved URL:

```bash
GATEWAY_URL=https://<approved-domain> node --test scripts/testGateway.mjs
curl --fail --silent --show-error https://<approved-domain>/health
curl --fail --silent --show-error https://<approved-domain>/api/v1/health
curl -I https://<approved-domain>/
```

Adapt expected status if approved platform uses a redirect; do not relax security assertions to hide bugs. Check HTTP redirects to HTTPS, certificate validity and renewal, security headers, no public `/dev-ui`, no exposed DB/backend/frontend ports, no mixed content, correct static assets and API. Verify workers enabled as intended, DB health, due jobs and no duplicate effects, logs sanitized, CORS, rate limits and deployment persistence. Each member validates own feature using authorized disposable synthetic data, mock/approved safe providers; no broad test suite or seed against production. Test real registration/login and role-scoped pages, verify admin controls, unauthorized direct API, revoked access and no data leakage. Use staging for destructive tests, password/token tests, forced outages and restart/recovery where production testing would disrupt service. For required deployed persistence, schedule a controlled restart with approved test record and verify same ID afterward; do not disrupt live users without authorization. Document actual results and known limitations. Do not disclose secrets in screenshots.

### 6.7 Final documentation and operations

Update root `README.md`: actual live URL, approved hosting service, architecture and ports, clean local setup, production deploy/config instructions, environment variable names and defaults, secure admin provisioning without credentials, worker lifecycle and outbox flow, database backup/retention/restore procedure and tested results, operational health/log checks, rollback steps, provider modes, user roles, local dev seed/test commands, current feature docs and known limitations. Update `.env.example`, `docs/phaseIII/DEVELOPMENT.md`, `API_CONTRACT.md`, `OUTBOX_CONTRACT.md`, `FIXTURES.md`, identity README and integration evidence. Record production release commit, deployment date, smoke checks and feature owner signoff. Keep private production access details in appropriate secure team channels; no passwords, tokens, connection strings or populated env files in Git.

## 7. Final deliverables and presentation (specification §12)

### 7.1 Submission checklist

- [ ] All assigned identity and shared backend/frontend changes committed and reviewed; all teammate features merged.
- [ ] All automated tests, Nginx validation, seed tests, real event and authorization evidence available; mandatory CI green.
- [ ] Updated sanitized Postman collection and test evidence, including new identity endpoints.
- [ ] Feature README plus complete shared production README and integration contracts; known limitations documented honestly.
- [ ] Screenshots or short demo using real local data; no credentials, tokens or private contacts exposed.
- [ ] PR history and at least five meaningful commits per student verified; final dev-to-main integration coordinated and reviewed.
- [ ] Deployed application available at approved HTTPS URL; production admin provisioned securely; private persistent DB and tested backups/restore; worker and health checks complete.
- [ ] All members confirm deployed feature validation; joint rehearsal complete; submission deadline and required submission location confirmed with instructor.

### 7.2 Integrated demonstration (required sequence)

Use one coherent synthetic scenario and record IDs securely. Create new disposable accounts rather than modifying standard fixtures. Ensure the accepted relationship is not revoked until later in the demo. Prepare a rule before generating the **new** event that will trigger it; an earlier activation alone cannot prove a newly created rule works. Verify data and mock provider mode before rehearsal.

| Order | Presenter | What to demonstrate |
|---|---|---|
| 1 | M1 | Register advisor and specialist, sign in, show `/auth/me`-derived identity/role, advisor profile, invite specialist and accept. |
| 2 | M2 | Create lead, consent and lifecycle; demonstrate ownership and removal behavior if required. |
| 3 | M3 | Create template and campaign, select eligible audience, assign specialist and activate; demonstrate assignment restrictions. |
| 4 | M4 | Queue and process authorized mock or verified real delivery, show delivery history and appropriate status. |
| 5 | M5 | Create automation rule, generate new real business event, show durable outbox/event/execution and scoped analytics/dashboard. |
| 6 | M1 | Admin user/role and authorized read-only oversight, direct unauthorized access rejection, revoke relationship and verify specialist loses access despite assignment, sign-out/in and same record retrieval, restart with DB volume retained and same ID, unrelated user denied, show deployed HTTPS environment and production configuration without secrets. |
| 7 | All | Explain architecture, API interaction, security, data relationships and decisions; answer questions using real source/test evidence. |

Your technical explanation: browser -> Nginx -> Next.js/Express -> MongoDB; why single API client and shared shell; JWT in memory, role/ownership checks, tokenVersion invalidation on password/status changes, why logout alone is not server token revocation; transactional User/AdvisorProfile registration; relationship vs explicit campaign assignment; same-session outbox and stable IDs; worker drain/atomic claims; isolated tests and CI; production TLS/private DB/backups. Explain the distinction between your code and other members' features. Do not claim real provider sends or tests that were not performed.

## 8. Specification coverage / final sign-off

| Member 1 specification | Completion location |
|---|---|
| §§1–3 Business case, ownership and architecture | Steps 1–12; review all integrated routes and dependencies (§5) |
| §4 Shared security/integration contracts | Outbox approval (§4), role and API regression (§5) |
| §5 Foundation, seed, CI, handoff | Baseline verification (§3), integration release gate (§5) |
| §6.1 Shared backend lifecycle | Step 13.3 (§4) |
| §6.2 Identity/JWT | Steps 13.1/13.2; final tests (§3, §5) |
| §§6.3–6.4 Integration/data integrity | Outbox, instructor deletion decision, worker/security tests (§2, §4, §5) |
| §§7–9 UI and API | Step 12; real feature and authorization review (§3, §5) |
| §10 Testing/acceptance | Steps 13.2/13.4, deferred Postman, CI/evidence (§3, §5) |
| §§11–11.1 Deployment/readiness | Step 14 (§6), after December 9 and integration |
| §§12.1–12.5 Git, deliverables, presentation, gates | §2, §3.3, §5–7 |

Final rule: mark a gate complete only with a specific reviewed commit and actual evidence. If worker interfaces, hosting instructions, instructor deletion decision or test results are missing, explicitly record the blocker rather than inventing functionality or marking it done. This guide covers the remaining responsibilities in the revised Member 1 document; the final owner-specific APIs, worker interfaces and hosting commands must be filled in from the future handoffs and approved class instructions.
