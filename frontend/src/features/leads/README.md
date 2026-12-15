# Phase III — Member 2: Lead Management (CRM)

Status: **Review draft — archival approval and full environment validation pending.**

Baseline: team `dev` (b2d919a274ff01b7e8ade0d96200a1dacbc458fa).
Assigned branch: `feature/leads-p3-m2`, target: `dev`.

## Routes and operations

| Screen | Route | API |
| --- | --- | --- |
| Lead directory | /leads | GET /leads (server search/filter/pagination) |
| Create | /leads/create | POST /leads |
| Details | /leads/:id | GET /leads/:id, PATCH for next status |
| Edit | /leads/:id/edit | GET, PATCH /leads/:id |
| Pipeline | /leads?view=pipeline | GET /leads per status, PATCH next stage |
| Consent and removal | /leads/:id?view=consent | PATCH consent, proposed DELETE archive |

The feature uses Next.js App Router, strict TSX/TypeScript, shared RoleGuard,
centralized API client and shared components, with scoped styling. The
protected workspace layout remains unchanged. Pipeline and consent/removal are
feature-owned views on the existing approved route paths, because the M1
route allowlist does not yet include new path segments. No shared routing
configuration is changed. No owner ID is manually entered;
only authenticated advisors can access the UI and Express restricts each
request to its owning AdvisorProfile. Admin and Specialist are denied.

The API returns success/data and list pagination. Backend validation is
authoritative. Create defaults to NEW and false consent; edit preserves
ownership and lifecycle. The pipeline uses paginated real records, and only
allows the next forward transition. Errors and refresh are handled; no private
records are stored in browser storage. Outbox event metadata excludes contact
details. See backend feature README for archival and event contracts.

## Local verification (from repo root)

Use the existing team Docker setup and disposable development/test data.
Never commit populated environment files or exported tokens.

1. Follow root README to configure .env, replica set, gateway and Docker.
2. Run `docker compose up -d --build --wait`. Use approved synthetic fixtures.
3. Backend: use existing test-only configuration and invoke
   `docker compose exec -e NODE_ENV=test -e MONGO_URI='mongodb://mongodb:27017/finmarket_test?replicaSet=rs0' backend npm run test:leads`
   with team-approved test JWT configuration.
4. Frontend: in frontend, `npm ci`, then `npm run lint`,
   `npm run typecheck`, `npm run test`, `npm run build`.
5. Import `postman/FinMarket-Enterprise_PhaseIII_M2.postman_collection.json`.
   Supply a valid synthetic test password as a private environment variable.
   Use isolated local DB and run the collection sequentially.
6. Run integrated regression, delivery processing and container restart
   persistence tests with M1/M3/M4/M5. Verify authorization again after login.

## Demo and evidence capture checklist

- Login with a synthetic advisor, directory / create / details / edit.
- Move a consenting lead NEW → CONTACTED → CONSULTATION_REQUESTED → CONVERTED.
- Show pipeline and server-backed directory filters; show duplicate email error.
- Withdraw consent, show unsubscribe timestamp, verify queued delivery denied.
- With approved archive policy: archive, display history and verify read-only.
- Login as unrelated advisor (404) and specialist (403).
- Sign out/in, retrieve the same record, restart the container preserving volume.
- Save sanitized screenshots of each screen, actual test output and CI result.

## Local validation results

Validated on Node.js 24 and an isolated MongoDB 7.0.14 replica set using the
team dependency versions. Backend syntax and model validation (8/8), lead
HTTP and integration tests (12/12), existing cross-module integration (7/7),
frontend ESLint, TypeScript, Vitest (284/284 across 36 test files), and
production build all completed successfully. The Member 2 Postman collection
ran on the real Express/MongoDB stack: 26/26 requests and 36/36 assertions.
The queued mock email test
verified actual processing denial after archival. Docker volume restart,
full-team consolidated Postman execution, and deployed environment verification
are not claimed by these results.

## Known limitations / owner approvals

- Archive instead of hard deletion is proposed; M1 must obtain instructor
  approval before finalizing. Archive policy retains unique email reservations.
- M3/M4/M5 integration and analytics treatment of archive must be coordinated.
- Actual scheduled processing and restart persistence require real Docker/MongoDB.
- Shared auth tokens are memory-only; a full page refresh requires sign-in.
- No deployment provider selected; follow M1's deployment instructions.
- This draft was prepared with OpenAI ChatGPT assistance. Review code and
  reproduce validation before submitting; no passing CI or screenshot claims
  are made unless they are actually observed.
