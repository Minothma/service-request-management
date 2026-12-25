# Test Plan

## 1. Introduction

This test plan defines the verification strategy for the ServiceDesk
Customer and Service Request Management System.

The objective is to verify functional correctness, authorization,
data integrity, SLA accuracy, idempotency, and safe handling of
invalid operations.

## 2. Testing Objectives

- Verify customer registration and service location management.
- Verify the complete request lifecycle.
- Confirm role-based and object-level authorization.
- Verify SLA durations and overdue boundary calculations.
- Prevent duplicate request persistence.
- Verify transactional consistency and chronological event history.
- Confirm that rejected operations do not leave partial changes.

## 3. Scope

### In Scope

- Authentication and authorization
- Customer and contact management
- Multiple service locations
- Duplicate contact detection
- Service request creation and correction
- Triage, assignment, reassignment, resolution and closure
- Technician ownership restrictions
- Service queue filtering and pagination
- SLA calculation and overdue classification
- Idempotent and concurrent request creation
- Database state verification
- Frontend and backend build and lint verification

### Out of Scope

- Large-scale load and performance testing
- Production penetration testing
- Browser compatibility testing across all platforms
- External notification integrations
- Disaster recovery and infrastructure failover testing

## 4. Testing Environment

| Component | Configuration |
|---|---|
| Operating system | Windows |
| Runtime | Node.js 22.16.0 |
| Package manager | npm 10.9.2 |
| Backend | NestJS 11 |
| Frontend | Next.js 16.5.3 |
| Database | PostgreSQL 16 |
| ORM | Prisma 7.10.1 |
| Unit testing | Jest |
| API integration testing | Supertest |
| Database container | Docker Compose |
| Backend port | 4000 |
| Frontend port | 3001 |
| PostgreSQL host port | 5433 |

## 5. Database Isolation

Two PostgreSQL databases are used:

| Database | Purpose |
|---|---|
| servicedesk | Normal development and demonstration |
| servicedesk_test | Automated end-to-end testing |

The end-to-end test configuration requires an explicit test database
URL and validates the target database before test operations.

Automated tests must not modify the normal demonstration database.

The test database is initialized with migrations and fictional
seed data before the first test execution.

## 6. Testing Strategy

### 6.1 Unit Testing

Unit tests verify individual functions independently.

The SLA utility tests cover:

- Four-hour urgent deadlines
- Twenty-four-hour normal deadlines
- Seventy-two-hour low-priority deadlines
- Preservation of the original creation timestamp
- Before-deadline conditions
- Exact-deadline conditions
- After-deadline conditions
- Resolved and closed request exclusion

The application controller also has a basic unit test.

### 6.2 End-to-End Testing

End-to-end tests initialize the NestJS application and execute
HTTP requests through Supertest against the dedicated test database.

The tests verify the mandatory acceptance criteria, including
successful operations and rejected operations.

Database queries are used to verify persisted results and detect
unintended partial changes.

### 6.3 Manual API Testing

Manual API testing verifies authentication, role restrictions,
customer operations, request mutations, and failure responses.

This testing supplements the automated acceptance suite.

### 6.4 Manual User Interface Testing

The frontend is tested using fictional demonstration accounts.

Manual scenarios include:

- Customer registration and duplicate warnings
- Customer correction and service location creation
- Request creation and confirmation
- Request correction and triage
- Technician assignment and reassignment
- Technician-specific request visibility
- Progress recording and resolution
- Coordinator closure
- Chronological request history
- Queue search, filters and pagination

### 6.5 Database Verification

Persisted records are inspected using PostgreSQL queries.

The checks compare relevant request fields, versions, technician
assignments, timestamps, and event counts.

### 6.6 Code Quality Verification

The following checks are performed:

- Backend production build
- Frontend production build
- TypeScript compilation
- ESLint
- Prisma schema validation
- Dependency security audit

## 7. Demonstration Fixtures

The initial seed contains:

| Entity | Quantity |
|---|---:|
| Users | 4 |
| Customers | 3 |
| Contacts | 7 |
| Service locations | 4 |
| Requests | 4 |
| Request events | 11 |

One customer has two service locations.

Seeded requests cover all three priorities and include an already
closed request.

The fixed demonstration clock is:

```text
2026-01-15T12:00:00.000Z
```

Automated tests also control the clock to verify exact SLA boundaries.

## 8. Mandatory Acceptance Test Plan

| Acceptance criterion | Automated test ID | Test objective |
|---|---|---|
| AC-01 | AC01-01 | Create separate requests for two locations belonging to the same customer |
| AC-01 | AC01-02 | Reject a cross-customer location without partial changes |
| AC-02 | AC02-01 | Enforce lifecycle roles, mandatory notes, ownership and history |
| AC-03 | AC03-01 | Verify deadlines for URGENT, NORMAL and LOW priorities |
| AC-03 | AC03-02 | Verify before, exact and after-deadline conditions |
| AC-03 | AC03-03 | Exclude closed requests from overdue results |
| AC-04 | AC04-01 | Replay identical submissions and reject changed payloads |
| AC-04 | AC04-02 | Prevent duplicate persistence during concurrent submissions |

