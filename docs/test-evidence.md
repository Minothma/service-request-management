# Test Evidence

## 1. Verification Overview

**Verification period:** December 2026

**Environment:** Local Windows development environment with NestJS,
Next.js, PostgreSQL, Prisma, Docker Compose, and PowerShell.

The system was verified through unit testing, end-to-end testing,
manual API testing, frontend demonstrations, database inspections,
and code quality checks.

## 2. Automated Test Summary

| Test category | Passed | Failed | Total |
|---|---:|---:|---:|
| Unit tests | 20 | 0 | 20 |
| End-to-end tests | 11 | 0 | 11 |
| Total | 31 | 0 | 31 |

All executed automated test cases passed.

This result does not imply that every possible edge case or
non-functional requirement has been independently tested.

The final backend dependency security changes were verified using
the automated test suites.

## 3. Unit Test Evidence

### 3.1 SLA Utility Tests

Source file:

```text
backend/src/modules/requests/utils/sla.utils.spec.ts
```

| Evidence ID | Test condition | Expected result | Actual result | Status |
|---|---|---|---|---|
| UT-SLA-01 | URGENT priority | 4-hour deadline | Correct deadline | PASS |
| UT-SLA-02 | NORMAL priority | 24-hour deadline | Correct deadline | PASS |
| UT-SLA-03 | LOW priority | 72-hour deadline | Correct deadline | PASS |
| UT-SLA-04 | Calculate deadline | Original timestamp unchanged | Timestamp preserved | PASS |
| UT-SLA-05 | NEW, 1 ms before deadline | Not overdue | False | PASS |
| UT-SLA-06 | NEW, exactly at deadline | Not overdue | False | PASS |
| UT-SLA-07 | NEW, 1 ms after deadline | Overdue | True | PASS |
| UT-SLA-08 | TRIAGED, 1 ms before deadline | Not overdue | False | PASS |
| UT-SLA-09 | TRIAGED, exactly at deadline | Not overdue | False | PASS |
| UT-SLA-10 | TRIAGED, 1 ms after deadline | Overdue | True | PASS |
| UT-SLA-11 | ASSIGNED, 1 ms before deadline | Not overdue | False | PASS |
| UT-SLA-12 | ASSIGNED, exactly at deadline | Not overdue | False | PASS |
| UT-SLA-13 | ASSIGNED, 1 ms after deadline | Overdue | True | PASS |
| UT-SLA-14 | RESOLVED, before deadline | Not overdue | False | PASS |
| UT-SLA-15 | RESOLVED, exactly at deadline | Not overdue | False | PASS |
| UT-SLA-16 | RESOLVED, after deadline | Not overdue | False | PASS |
| UT-SLA-17 | CLOSED, before deadline | Not overdue | False | PASS |
| UT-SLA-18 | CLOSED, exactly at deadline | Not overdue | False | PASS |
| UT-SLA-19 | CLOSED, after deadline | Not overdue | False | PASS |

The evidence IDs above identify the unit test results for
documentation purposes.

### 3.2 Application Controller Unit Test

| Evidence ID | Preconditions and action | Expected result | Actual result | Status |
|---|---|---|---|---|
| UT-APP-01 | Initialize application controller and call getHello | Hello World! | Expected response returned | PASS |

### 3.3 Actual Unit Test Output

```text
PASS src/app.controller.spec.ts
PASS src/modules/requests/utils/sla.utils.spec.ts

Test Suites: 2 passed, 2 total
Tests:       20 passed, 20 total
Snapshots:   0 total
Time:        5.788 s
Ran all test suites.
```

Command executed from the backend directory:

```powershell
npx jest --runInBand
```

## 4. End-to-End Acceptance Test Evidence

Source file:

```text
backend/test/app.e2e-spec.ts
```

Database:

```text
servicedesk_test
```

### 4.1 API Availability

| Field | Result |
|---|---|
| Test ID | SMOKE-01 |
| Preconditions | Test application initialized |
| Action | Request the root API endpoint |
| Expected result | API returns a successful response |
| Actual result | API availability test passed |
| Status | PASS |

### 4.2 AC-01 — Customer and Service Location Ownership

#### AC01-01

| Field | Result |
|---|---|
| Preconditions | Customer has two registered locations; Intake Staff authenticated |
| Action | Create a separate request for each location |
| Expected result | Both valid requests are persisted with their correct locations |
| Actual result | Both requests successfully created and persisted |
| Status | PASS |

