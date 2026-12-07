# Automation and Analytics (M5) — frontend

Screens for automation rules, activity events, executions, the event
simulator, analytics and the role-aware dashboard. All data comes from the
real backend through the shared `apiClient` (`/api/v1`, Bearer JWT).

## Screens

| Route | Page | Who |
|---|---|---|
| `/dashboard` | `DashboardPage` | All roles. Tiles, execution results, recent executions. |
| `/automations` | `AutomationsPage` | All roles. Search, filters, pagination. Create for advisors only. |
| `/automations/create` | `CreateAutomationPage` | Advisors. |
| `/automations/[id]` | `AutomationDetailsPage` | All roles with access. Enable/disable for the owner, or a specialist when the owner allows it. |
| `/automations/[id]/edit` | `EditAutomationPage` | Advisors (owner). Sends only changed fields. |
| `/automations/events` | `AutomationEventsPage` | All roles. Filters, details dialog. Event simulator for advisors. |
| `/automations/executions` | `AutomationExecutionsPage` | All roles. Status, action, source and date filters. |
| `/analytics` | `AnalyticsPage` | All roles, scoped by the backend. |

Administrators get read-only views: no create, edit, enable/disable or
simulate controls, and the backend rejects those requests anyway.

## API

| Method | Endpoint | Used by |
|---|---|---|
| GET / POST | `/automations` | list (`search`, `trigger`, `action`, `enabled`, `page`, `limit`), create |
| GET / PATCH | `/automations/:id` | details, edit, enable/disable |
| GET | `/automations/events` | events page |
| GET | `/automations/executions` | executions page, rule details, dashboard |
| POST | `/automations/simulate-event` | event simulator (advisors, not in production unless enabled) |
| GET | `/analytics/summary` | analytics page, dashboard |
| GET | `/campaigns` | campaign picker in the rule form (falls back to an id field) |

`search` on `GET /automations` is new in Phase III: case-insensitive "name
contains", matched as plain text.

## Behaviour notes

- Status is always shown as text as well as colour. Simulated, uncertain
  and skipped executions have their own labels.
- Unavailable metrics are shown as "—", never as zero (specialists get no
  lead data). Conversion rate shows "No leads yet" when there are no leads.
- Trigger/action combinations the backend rejects are disabled in the form.
  Server validation messages are shown next to the matching field.
- Submit buttons are disabled while saving; lists refresh after changes.

## Structure

```
api/         automationApi.ts, automationTypes.ts (types, labels, rules)
components/  RuleForm, ExecutionsTable, CountChart, EventSimulator,
             MetricTile, StatusBadges, automation.module.css
hooks/       useApiData.ts (load, cancel, reload)
pages/       one component per route
tests/       Vitest + React Testing Library
```

## Tests

```bash
cd frontend
npm run test -- src/features/automation
npm run lint
npm run typecheck
```
