# Delivery Feature (M4)

Frontend workspace feature for FinMarket-Enterprise Phase III communication delivery.

## Screens & Routes

- `/deliveries` (`DeliveriesPage`): Delivery overview, role-scoped status counters, server-derived provider mode banner (`MOCK` vs `REAL`), multi-field filtering, paginated history table, and confirmation-gated `Process` / `Retry` actions.
- `/deliveries/create` (`CreateDeliveryPage`): Queue new authorized Email or Facebook deliveries against `ACTIVE` campaigns, supporting optional `?campaignId=` preselection, template loading, immediate or future scheduling, and privacy-safe recipient selection.
- `/deliveries/[id]` (`DeliveryDetailsPage`): Full delivery inspection including lifecycle timestamps, provider mode, sanitized provider error details, uncertain-outcome retry guard alerts, and plain-text message content preview.

## Role & Privacy Behavior

- **Advisor:** Views owned deliveries (including recipient email), queues deliveries from active owned campaigns using `/campaigns/:id/audience`, and processes/retries eligible jobs.
- **Marketing Specialist:** Scoped to assigned campaigns with an `ACCEPTED` advisor-specialist relationship; selects email recipients via M3's minimal `/campaigns/:id/recipients` contract without accessing raw private lead emails.
- **Admin:** Strict read-only oversight across `/deliveries` and `/deliveries/[id]` with no raw lead emails and all mutation controls hidden (and enforced by backend `403`).