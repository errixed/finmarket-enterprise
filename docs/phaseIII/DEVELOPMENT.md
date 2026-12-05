# Phase III Shared Development Guide

## 1. Technology Standards

Frontend:

- Next.js App Router
- React
- TypeScript in strict mode
- CSS Modules
- Shared CSS design tokens
- Lucide React
- Recharts
- npm

Backend:

- Node.js
- Express
- JavaScript ES modules
- Mongoose
- MongoDB replica set

Existing backend services, controllers, repositories,
validation rules and authorization middleware must be
reused.

## 2. Frontend Structure

```text
frontend/src/
├── app/
│   ├── (public)/
│   ├── (auth)/
│   └── (workspace)/
├── api/
├── auth/
├── components/
│   ├── ui/
│   └── examples/
├── config/
├── features/
│   ├── identity/
│   ├── leads/
│   ├── campaigns/
│   ├── delivery/
│   └── automation/
├── layouts/
├── styles/
├── types/
├── utils/
└── tests/
```

Each feature must contain its own pages, components,
API wrappers, types and scoped styles.

Next.js route files must remain thin and import the
appropriate feature page.

## 3. Feature Ownership

| Member | Frontend ownership |
|---|---|
| M1 | Shared infrastructure and features/identity |
| M2 | features/leads |
| M3 | features/campaigns |
| M4 | features/delivery |
| M5 | features/automation, dashboard and analytics |

Each member owns the corresponding backend business
module and assigned tests.

Shared files must not be changed without M1 review.

## 4. Authentication

Authentication is managed through AuthProvider.

```tsx
import { useAuth } from "@/auth/AuthContext";

const {
    user,
    role,
    advisorId,
    isAuthenticated,
    hasRole,
    hasPermission
} = useAuth();
```

JWTs are stored in memory.

Authentication is cleared during logout, token expiration
or an unauthorized authentication response.

Browser refresh requires reauthentication.

Feature modules must not implement separate login systems,
token storage or authentication contexts.

## 5. Authorization

Workspace routes are protected through ProtectedRoute.

RoleGuard is available for role-specific interface elements.

```tsx
import RoleGuard from "@/auth/RoleGuard";
import { ROLES } from "@/types/auth";
import { Button } from "@/components/ui";

<RoleGuard roles={[ROLES.ADVISOR]}>
    <Button>Create record</Button>
</RoleGuard>
```

Frontend restrictions do not replace backend authorization.

Resource ownership, accepted relationships, explicit
campaign assignment and valid state transitions must be
verified by Express.

Administrators must not receive unrestricted access to
private advisor records.

## 6. API Calls

All feature requests must use the centralized API client.

```typescript
import { apiClient } from "@/api/apiClient";

const response = await apiClient.get("/leads", {
    query: {
        page: 1,
        limit: 10
    }
});
```

Feature-specific API wrappers must be created within
the assigned feature directory.

Do not use separate Axios instances, hardcoded backend
container addresses or independent token handling.

See API_CONTRACT.md.

## 7. Shared UI Components

Reusable components are exported from:

```typescript
import {
    PageHeader,
    Card,
    Button,
    Input,
    Select,
    Textarea,
    DataTable,
    Pagination,
    StatusBadge,
    Modal,
    ConfirmDialog,
    LoadingState,
    EmptyState,
    ErrorState,
    Alert,
    useToast
} from "@/components/ui";
```

Development reference pages:

- /dev-ui
- /dev-ui/create
- /dev-ui/edit

Real API-connected examples:

- /advisors
- /advisors/[id]

The reference pages demonstrate directory layouts,
filters, sorting, forms, details, confirmation dialogs
and feedback.

All members must follow these patterns.

## 8. Directory Page Pattern

A directory page must include:

- PageHeader with title and description
- Primary action when authorized
- Search and relevant filters
- DataTable
- StatusBadge for lifecycle statuses
- Pagination when applicable
- Loading, empty and error states