#### AC01-02

| Field | Result |
|---|---|
| Preconditions | Two customers have distinct registered locations |
| Action | Submit a request using a location belonging to a different customer |
| Expected result | API rejects the association and leaves persistent state unchanged |
| Actual result | Invalid association rejected; database assertions passed |
| Status | PASS |

### 4.3 AC-02 — Resolution and Closure Authorization

#### AC02-01

| Field | Result |
|---|---|
| Preconditions | Intake Staff, Coordinator and two technician accounts are available |
| Action | Exercise request lifecycle, assignment, reassignment, mandatory notes and authorization restrictions |
| Expected result | Only permitted actors and transitions succeed; invalid operations are rejected |
| Actual result | Role, ownership, lifecycle, note validation and audit-history assertions passed |
| Status | PASS |

The integrated scenario verifies the following conditions:

| Scenario | Expected result | Actual result | Status |
|---|---|---|---|
| Attempt closure of a new request | Conflict | Rejected | PASS |
| Assign a triaged request | ASSIGNED | Assignment successful | PASS |
| Reassign to another technician | Current ownership changes | Reassignment successful | PASS |
| Previous technician attempts resolution | Forbidden | Rejected | PASS |
| Current technician omits resolution notes | Bad request | Rejected | PASS |
| Assigned technician provides resolution notes | RESOLVED | Resolution successful | PASS |
| Resolved work is evaluated after its deadline | Not overdue | Excluded | PASS |
| Technician attempts closure | Forbidden | Rejected | PASS |
| Coordinator omits required closure note | Bad request | Rejected | PASS |
| Coordinator closes valid resolved request | CLOSED | Closure successful | PASS |
| Review event history | Correct chronological history | Assertions passed | PASS |

These are individual assertions within the AC02-01 integrated test,
not additional independently counted Jest test cases.

The resolution process prevents a request without valid resolution
notes from reaching the normal RESOLVED state.

A manually corrupted RESOLVED database record without resolution
notes was not separately constructed for testing.

### 4.4 AC-03 — SLA Boundary Accuracy

#### AC03-01 — Priority SLA Durations

| Test condition | Preconditions / action | Expected result | Actual result | Status |
|---|---|---|---|---|
| URGENT | Create request with urgent priority | Due at creation + 4 hours | Correct deadline persisted | PASS |
| NORMAL | Create request with normal priority | Due at creation + 24 hours | Correct deadline persisted | PASS |
| LOW | Create request with low priority | Due at creation + 72 hours | Correct deadline persisted | PASS |

The three priority cases are separately executed by Jest.

#### AC03-02 — Exact Deadline Boundaries

Precondition: An open request with a known due timestamp.

| Clock position | Expected result | Actual result | Status |
|---|---|---|---|
| One millisecond before deadline | Not overdue | Correct classification | PASS |
| Exactly at deadline | Not overdue | Correct classification | PASS |
| One millisecond after deadline | Overdue | Correct classification | PASS |

The test uses the injected clock rather than relying on real-time
waiting.

#### AC03-03 — Closed Request Exclusion

| Field | Result |
|---|---|
| Preconditions | An already closed seeded request exists |
| Action | Evaluate overdue queue results after the request deadline |
| Expected result | Closed request does not appear as overdue open work |
| Actual result | Closed request excluded |
| Status | PASS |

### 4.5 AC-04 — Idempotent Request Creation

#### AC04-01

| Field | Result |
|---|---|
| Preconditions | Authenticated Intake Staff and valid creation payload |
| Action | Submit the payload, replay it using the same client request ID, then submit changed data using the same ID |
| Expected result | Initial creation succeeds, identical replay returns the same reference, changed payload is rejected |
| Actual result | Replay and conflict assertions passed; original request preserved |
| Status | PASS |

#### AC04-02

| Field | Result |
|---|---|
| Preconditions | Valid request payload with an unused client request ID |
| Action | Submit two independent requests concurrently using the same client request ID |
| Expected result | Only one request and one initial creation event are persisted |
| Actual result | Concurrent duplicate creation prevented; persistence assertions passed |
| Status | PASS |

### 4.6 Actual End-to-End Test Output

The final regression execution after the security dependency
updates reported:

