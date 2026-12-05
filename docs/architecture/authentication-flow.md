# Authentication Flow

## Current Implementation

The application uses JWT-based authentication.

```mermaid
sequenceDiagram
    User->>Frontend: Register / Login
    Frontend->>Backend: POST /api/user/register or /api/user/login
    Backend->>Database: Check user email
    Database-->>Backend: User data
    Backend->>Backend: bcrypt password comparison
    Backend-->>Frontend: JWT token
    Frontend->>Frontend: Store token in local storage
    Frontend->>Backend: Protected request with token header
    Backend->>Backend: JWT verification via middleware
    Backend-->>Frontend: Requested data or error response
```

## Admin Authentication

Customer, staff, and admin tokens include role claims. Staff and admin accounts can sign in through the admin login endpoint; an admin-only endpoint provisions staff accounts. Existing configured admin tokens using the legacy format remain temporarily accepted.

## Current Observations

- User auth is implemented with JWT and bcrypt
- Role middleware distinguishes customer-only, staff/admin, and admin-only operations
- Tokens expire after seven days
- Login and registration requests are rate limited
- Token is stored in local storage in the client applications
- Protected routes are enforced by middleware

## Important Limitation

This authentication flow should not be treated as production-grade authorization. Tokens remain in local storage, staff management lacks a dashboard, and route-level integration tests are still needed.