Sorting and pagination must match the backend contract.

## 9. Create and Edit Page Pattern

Forms must include:

- PageHeader and back navigation
- Grouped fields using Card
- Shared form components
- Inline validation messages
- Cancel and Save actions
- Pending submission feedback
- Duplicate submission prevention
- Success and error feedback

Existing values must be loaded before edit forms are
presented.

Backend validation remains authoritative.

## 10. Details Page Pattern

Details pages must include:

- Page heading and back navigation
- Record summary
- Related information
- Authorized actions
- Appropriate loading and error feedback

Destructive or irreversible actions require confirmation.

## 11. Design Tokens

Shared design tokens are defined in:

frontend/src/styles/tokens.css

| Element | Standard |
|---|---|
| Sidebar and headings | #14283F |
| Primary action | #2563EB |
| Workspace | #F5F7FA |
| Content surface | #FFFFFF |
| Success | #15803D |
| Warning | #B45309 |
| Error | #DC2626 |
| Secondary text | #64748B |
| Border | #E2E8F0 |

Shared spacing, typography, border radius and shadows
must be reused.

Feature-specific styles must use CSS Modules.

## 12. Routing

Use shared ROUTES and routePaths.

```typescript
import {
    ROUTES,
    routePaths
} from "@/config/routes";

const detailsPath = routePaths.leadDetails(leadId);
```

New routes and shared navigation changes require M1 review.

Dynamic resource identifiers must be validated.

Members must not hardcode development fixture IDs.

## 13. Cross-Module Integration

A feature must navigate to another feature rather than
duplicate its functionality.

Campaigns may link to the delivery creation form:

```typescript
routePaths.createDelivery(campaignId)
```

The Delivery module owns the form, API calls and security
validation.

Business events must use the agreed transactional outbox
contract.

## 14. Testing

Frontend tests use Vitest, React Testing Library and
Testing Library user-event.

Backend tests use Node.js built-in test runner.

Tests must cover:

- Successful operations
- Validation errors
- Authentication and authorization
- Resource ownership
- Invalid state transitions
- Loading and empty states
- Duplicate submission prevention where applicable

Database integration tests must use isolated databases.

Run the shared foundation validation before opening
a pull request.

## 15. Backend Integration Test Commands

From the project root:

```bash
docker compose exec \
  -e NODE_ENV=test \
  -e 'MONGO_URI=mongodb://mongodb:27017/finmarket_test?replicaSet=rs0' \
  -e 'DELIVERY_TEST_MONGO_URI=mongodb://mongodb:27017/finmarket_delivery_test?replicaSet=rs0' \
  -e 'CAMPAIGN_TEST_MONGO_URI=mongodb://mongodb:27017/finmarket_campaign_test?replicaSet=rs0' \
  -e DELIVERY_EMAIL_PROVIDER=mock \
  -e DELIVERY_FACEBOOK_PROVIDER=mock \
  backend npm run test:ci
```

Seed tests require a separate empty finmarket_seed_test
database.

```bash
docker compose exec \
  -e 'SEED_TEST_MONGO_URI=mongodb://mongodb:27017/finmarket_seed_test?replicaSet=rs0' \
  backend npm run test:seed
```

See FIXTURES.md for the restricted test database reset.

## 16. Security

Do not commit:

- Environment files containing credentials
- JWT secrets
- Passwords used outside development fixtures
- Gmail credentials
- Meta access tokens
- Private keys
- Production database connection strings
- Database exports containing personal information

Use mock communication providers during development.

Error messages must not expose internal stack traces,
credentials or sensitive infrastructure information.

## 17. Git Workflow

Individual feature branches must be created from the
approved dev foundation.

Members must keep their branches synchronized with dev.

Each pull request must include:

- Summary of implemented requirements
- Changed API contracts
- Screenshots
- Test results
- Postman updates
- Environment changes
- Known limitations
- Cross-module integration notes