```text
PASS test/app.e2e-spec.ts (66.898 s)
  ServiceDesk acceptance criteria (E2E)
    SMOKE-01: API is available
    AC-01: Customer location ownership
      AC01-01: creates separate requests for two customer locations
      AC01-02: rejects cross-customer locations without partial changes
    AC-02: Request lifecycle
      AC02-01: enforces lifecycle roles, mandatory notes and audit history
    AC-03: SLA and overdue filtering
      AC03-01: persists a 4-hour SLA for URGENT
      AC03-01: persists a 24-hour SLA for NORMAL
      AC03-01: persists a 72-hour SLA for LOW
      AC03-02: verifies before, equal and after due time
      AC03-03: excludes already closed requests from overdue results
    AC-04: Idempotent creation
      AC04-01: replays identical submissions and rejects changed payloads
      AC04-02: creates only one request from concurrent submissions

Test Suites: 1 passed, 1 total
Tests:       11 passed, 11 total
Snapshots:   0 total
Time:        70.239 s
```

The output above retains the executed test names and totals;
individual execution timings are omitted for readability.

Command executed:

```powershell
npm run test:e2e
```

The test database must be configured according to the main README
before executing this command.

## 5. Authentication and Authorization Verification

**Test date:** 24 December 2026

**Test method:** Manual API verification

| Test ID | Preconditions / Action | Expected result | Actual result | Status |
|---|---|---|---|---|
| AUTH-T01 | Login with valid intake credentials | 200 OK | User details and access token returned | PASS |
| AUTH-T02 | Access /auth/me with valid JWT | Authenticated profile | Correct intake profile returned | PASS |
| AUTH-T03 | Access /auth/me without JWT | 401 Unauthorized | Unauthorized | PASS |
| AUTH-T04 | Login with incorrect password | 401 Unauthorized | Unauthorized | PASS |
| RBAC-T01 | Coordinator requests eligible technicians | 200 OK | Two active technicians returned | PASS |
| RBAC-T02 | Intake Staff requests eligible technicians | 403 Forbidden | Forbidden | PASS |
| RBAC-T03 | Technician requests eligible technicians | 403 Forbidden | Forbidden | PASS |
| RBAC-T04 | Unauthenticated user requests eligible technicians | 401 Unauthorized | Unauthorized | PASS |

Subsequent end-to-end and frontend tests verified request-specific
ownership and lifecycle authorization.

Dedicated tests for token expiration and inactive-account authentication
were not separately recorded in the completed automated suite.

Login rate limiting is outside the implemented prototype scope.

## 6. Manual Functional Verification

The following results are based on observed local frontend and API
demonstrations.

| Evidence ID | Preconditions / Action | Expected result | Actual result | Status |
|---|---|---|---|---|
| UI-T01 | Intake Staff registers fictional customer | Customer persisted with reference | Customer registered | PASS |
| UI-T02 | Submit equivalent contact details | Possible duplicate warning | Warning displayed | PASS |
| UI-T03 | Update customer information | Updated details visible | Success confirmation displayed | PASS |
| UI-T04 | Add multiple locations to one customer | Locations associated with correct customer | Head Office and Branch Office registered | PASS |
| UI-T05 | Create request for selected customer location | Reference and SLA displayed after persistence | REQ-000009 created | PASS |
| UI-T06 | Correct request title and priority | Updated details and recalculated SLA | Request updated successfully | PASS |
| UI-T07 | Intake Staff triages request | TRIAGED status | Triage successful | PASS |
| UI-T08 | Coordinator assigns Technician One | ASSIGNED status | Assignment successful | PASS |
| UI-T09 | Coordinator reassigns to Technician Two | Current ownership changes | Reassignment successful | PASS |
| UI-T10 | Technician One searches reassigned request | Request no longer appears in assigned work | No matching request found | PASS |
| UI-T11 | Technician Two records progress | Progress event added | Progress saved successfully | PASS |
| UI-T12 | Technician Two resolves request | RESOLVED status | Resolution successful | PASS |
| UI-T13 | Coordinator closes resolved request | CLOSED status | Closure successful | PASS |
| UI-T14 | Review request activity history | Ordered lifecycle events | Eight events verified | PASS |
| QUEUE-T01 | Search and filter service queue | Matching results | Search and filters verified manually | PASS |
| QUEUE-T02 | Inspect queue counts and pagination | Counts and navigation match filters | Verified manually | PASS |
| CUST-T01 | Deactivate customer and attempt location creation | New location rejected | Rejection observed | PASS |

Manual verification is complementary to, and not included in,
the 31 automated test case count.

## 7. Persisted Database Evidence

### 7.1 Completed Request

The request REQ-000009 was completed through the frontend using
three role-specific workspaces.