AC03-01 is parameterized for three priorities.

The end-to-end test suite also includes SMOKE-01 to verify API
availability.

The resulting end-to-end suite contains 11 executed test cases.

## 9. Original Test Case Plan

The following identifiers are retained from requirements.md.

| Test ID | Scenario | Expected result | Verification method |
|---|---|---|---|
| TC-01 | Two requests for separate locations of one customer | Both requests persisted | E2E |
| TC-02 | Cross-customer location | Rejected without partial changes | E2E |
| TC-03 | Resolve without resolution notes | Rejected | E2E |
| TC-04 | Attempt closure without completing valid resolution | Rejected | E2E |
| TC-05 | Unauthorized closure | Rejected | E2E |
| TC-06 | Coordinator closes a resolved request | Successfully closed | E2E and UI |
| TC-07 | Before SLA deadline | Not overdue | Unit and E2E |
| TC-08 | Exactly at SLA deadline | Not overdue | Unit and E2E |
| TC-09 | After SLA deadline | Overdue | Unit and E2E |
| TC-10 | Resolved request after deadline | Excluded from overdue work | Unit and E2E |
| TC-11 | Closed request after deadline | Excluded from overdue work | Unit and E2E |
| TC-12 | Repeat identical client request ID | Same request returned | E2E |
| TC-13 | Concurrent identical submissions | One request persisted | E2E |
| TC-14 | Equivalent contact formats | Normalized duplicate warning | Manual |
| TC-15 | Access work assigned to another technician | Access restricted | E2E and UI |
| TC-16 | Invalid lifecycle transition | Rejected | E2E |
| TC-17 | Inject failure during a related database mutation | No partial changes | Dedicated transaction failure test planned |
| TC-18 | Apply queue filters | Matching status counts | Manual |
| TC-19 | Assignment, reassignment and status updates | Ordered events | E2E, UI and SQL |
| TC-20 | Attempt customer deletion with active history | Deletion unavailable or rejected | Manual and code review |
| TC-21 | Concurrent conflicting lifecycle updates | Invalid or stale update rejected | Dedicated concurrency test planned |

The implementations and actual execution status are documented
separately in test-evidence.md.

A planned test is not considered passed merely because its
corresponding functionality has been implemented.

## 10. Mutation Testing Method

For important mutation operations:

1. Retrieve the current persistent state.
2. Submit the API operation.
3. Verify the returned status and response.
4. Retrieve the persistent state again.
5. Compare relevant fields, version, and event count.
6. Confirm that rejected operations did not create partial changes.

This refers to business-operation mutation verification and not
automated mutation coverage tooling.

## 11. Concurrency Testing Method

The idempotency concurrency test submits two independent HTTP
requests using the same client request ID and creation payload.

The expected result is:

- Only one request is persisted.
- The duplicate submission returns the existing request.
- Only one initial creation event is persisted.

A dedicated simultaneous conflicting lifecycle-update test is
identified separately and has not been claimed as completed.

## 12. Test Execution Commands

Run from the backend directory.

Unit tests:

```powershell
npm test -- --runInBand
```

End-to-end tests, after configuring the dedicated test database:

```powershell
npm run test:e2e
```

Database preparation and safe test environment configuration
are documented in the main README.

Backend quality checks:

```powershell
npx prisma validate --config prisma7.config.ts
npm run build
npx tsc --noEmit -p tsconfig.json --pretty false
npx eslint "src/**/*.ts" "test/**/*.ts" --ignore-pattern "src/generated/**"
```

Frontend quality checks:

```powershell
npm run build
npx tsc --noEmit --pretty false
npm run lint
```

Dependency audit, run separately in the frontend and backend:

```powershell
npm audit --omit=dev
npm audit
```

## 13. Test Evidence Format

Each executed acceptance test records:

- Test ID
- Preconditions
- Action or input
- Expected result
- Actual result
- Pass/fail status
- Verification method

Manual-only and unexecuted scenarios are explicitly identified.

## 14. Completion Criteria

The mandatory acceptance testing stage is considered successful when:

- All mandatory acceptance criteria pass.
- The implemented automated test suites pass.
- Key rejected mutations preserve database consistency.
- The frontend and backend build successfully.
- TypeScript and lint verification complete successfully.
- Remaining limitations and unexecuted tests are documented.

## 15. Related Documentation

- [Requirements](requirements.md)
- [Test Evidence](test-evidence.md)
- [Requirement-to-Test Mapping](requirement-test-mapping.md)
- [Permission Matrix](permission-matrix.md)
- [Lifecycle Rules](lifecycle-rules.md)