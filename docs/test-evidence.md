## Authentication and Authorization Verification

**Test Date:** 24 December 2026  
**Environment:** Local NestJS backend, PostgreSQL and PowerShell  
**Test Type:** Manual API verification

| Test ID | Preconditions / Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| AUTH-T01 | Login with valid intake credentials | 200 OK | User details and access token returned | PASS |
| AUTH-T02 | Access /auth/me with valid JWT | Authenticated profile | Correct intake profile returned | PASS |
| AUTH-T03 | Access /auth/me without JWT | 401 Unauthorized | Unauthorized | PASS |
| AUTH-T04 | Login with incorrect password | 401 Unauthorized | Unauthorized | PASS |
| RBAC-T01 | Coordinator requests eligible technicians | 200 OK | Two active technicians returned | PASS |
| RBAC-T02 | Intake staff requests eligible technicians | 403 Forbidden | Forbidden | PASS |
| RBAC-T03 | Technician requests eligible technicians | 403 Forbidden | Forbidden | PASS |
| RBAC-T04 | Unauthenticated user requests eligible technicians | 401 Unauthorized | Unauthorized | PASS |

These manual checks confirm initial authentication and role-based restrictions. Request-specific ownership, token expiration, inactive-account rejection, automated security tests, and login rate limiting require further implementation or verification.