Database verification was performed on 24 December 2026.

Query:

```sql
SELECT
    r.reference,
    r.status,
    r.priority,
    r.version,
    u.name AS technician,
    r."resolvedAt",
    r."closedAt",
    (
        SELECT COUNT(*)
        FROM "RequestEvent" e
        WHERE e."requestId" = r.id
    ) AS event_count
FROM "Request" r
LEFT JOIN "User" u
    ON u.id = r."assignedTechnicianId"
WHERE r.reference = 'REQ-000009';
```

Actual persisted result:

| Field | Observed value |
|---|---|
| Reference | REQ-000009 |
| Status | CLOSED |
| Priority | NORMAL |
| Version | 8 |
| Assigned technician | Demo Technician Two |
| Resolved at | 2026-12-24 12:08:53.456 UTC |
| Closed at | 2026-12-24 12:12:29.213 UTC |
| Event count | 8 |

### 7.2 Chronological Event History

Query:

```sql
SELECT
    e.sequence,
    e.type,
    e."fromStatus",
    e."toStatus",
    u.name AS actor,
    e."occurredAt"
FROM "RequestEvent" e
JOIN "Request" r
    ON r.id = e."requestId"
JOIN "User" u
    ON u.id = e."actorId"
WHERE r.reference = 'REQ-000009'
ORDER BY e.sequence;
```

Actual database results:

| Sequence | Event type | From | To | Actor | Time (UTC) |
|---:|---|---|---|---|---|
| 1 | CREATED | None | NEW | Demo Intake Staff | 11:13:47.282 |
| 2 | UPDATED | NEW | NEW | Demo Intake Staff | 11:45:10.756 |
| 3 | STATUS_CHANGED | NEW | TRIAGED | Demo Intake Staff | 11:56:18.409 |
| 4 | ASSIGNED | TRIAGED | ASSIGNED | Demo Coordinator | 12:00:53.582 |
| 5 | REASSIGNED | ASSIGNED | ASSIGNED | Demo Coordinator | 12:01:52.588 |
| 6 | PROGRESS_RECORDED | ASSIGNED | ASSIGNED | Demo Technician Two | 12:07:01.371 |
| 7 | RESOLVED | ASSIGNED | RESOLVED | Demo Technician Two | 12:08:53.456 |
| 8 | CLOSED | RESOLVED | CLOSED | Demo Coordinator | 12:12:29.213 |

All occurrence timestamps are from 24 December 2026.

The persisted event history matched the chronology displayed in
the frontend.

### 7.3 Database Isolation Verification

Database counts were inspected before and after an end-to-end
test run.

| Database | Requests | Events |
|---|---:|---:|
| servicedesk, before E2E execution | 8 | 32 |
| servicedesk, after E2E execution | 8 | 32 |
| servicedesk_test, after the observed E2E run | 12 | 25 |

In the normal demonstration database, REQ-000009 remained CLOSED
with version 8.

This verifies that the observed automated test run did not modify
the existing demonstration requests and events.

The test database can accumulate additional records during repeated
test executions. The counts above represent the observed run and
are not fixed expected counts for every future execution.

## 8. Build and Code Quality Evidence

| Check | Actual result | Status |
|---|---|---|
| Prisma schema validation | Schema valid | PASS |
| Prisma Client generation | Client 7.10.1 generated | PASS |
| Backend production build | Build completed | PASS |
| Backend TypeScript check | No compilation errors | PASS |
| Backend ESLint | No errors or warnings | PASS |
| Frontend production build | Build completed | PASS |
| Frontend TypeScript check | No compilation errors | PASS |
| Frontend ESLint | Completed without reported errors | PASS |

The backend lint issues were corrected before the final verification.
The unit and end-to-end suites were rerun after those corrections.

## 9. Dependency Security Evidence

| Audit scope | Actual result |
|---|---|
| Frontend production dependency audit | 0 reported vulnerabilities |
| Backend production dependency audit before overrides | 4 high severity vulnerabilities |
| Backend production dependency audit after overrides | 0 reported vulnerabilities |
| Final full backend dependency audit | 19 moderate severity vulnerabilities |

Targeted dependency overrides were introduced for:

- effect 3.22.1
- mysql2 3.25.0

The Prisma CLI and Prisma Client versions remained at 7.10.1.

Build, TypeScript, lint, unit tests, and end-to-end tests passed
after the targeted security changes.

