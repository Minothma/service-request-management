# Permission Matrix

## 1. Purpose

This document describes the role-based access control implemented in
ServiceDesk. Permissions determine which users can access information,
perform business operations, and change service request states.

Authorization is enforced by the NestJS backend. Frontend permission
controls provide role-specific navigation and actions but are not used
as the primary security boundary.

## 2. User Roles

| Role | Role identifier | Responsibility |
|---|---|---|
| Intake Staff | INTAKE_STAFF | Customer registration, request intake, correction and triage |
| Coordinator | COORDINATOR | Request coordination, technician assignment and closure |
| Technician | TECHNICIAN | Assigned work, progress recording and resolution |

## 3. Customer Management Permissions

| Operation | Intake Staff | Coordinator | Technician |
|---|---|---|---|
| Register customer | Allowed | Denied | Denied |
| Search customers | Allowed | Allowed | Denied |
| View customer details | Allowed | Allowed | Denied |
| Update customer details | Allowed | Denied | Denied |
| Change customer status | Allowed | Denied | Denied |
| Check duplicate contacts | Allowed | Denied | Denied |
| Add service location | Allowed | Denied | Denied |
| View customer service locations | Allowed | Allowed | Denied |
| Delete customer | Not supported | Not supported | Not supported |

Customer records are retained to preserve service history.
The inactive status is used instead of permanent deletion.

New service requests and new service locations cannot be created for an
inactive customer.

## 4. Service Request Permissions

| Operation | Intake Staff | Coordinator | Technician |
|---|---|---|---|
| Create request | Allowed | Denied | Denied |
| View service queue | Allowed | Allowed | Assigned requests only |
| Search and filter requests | Allowed | Allowed | Assigned requests only |
| View request details | Allowed | Allowed | Assigned requests only |
| View request event history | Allowed | Allowed | Assigned requests only |
| Correct request details | NEW or TRIAGED | Denied | Denied |
| Mark request as triaged | Allowed | Denied | Denied |
| View eligible technicians | Denied | Allowed | Denied |
| Assign technician | Denied | Allowed | Denied |
| Reassign technician | Denied | Allowed | Denied |
| Record progress | Denied | Denied | Current assigned technician only |
| Resolve request | Denied | Denied | Current assigned technician only |
| Close request | Denied | Allowed | Denied |
| Delete request | Not supported | Not supported | Not supported |

Permissions remain subject to lifecycle state, input validation,
ownership, and optimistic concurrency checks.

## 5. API-Level Permission Matrix

| Method | Endpoint | Intake Staff | Coordinator | Technician |
|---|---|---|---|---|
| POST | /customers | Yes | No | No |
| POST | /customers/check-duplicates | Yes | No | No |
| GET | /customers | Yes | Yes | No |
| GET | /customers/:id | Yes | Yes | No |
| PATCH | /customers/:id | Yes | No | No |
| POST | /customers/:id/locations | Yes | No | No |
| GET | /customers/:id/locations | Yes | Yes | No |
| GET | /users/technicians | No | Yes | No |
| POST | /requests | Yes | No | No |
| GET | /requests | Yes | Yes | Assigned only |
| GET | /requests/:id | Yes | Yes | Assigned only |
| PATCH | /requests/:id | Yes | No | No |
| PATCH | /requests/:id/status | Conditional | Conditional | Conditional |
| POST | /requests/:id/progress | No | No | Assigned only |

The status endpoint is accessible to all three roles, but each role is
restricted to its permitted business transitions.

## 6. Lifecycle Authorization Rules

| Current status | Operation | Next status | Authorized actor |
|---|---|---|---|
| NEW | Triage | TRIAGED | Intake Staff |
| TRIAGED | Assign | ASSIGNED | Coordinator |
| ASSIGNED | Reassign | ASSIGNED | Coordinator |
| ASSIGNED | Record progress | ASSIGNED | Current assigned technician |
| ASSIGNED | Resolve | RESOLVED | Current assigned technician |
| RESOLVED | Close | CLOSED | Coordinator |

Transitions outside these rules are rejected.

## 7. Authentication and Authorization Enforcement

### Authentication

Users authenticate through the login endpoint and receive a JWT access
token with a 15-minute validity period.

Protected backend endpoints require a valid access token.

The authenticated user identity, role, and active account status are
checked by the backend.

### Role-Based Authorization

NestJS role decorators and guards restrict controller access.

Role checks are supplemented by business-level authorization in the
service request lifecycle and queue services.

### Object-Level Authorization

Technicians can access only the requests currently assigned to them.

When a request is reassigned, the previous technician loses access
unless the request is subsequently assigned back to that technician.

Assignment history is retained for auditing but does not grant access
to a previously assigned technician.

### Frontend Authorization

The frontend displays navigation and actions appropriate to the user's
role.

Technicians receive a My Work workspace, while Intake Staff and
Coordinators can access customer and request management workspaces.

Frontend restrictions complement backend security and cannot replace
server-side authorization.

## 8. Rejected Operations and Security Responses

| Scenario | Expected HTTP status |
|---|---|
| Missing or invalid authentication | 401 Unauthorized |
| Authenticated user lacks the required role | 403 Forbidden |
| Technician attempts an unauthorized request operation | 403 Forbidden |
| Invalid or missing required input | 400 Bad Request |
| Resource does not exist | 404 Not Found |
| Invalid lifecycle state or stale version | 409 Conflict |

Resource visibility and validation order may affect which error is
returned when multiple restrictions apply to the same operation.

## 9. Verification

Authorization has been verified through manual frontend demonstrations,
direct API testing, and automated end-to-end tests.

Verified scenarios include:

- Unauthorized lifecycle transitions are rejected.
- A coordinator can assign and reassign service requests.
- A technician cannot modify work assigned to another technician.
- The previous technician loses access after reassignment.
- Missing resolution notes prevent resolution.
- Only a coordinator can close a resolved request.
- Rejected mutations do not produce partial request or event changes.

See [Test Evidence](test-evidence.md) for recorded results.