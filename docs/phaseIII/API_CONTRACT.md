# Shared API Contract

## 1. Base URL

Public gateway:

http://localhost:8080/api/v1

Frontend requests:

/api/v1

The centralized API client automatically supplies the
versioned base path.

Feature API wrappers must provide relative endpoints,
such as /leads or /campaigns.

## 2. Successful Responses

```json
{
    "success": true,
    "data": {}
}
```

List endpoints may contain:

```json
{
    "success": true,
    "count": 2,
    "data": []
}
```

Paginated endpoints may contain:

```json
{
    "success": true,
    "data": [],
    "pagination": {
        "page": 1,
        "limit": 10,
        "total": 25
    }
}
```

The actual endpoint response contract must be preserved.

Not every list endpoint supports pagination.

## 3. Error Responses

```json
{
    "success": false,
    "error": {
        "code": "VALIDATION_ERROR",
        "message": "Validation failed.",
        "details": []
    }
}
```

| HTTP Status | Expected behavior |
|---|---|
| 400 | Display validation feedback |
| 401 | Clear invalid authentication and redirect |
| 403 | Display access denied; retain authentication |
| 404 | Display unavailable or not found |
| 409 | Display conflict or invalid state |
| 429 | Display rate limit feedback |
| 500 | Display safe server error |
| 503 | Display unavailable service feedback |

An incorrect current password must not automatically
clear an otherwise valid authenticated session.

## 4. Identifiers

| Identifier | Meaning |
|---|---|
| userId | User document identifier |
| ownerId | User identifier where required by the module |
| advisorId | AdvisorProfile document identifier |
| specialistUserId | Marketing Specialist User identifier |
| leadId | Lead document identifier |
| campaignId | Campaign document identifier |
| templateId | Template document identifier |
| deliveryJobId | DeliveryJob document identifier |

User and AdvisorProfile IDs must never be substituted
for one another.

Identity endpoints may serialize identifiers as id.
Other modules may serialize identifiers as _id.

## 5. Authentication

POST /auth/login

Request:

```json
{
    "email": "advisor@example.com",
    "password": "development-password"
}
```

Response data contains:

- token
- tokenType
- expiresIn
- user

Protected requests require:

Authorization: Bearer token

GET /auth/me returns:

- user
- advisorId

The current-user endpoint is the authoritative source
of authenticated identity.

## 6. Roles

ADMIN
ADVISOR
MARKETING_SPECIALIST

Roles are defined in the existing backend identity module.

The frontend role configuration must remain synchronized
with backend permissions.

## 7. Resource Authorization

Financial Advisors may access their own records.

Marketing Specialists require an accepted relationship
and explicit campaign assignment when accessing restricted
campaign resources.

Administrators receive only authorized administrative
and read-only access.

Frontend visibility restrictions are not sufficient.

Every protected operation must be authorized by the backend.

## 8. Feature API Wrappers

```typescript
import { apiClient } from "@/api/apiClient";

import type {
    Lead
} from "../types/lead";

export const leadApi = {
    list(signal?: AbortSignal) {
        return apiClient.get<Lead[]>("/leads", {
            signal
        });
    }
};
```

API wrappers must match the existing endpoint contracts.

The example Lead type belongs to M2 and must be defined
within the Lead feature.

## 9. Error Handling

```typescript
import {
    getErrorMessage,
    isRequestCancelled
} from "@/api/errorUtils";
```

AbortController should be used for requests that may
become obsolete during navigation or filter changes.

No feature may expose raw internal server errors.

## 10. Cross-Module Events

Business event publishers must follow OUTBOX_CONTRACT.md.

No module may introduce a separate event retry engine.

## Member 1 Identity Extensions

GET /advisors/me

Returns the authenticated advisor's own profile,
including private profile information.

Requires an active Financial Advisor account and
MANAGE_OWN_PROFILE permission.

This route is distinct from the public advisor detail
endpoint.

GET /advisor-assignments/history

Returns relationship history scoped to the authenticated
Financial Advisor or Marketing Specialist.

The response includes pending, accepted, declined and
revoked relationships.

Existing invitation and assignment endpoints retain
their original response behavior.

These endpoints do not grant campaign access.
Campaign access requires the accepted relationship and
explicit authorized campaign assignment.

## Identity Security and Data Integrity

### Authentication

JWT authentication requires a valid HS256 signature,
issuer, audience, subject, expiration, role and
non-negative integer token version.

The authenticated user must exist and remain active.
The token role and version must match the stored user.

Password changes and account deactivation invalidate
previously issued authentication tokens.

### Account Updates

Email changes require verification of the current password.

Account and password updates use conditional atomic
database operations to prevent stale credential updates.

Concurrent duplicate email requests return HTTP 409
with the DUPLICATE_EMAIL error code.

### Advisor Profiles

GET /advisors/me returns the authenticated advisor's
own profile regardless of public visibility.

Profile updates require ownership at both the service
and repository levels.

Public endpoints expose only public profiles belonging
to active Advisor accounts.

### Collaboration

Invitation requests must contain exactly one of:

- specialistUserId
- specialistEmail

Concurrent duplicate invitation requests return HTTP 409
with the DUPLICATE_ASSIGNMENT error code.

Invitations cannot be accepted from unavailable or
inactive advisors.

Relationship transitions remain conditional and atomic.

An accepted relationship does not independently grant
campaign access. Explicit campaign assignment and
resource authorization are also required.

### Error Codes

| Status | Code | Purpose |
|---|---|---|
| 401 | INVALID_TOKEN | Invalid or obsolete JWT |
| 401 | INVALID_CREDENTIALS | Incorrect password |
| 401 | UNAUTHORIZED | Authentication or account unavailable |
| 403 | FORBIDDEN | Unauthorized operation |
| 409 | DUPLICATE_EMAIL | Email already registered |
| 409 | DUPLICATE_ASSIGNMENT | Active relationship already exists |
| 409 | ACCOUNT_UPDATE_CONFLICT | Concurrent account update |
| 409 | PASSWORD_UPDATE_CONFLICT | Concurrent credential update |
| 409 | ADVISOR_UNAVAILABLE | Inviting advisor is unavailable |
| 409 | INVALID_ASSIGNMENT_STATE | Invalid relationship transition |