Changes outside assigned ownership must be reviewed
separately.

Production hosting requirements will be finalized after
the December 9 class session.

## 18. Route Ownership Manifest

All workspace routes are located under
frontend/src/app/(workspace)/.

### M1 — Identity and Administration

Public and authentication routes:

- /
- /login
- /register
- /advisors
- /advisors/[id]

Workspace routes:

- /account
- /account/security
- /account/advisor-profile
- /collaboration
- /collaboration/invitations
- /admin
- /admin/users
- /admin/users/[id]
- /admin/roles
- /admin/assignments

Feature directory: src/features/identity/

### M2 — CRM

- /leads
- /leads/create
- /leads/[id]
- /leads/[id]/edit

Feature directory: src/features/leads/

### M3 — Campaigns and Templates

- /campaigns
- /campaigns/create
- /campaigns/[id]
- /campaigns/[id]/edit
- /campaigns/[id]/audience
- /campaigns/[id]/specialists
- /templates
- /templates/create
- /templates/[id]

Feature directory: src/features/campaigns/

Template API endpoints are under /api/v1/campaigns/templates,
not /api/v1/templates.

### M4 — Delivery

- /deliveries
- /deliveries/create
- /deliveries/[id]

Feature directory: src/features/delivery/

### M5 — Automation and Analytics

- /dashboard
- /automations
- /automations/create
- /automations/[id]
- /automations/[id]/edit
- /automations/events
- /automations/executions
- /analytics

Feature directory: src/features/automation/

## 19. Shared Authorization Matrix

| Operation | ADMIN | ADVISOR | MARKETING_SPECIALIST |
|---|---|---|---|
| Manage own account | Yes | Yes | Yes |
| Manage platform users | Yes | No | No |
| Review fixed roles | Yes | No | No |
| Review/revoke relationships | Authorized | Own | No |
| Invite specialists | No | Own | No |
| Accept/decline invitations | No | No | Own invitations |
| Manage advisor profile | No | Own | No |
| Access CRM | No | Own | No |
| Create campaigns | No | Own | No |
| View campaigns | No | Own | Assigned |
| Edit campaigns | No | Own | Restricted assigned fields |
| Assign campaign specialists | No | Own | No |
| Create templates | No | Own | No |
| View templates and audience | No | Own | Authorized only |
| Queue/process deliveries | No | Own | Assigned and authorized |
| Retry deliveries | No | Own | Assigned and authorized |
| View delivery history | Read-only | Own | Assigned |
| Create automation rules | No | Own | No |
| Edit automation rules | No | Own | Explicitly permitted toggle only |
| View rules/events/executions | Read-only | Own | Assigned |
| Simulate events | No | Development only | No |
| View analytics | Authorized summaries | Own | Assigned |
| View dashboard | Yes | Yes | Yes |

This matrix describes the required Phase III behavior.
The backend must enforce actual resource authorization.
Existing Phase II gaps remain assigned to their owners.

## 20. Shared Component Interfaces

All public component exports and TypeScript prop interfaces
are available in src/components/ui/index.ts.

| Component | Important properties |
|---|---|
| Button | variant, size, loading, fullWidth, icon |
| Input | label, error, hint, native input properties |
| Select | label, options, error, hint |
| Textarea | label, error, hint |
| PageHeader | title, description, actions, backHref |
| Card | title, description, actions, footer, padding |
| StatusBadge | status, label, variant |
| DataTable | data, columns, getRowId, sort, onSortChange |
| Pagination | page, pageSize, total, onPageChange |
| Modal | open, title, footer, onClose, size |
| ConfirmDialog | open, title, onConfirm, onClose |
| LoadingState | message, compact |
| EmptyState | title, description, action |
| ErrorState | title, message, onRetry |
| Alert | variant, title, children, onDismiss |
| useToast | success, error, warning, info, showToast |

The exported TypeScript interfaces are authoritative.

Shared components must be reused before introducing
feature-specific alternatives.