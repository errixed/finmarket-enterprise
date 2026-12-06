# Identity and Administration

FinMarket Enterprise — Phase III

Member 1 — Identity, Administration and Shared Infrastructure

## Overview

The Identity feature provides account registration, authentication, personal account management, professional advisor profiles, advisor-specialist collaboration and platform administration.

The feature uses the shared Next.js App Router architecture, TypeScript, centralized API client, authentication context, protected routes and reusable UI components.

All application data is retrieved from the Express backend and persisted in MongoDB.

## Supported Roles

### Administrator

- Manage personal account information and password.
- View platform users and account details.
- Activate and deactivate authorized accounts.
- Review fixed roles and effective permissions.
- Review advisor-specialist relationships.
- Revoke authorized relationships.

### Financial Advisor

- Manage personal account information and password.
- Manage professional advisor profile.
- Control public profile visibility.
- Invite Marketing Specialists.
- Review collaboration history.
- Revoke accepted relationships.

### Marketing Specialist

- Manage personal account information and password.
- Review collaboration invitations.
- Accept or decline pending invitations.
- Review relationship history.
- Access explicitly assigned campaigns when an accepted relationship exists.

Administrator registration is not publicly available.

## Frontend Routes

| Route | Access |
|---|---|
| / | Public |
| /login | Public |
| /register | Public |
| /advisors | Public |
| /advisors/[id] | Public active profiles |
| /account | Authenticated |
| /account/security | Authenticated |
| /account/advisor-profile | Advisor |
| /collaboration | Advisor |
| /collaboration/invitations | Marketing Specialist |
| /admin/users | Administrator |
| /admin/users/[id] | Administrator |
| /admin/roles | Administrator |
| /admin/assignments | Administrator |
| /unauthorized | Public |

## REST API

All endpoints are relative to /api/v1.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/register | Register a supported account |
| POST | /auth/login | Authenticate |
| GET | /auth/me | Retrieve current identity |
| PATCH | /auth/me | Update account |
| PATCH | /auth/me/password | Change password |
| GET | /advisors | List public advisors |
| GET | /advisors/me | Retrieve own advisor profile |
| GET | /advisors/:id | Retrieve public advisor |
| PATCH | /advisors/:id | Update owned profile |
| GET | /advisor-invitations | List pending invitations |
| POST | /advisor-invitations | Create invitation |
| POST | /advisor-invitations/:id/accept | Accept invitation |
| POST | /advisor-invitations/:id/decline | Decline invitation |
| GET | /advisor-assignments | List accepted relationships |
| GET | /advisor-assignments/history | List participant relationship history |
| DELETE | /advisor-assignments/:id | Revoke owned relationship |
| GET | /admin/users | List users |
| GET | /admin/users/:id | Retrieve user |
| PATCH | /admin/users/:id/status | Change account status |
| GET | /admin/roles | Retrieve fixed roles |
| GET | /admin/users/:id/permissions | Retrieve effective permissions |
| GET | /admin/assignments | Review relationships |
| DELETE | /admin/assignments/:id | Revoke authorized relationship |

Successful responses use the shared success and data envelope. Errors use the shared error code and message structure.

## Authentication and Authorization

Authentication uses signed JWT access tokens.

Access tokens are stored in browser memory and are not persisted in localStorage.

Token signature, issuer, audience, subject, expiration, role and token version are validated by the backend.

The backend verifies account availability and resource authorization.

Password changes and account deactivation invalidate previously issued authentication tokens through token version changes.

Logging out clears browser authentication state. Server-side revocation of an individual token during ordinary logout is not implemented.

Frontend route guards and role-specific navigation improve usability but do not replace backend authorization.

## Data Relationships

User IDs identify authenticated accounts.

AdvisorProfile IDs identify financial advisor profiles.

AdvisorSpecialistAssignment records connect AdvisorProfile IDs to Marketing Specialist User IDs.

Supported relationship statuses are PENDING, ACCEPTED, DECLINED and REVOKED.

Accepted relationships do not automatically authorize campaign access. Explicit campaign assignment is also required.

## Development Setup

Configure the root environment file using the shared project README.

Start the application:

```bash
docker compose up -d --build --wait
```

Create development fixtures using the documented development seed procedure.

Application URL:

http://localhost:8080

The independent Next.js development server can also be started from the frontend directory:

```bash
npm ci
npm run dev
```

## Development Accounts

| Email | Role |
|---|---|
| admin@example.com | Administrator |
| advisor@example.com | Financial Advisor |
| advisor2@example.com | Financial Advisor |
| specialist@example.com | Marketing Specialist |
| specialist2@example.com | Marketing Specialist |
| inactive@example.com | Inactive Marketing Specialist |

Passwords are determined by the development provisioning and seed configuration.

Development accounts must not be reused in production.

## Automated Testing

Frontend:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Backend identity tests:

```bash
docker compose exec \
  -e 'MONGO_URI=mongodb://mongodb:27017/finmarket_test?replicaSet=rs0' \
  backend npm run test:identity
```

Tests cover registration, account maintenance, authentication, JWT validation, private profile access, relationship ownership, state transitions, administrative restrictions, concurrent updates and user interface behavior.

Database tests use isolated test databases.

## Known Limitations

- Authentication tokens are not persisted across browser refreshes.
- No refresh-token endpoint is available.
- Public Administrator registration is unsupported.
- Custom roles and permission editing are unsupported.
- Administrative user creation and deletion are unsupported.
- Password recovery is unsupported.
- Collaboration invitations are application records and do not imply real email delivery.
- Directory and administrative table filtering are client-side where server-side filtering is unavailable.
- Postman request updates are deferred.
- Final worker integration and cross-module acceptance testing remain pending.
- Production hosting configuration remains pending the approved deployment instructions.

## Production Configuration

Production configuration must use environment-based secrets, HTTPS, private persistent MongoDB, restricted CORS, controlled Administrator provisioning, worker configuration and verified health checks.

Development credentials and test data must not be deployed to production.

Final hosting-specific instructions will be documented after the deployment environment has been approved.