An earlier forced audit fix introduced incompatible major version
changes. The dependency files were restored from a verified Git
checkpoint and the original dependency versions were reinstalled
before applying the targeted overrides.

Remaining development-tooling vulnerabilities are reported as
known limitations rather than being omitted.

## 10. Original Test Plan Execution Status

| Requirement test ID | Evidence | Status |
|---|---|---|
| TC-01 | AC01-01 | PASS |
| TC-02 | AC01-02 | PASS |
| TC-03 | AC02-01 | PASS |
| TC-04 | AC02-01, normal lifecycle prevention | PASS within normal workflow |
| TC-05 | AC02-01 | PASS |
| TC-06 | AC02-01, UI-T13 | PASS |
| TC-07 | AC03-02, UT-SLA-05/08/11 | PASS |
| TC-08 | AC03-02, UT-SLA-06/09/12 | PASS |
| TC-09 | AC03-02, UT-SLA-07/10/13 | PASS |
| TC-10 | AC02-01, UT-SLA-16 | PASS |
| TC-11 | AC03-03, UT-SLA-19 | PASS |
| TC-12 | AC04-01 | PASS |
| TC-13 | AC04-02 | PASS |
| TC-14 | UI-T02 | PASS (manual) |
| TC-15 | AC02-01, UI-T10 | PASS for tested ownership scenarios |
| TC-16 | AC02-01 | PASS |
| TC-17 | No dedicated injected database-failure test | NOT RUN |
| TC-18 | QUEUE-T01, QUEUE-T02 | PASS (manual) |
| TC-19 | AC02-01, UI-T14, SQL evidence | PASS |
| TC-20 | CUST-T01 and absence of customer DELETE operation | PARTIAL |
| TC-21 | Optimistic version protection implemented; dedicated conflicting concurrent update test not recorded | NOT RUN |

A PASS designation applies to the recorded scenario, not to every
possible related failure condition.

## 11. Remaining Verification Limitations

The following limitations remain:

- Dedicated transaction failure injection testing was not performed.
- Dedicated concurrent conflicting lifecycle-update testing was not
  recorded.
- Token expiration and inactive-account authentication have not been
  independently exercised in the completed automated suite.
- Customer deletion is not exposed by the application, but a dedicated
  deletion-attempt test was not recorded.
- No comprehensive performance, accessibility, penetration, or
  cross-browser test suite was executed.
- The E2E process reports a Node.js VM Modules experimental warning.
- The PostgreSQL driver reports a query-concurrency deprecation warning.
- The full backend dependency audit retains 19 moderate findings.

Seeded demonstration data is fictional. Any personal information
entered during local exploratory testing must be excluded from
submission screenshots, recordings, and shared data exports.

## 12. Conclusion

All 31 executed automated tests passed, including all four mandatory
acceptance criteria.

The complete role-based lifecycle was demonstrated through the
frontend and verified against persisted PostgreSQL request and
event records.

Remaining verification limitations are explicitly documented.
## 13. Fresh Installation Verification — 25 December 2026

Verification was performed using a fresh GitHub clone at commit 25f23fe,
a separate empty PostgreSQL database named servicedesk_review, and newly
generated local environment configuration. The existing healthy PostgreSQL
container was reused.

| Verification | Actual Result | Status |
|---|---|---|
| GitHub repository clone | Successful | PASS |
| Backend dependency installation | Successful | PASS |
| Prisma schema validation | Valid | PASS |
| Prisma Client generation | Version 7.10.1 generated | PASS |
| Database migrations | Both migrations applied successfully | PASS |
| Database seed | 4 users, 3 customers, 7 contacts, 4 locations, 4 requests, 11 events | PASS |
| Backend build | Successful | PASS |
| Frontend dependency installation | Successful | PASS |
| Frontend build | Successful | PASS |
| Intake Staff authentication | Successful browser login | PASS |
| Service request queue | Four seeded requests displayed | PASS |
| Customer directory | Three fictional customers displayed | PASS |
| SLA indicators | Overdue open request marked; closed request not marked | PASS |

Installation produced dependency deprecation, peer dependency and Node.js
engine compatibility warnings. Both builds and the recorded browser smoke
checks completed successfully. No new major dependency upgrades were applied.

The demonstration database contains the fictional seed data. The fresh
installation did not modify the existing development database.

This verification confirms fresh-clone installation, database initialization,
build execution and browser smoke behavior. It does not replace the existing
automated acceptance suite or verify a separate fresh Docker host.
