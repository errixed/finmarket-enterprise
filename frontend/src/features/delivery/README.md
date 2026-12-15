# Delivery Feature (M4)

Phase III Email and Facebook communication delivery for FinMarket-Enterprise (`feature/delivery-p3-m4`).

## Routes
- `/deliveries` (`DeliveriesPage`): Delivery history, status counts, provider mode (`MOCK_EMAIL`, `GMAIL_SMTP`, `MOCK_FACEBOOK`, `META_FACEBOOK`), status preset tabs (`All`, `Pending`, `Processing`, `Sent`, `Failed`, `Cancelled`), filters, and `Process` / `Retry` actions.
- `/deliveries/create` (`CreateDeliveryPage`): Queue authorized `EMAIL` or `FACEBOOK` deliveries against `ACTIVE` campaigns with `?campaignId=` support, template loading, scheduling, recipient selection, and preview-and-confirm modal.
- `/deliveries/[id]` (`DeliveryDetailsPage`): Job status, provider, attempts, safe error messages, uncertain-outcome retry guard alert, timestamps, and message preview.

## API Contracts
- `POST /api/v1/deliveries`: Queue delivery job and commit `DELIVERY_QUEUED` to M5 outbox in one transaction.
- `GET /api/v1/deliveries`: Role-scoped paginated history with `statusCounts` and `providerStatus`.
- `GET /api/v1/deliveries/:id`: Single job details and `providerStatus`.
- `POST /api/v1/deliveries/:id/process`: Re-check eligibility/consent/archive/schedule, dispatch, and commit `DELIVERY_SENT` or `DELIVERY_FAILED` to outbox.
- `POST /api/v1/deliveries/:id/retry`: Return eligible `FAILED` job to `PENDING`.

## Roles & Privacy
- **Advisor:** Own jobs (sees `recipientEmail`), queues from own `ACTIVE` campaigns via `/campaigns/:id/audience`, processes/retries own jobs.
- **Marketing Specialist:** Assigned campaigns with `ACCEPTED` relationship (`recipientEmail` stripped), queues via `/campaigns/:id/recipients`, processes/retries assigned jobs.
- **Admin:** Read-only history and details (`recipientEmail` stripped); `POST` mutations hidden and rejected (`403`).

## Local Setup & Test Data
- Run `docker compose up -d --build` to start MongoDB (`rs0`), backend, frontend, and Nginx (`http://localhost:8080`).
- Run `npm run validate:models` and `npm run test:delivery` in `backend` against `mongodb://mongodb:27017/finmarket_delivery_test?replicaSet=rs0`.
- Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` in `frontend`.
- Tests use synthetic fixtures; `postman/FinMarket-Enterprise_PhaseIII_M4_Delivery.postman_collection.json` uses placeholder variables only.

## Known Limitations & Deployment Config
- Mock providers (`MOCK_EMAIL`, `MOCK_FACEBOOK`) are the default; uncertain SMTP/Meta outcomes block retry (`409 UNCERTAIN_PROVIDER_OUTCOME`).
- Env vars: `DELIVERY_EMAIL_PROVIDER` (`mock`/`gmail`), `DELIVERY_FACEBOOK_PROVIDER` (`mock`/`meta`), `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `META_PAGE_ID`, `META_ACCESS_TOKEN`, `DELIVERY_WORKER_ENABLED`, `DELIVERY_WORKER_INTERVAL_MS`.