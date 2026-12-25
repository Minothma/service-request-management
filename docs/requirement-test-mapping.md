# Requirement-to-Test Traceability Matrix

## 1. Purpose

This document maps the requirements and business rules defined in
requirements.md to implemented verification activities.

The mapping distinguishes automated verification, manual verification,
implementation review, and scenarios that remain untested.

## 2. Verification Status Definitions

| Status | Meaning |
|---|---|
| PASS | Recorded verification completed successfully |
| MANUAL PASS | Recorded manual verification completed successfully |
| COVERED | Related functionality verified through a broader scenario |
| REVIEWED | Supported by implementation or documentation review |
| PARTIAL | Some conditions verified; further evidence required |
| NOT RUN | Dedicated verification not performed |

COVERED and REVIEWED are not equivalent to independently executed
automated test cases.

## 3. Mandatory Acceptance Criteria Mapping

| Acceptance criterion | Requirement IDs | Business rule IDs | Test IDs | Status |
|---|---|---|---|---|
| AC-01 | FR-10 to FR-14, FR-16 | BR-04, BR-05, BR-33 | AC01-01, AC01-02 | PASS |
| AC-02 | FR-29 to FR-32, FR-48 to FR-51 | BR-18 to BR-22, BR-32, BR-33 | AC02-01 | PASS |
| AC-03 | FR-19, FR-40, FR-43 to FR-45 | BR-24 to BR-31 | AC03-01, AC03-02, AC03-03, UT-SLA-01 to UT-SLA-19 | PASS |
| AC-04 | FR-18, FR-20, FR-21 | BR-07, BR-09, BR-10, BR-33, BR-34 | AC04-01, AC04-02, UI-T05 | PASS |

All four mandatory acceptance criteria were successfully verified.

## 4. Functional Requirement Mapping

### 4.1 Customer Management

| Requirement IDs | Functionality | Verification evidence | Status |
|---|---|---|---|
| FR-01, FR-02 | Register customer and generate reference | UI-T01 | MANUAL PASS |
| FR-03, FR-04 | Customer details and directory | UI-T01, UI-T03 | MANUAL PASS |
| FR-05 | Contact creation and maintenance | UI-T01, UI-T03, UI-T04 | MANUAL PASS |
| FR-06, FR-07, FR-08 | Contact normalization and duplicate warnings | UI-T02, TC-14 | MANUAL PASS |
| FR-09 | Customer deactivation | CUST-T01 | MANUAL PASS |

### 4.2 Service Location Management

| Requirement IDs | Functionality | Verification evidence | Status |
|---|---|---|---|
| FR-10, FR-11 | Create multiple customer service locations | UI-T04, AC01-01 | PASS |
| FR-12 | Store location details and contact information | UI-T04 | MANUAL PASS |
| FR-13 | Display locations of selected customer | UI-T05 | MANUAL PASS |
| FR-14 | Backend ownership validation | AC01-02 | PASS |

### 4.3 Request Intake and Triage

| Requirement IDs | Functionality | Verification evidence | Status |
|---|---|---|---|
| FR-15 | Intake Staff creates requests | AC01-01, UI-T05 | PASS |
| FR-16 | Valid customer and location association | AC01-01, AC01-02 | PASS |
| FR-17 | Request category, title, description and priority | UI-T05, AC03-01 | COVERED |
| FR-18 | Unique service request reference | AC04-01, AC04-02, UI-T05 | PASS |
| FR-19 | SLA deadline calculation | AC03-01, UT-SLA-01 to UT-SLA-03 | PASS |
| FR-20 | Confirmation after persistence | UI-T05, database evidence | MANUAL PASS |
| FR-21 | Idempotent creation | AC04-01, AC04-02 | PASS |
| FR-22 | Correct details before assignment | UI-T06 | MANUAL PASS |
| FR-23 | Intake Staff triage | AC02-01, UI-T07 | PASS |
| FR-24 | Authorized request details view | UI-T05, UI-T10, UI-T14 | COVERED |

### 4.4 Assignment, Resolution and Closure

| Requirement IDs | Functionality | Verification evidence | Status |
|---|---|---|---|
| FR-25 | Technician assignment | AC02-01, UI-T08 | PASS |
| FR-26 | Technician reassignment | AC02-01, UI-T09 | PASS |
| FR-27 | Technician-specific assigned work | AC02-01, UI-T10 | PASS |
| FR-28 | Record work progress | UI-T11, SQL event evidence | MANUAL PASS |
| FR-29 | Mandatory resolution notes | AC02-01 | PASS |
| FR-30 | Resolution timestamp | SQL verification | MANUAL PASS |
| FR-31 | Authorized resolution | AC02-01, UI-T12 | PASS |
| FR-32 | Coordinator closure | AC02-01, UI-T13 | PASS |
| FR-33, FR-34 | Chronological activity history | AC02-01, UI-T14, SQL verification | PASS |

### 4.5 Service Queue and SLA Monitoring

| Requirement IDs | Functionality | Verification evidence | Status |
|---|---|---|---|
| FR-35, FR-36, FR-37 | Service queue and required information | QUEUE-T01, UI-T05 | MANUAL PASS |
| FR-38, FR-39 | Search and priority filtering | QUEUE-T01 | MANUAL PASS |
| FR-40 | Overdue filtering | AC03-02, AC03-03 | PASS |
| FR-41 | Pagination | QUEUE-T02 | MANUAL PASS |
| FR-42 | Status counts matching filters | QUEUE-T02 | MANUAL PASS |
| FR-43 | SLA deadlines and overdue indicators | AC03-01, AC03-02, UI-T05 | PASS |
| FR-44 | Controllable clock | AC03-02 | PASS |
| FR-45 | Resolved and closed overdue exclusion | AC02-01, AC03-03, UT-SLA-14 to UT-SLA-19 | PASS |

### 4.6 Authentication and Authorization

| Requirement IDs | Functionality | Verification evidence | Status |
|---|---|---|---|
| FR-46 | Staff authentication | AUTH-T01 to AUTH-T04 | MANUAL PASS |
| FR-47 | Three supported staff roles | AUTH-T01, RBAC-T01 to RBAC-T04, UI workflow | COVERED |
| FR-48 | Role-based permission restrictions | RBAC-T01 to RBAC-T04, AC02-01 | PASS |
| FR-49 | Technician ownership restrictions | AC02-01, UI-T10 | PASS |
| FR-50 | Backend authorization | RBAC tests, AC02-01 | PASS |
| FR-51 | Frontend role-based navigation and actions | UI-T07 to UI-T14 | MANUAL PASS |

## 5. Business Rule Mapping

### 5.1 Customer and Location Rules

| Rule IDs | Verification evidence | Status |
|---|---|---|
| BR-01 | UI-T01, UI-T04 and DTO validation review | PARTIAL |
| BR-02, BR-03 | UI-T02, TC-14 | MANUAL PASS |
| BR-04 | AC01-01, UI-T04 | PASS |
| BR-05 | AC01-02 | PASS |
| BR-06 | CUST-T01, TC-20, controller review | PARTIAL |

### 5.2 Request Creation Rules

| Rule IDs | Verification evidence | Status |
|---|---|---|
| BR-07 | AC04-01, AC04-02, unique reference constraint | PASS |
| BR-08 | AC01-01, UI-T05 | PASS |
| BR-09 | AC04-01, AC04-02 | PASS |
| BR-10 | UI-T05 and SQL persistence evidence | MANUAL PASS |
| BR-11 | UI-T06 and lifecycle implementation review | COVERED |
| BR-12 | AC01-01, AC01-02, UI-T05, request DTO review | COVERED |

### 5.3 Lifecycle and Permission Rules

| Rule IDs | Verification evidence | Status |
|---|---|---|
| BR-13, BR-14, BR-15 | AC02-01, UI workflow | PASS |
| BR-16 | RBAC-T01, assignment verification, eligibility review | COVERED |
| BR-17, BR-18 | AC02-01, UI-T10 | PASS |
| BR-19 | AC02-01 | PASS |
| BR-20 | SQL resolution timestamp verification | MANUAL PASS |
| BR-21, BR-22 | AC02-01, UI-T13 | PASS |
| BR-23 | AC02-01, UI-T14, SQL event evidence | PASS |

### 5.4 SLA Rules

| Rule IDs | Verification evidence | Status |
|---|---|---|
| BR-24 | UT-SLA-01, AC03-01 URGENT | PASS |
| BR-25 | UT-SLA-02, AC03-01 NORMAL | PASS |
| BR-26 | UT-SLA-03, AC03-01 LOW | PASS |
| BR-27 | AC03-01, UT-SLA-04 | PASS |
| BR-28 | AC03-02, UT-SLA-05/08/11 | PASS |
| BR-29 | AC03-02, UT-SLA-06/09/12 | PASS |
| BR-30 | AC03-02, UT-SLA-07/10/13 | PASS |
| BR-31 | AC02-01, AC03-03, UT-SLA-14 to UT-SLA-19 | PASS |

### 5.5 Data Integrity and Security Rules

| Rule IDs | Verification evidence | Status |
|---|---|---|
| BR-32 | AUTH-T03, RBAC-T02 to RBAC-T04, AC02-01 | PASS |
| BR-33 | AC01-02, AC02-01, AC04-01; TC-17 not run | PARTIAL |
| BR-34 | AC04-02; TC-21 not run | PARTIAL |
| BR-35 | QUEUE-T02 | MANUAL PASS |

## 6. Non-Functional Requirement Mapping

| Requirement ID | Verification method and evidence | Status |
|---|---|---|
| NFR-01 | Authentication, RBAC, ownership tests and dependency review | PARTIAL |
| NFR-02 | Ownership checks, database constraints and persisted state evidence | COVERED |
| NFR-03 | Rejected mutation checks; dedicated failure injection not performed | PARTIAL |
| NFR-04 | Concurrent idempotent creation verified; conflicting lifecycle concurrency test pending | PARTIAL |
| NFR-05 | Jest, Supertest and controllable clock verification | PASS |
| NFR-06 | Modular architecture, TypeScript and lint verification | REVIEWED |
| NFR-07 | Migrations, seed scripts, setup and reset instructions | REVIEWED |
| NFR-08 | Frontend warnings, confirmations and error scenarios | MANUAL PASS |
| NFR-09 | Fictional seed data; submission material requires privacy review | PARTIAL |
| NFR-10 | Verified local Windows environment; other platforms not independently tested | COVERED |
| NFR-11 | README and supporting technical documentation | REVIEWED |
| NFR-12 | Environment files excluded from Git and example templates provided | REVIEWED |

Security verification does not constitute a comprehensive security audit
or penetration test.

Independent fresh-clone verification on a separate machine has not been
recorded.

## 7. Original Test Case Traceability

| Test ID | Related criterion | Actual verification evidence | Status |
|---|---|---|---|
| TC-01 | AC-01 | AC01-01 | PASS |
| TC-02 | AC-01 | AC01-02 | PASS |
| TC-03 | AC-02 | AC02-01 | PASS |
| TC-04 | AC-02 | AC02-01, normal lifecycle protection | PASS |
| TC-05 | AC-02 | AC02-01 | PASS |
| TC-06 | AC-02 | AC02-01, UI-T13 | PASS |
| TC-07 | AC-03 | AC03-02, unit tests | PASS |
| TC-08 | AC-03 | AC03-02, unit tests | PASS |
| TC-09 | AC-03 | AC03-02, unit tests | PASS |
| TC-10 | AC-03 | AC02-01, unit tests | PASS |
| TC-11 | AC-03 | AC03-03, unit tests | PASS |
| TC-12 | AC-04 | AC04-01 | PASS |
| TC-13 | AC-04 | AC04-02 | PASS |
| TC-14 | BR-02, BR-03 | UI-T02 | MANUAL PASS |
| TC-15 | BR-17 | AC02-01, UI-T10 | PASS |
| TC-16 | BR-13 | AC02-01 | PASS |
| TC-17 | BR-33 | Dedicated database failure injection | NOT RUN |
| TC-18 | BR-35 | QUEUE-T02 | MANUAL PASS |
| TC-19 | BR-23 | AC02-01, UI-T14, SQL verification | PASS |
| TC-20 | BR-06 | CUST-T01 and controller review | PARTIAL |
| TC-21 | BR-33, BR-34 | Dedicated concurrent conflicting mutation test | NOT RUN |

TC-04 was verified by preventing invalid closure and resolution
without required notes through the normal application lifecycle.

A corrupted database state was not separately introduced.

## 8. Automated Test Summary

| Category | Passed | Total |
|---|---:|---:|
| Unit tests | 20 | 20 |
| End-to-end tests | 11 | 11 |
| Mandatory acceptance criteria | 4 | 4 |

The four acceptance criteria contain multiple assertions and test
cases. Their count is not added to the total of 31 automated tests.

## 9. Remaining Verification Activities

- Dedicated transaction failure-injection testing.
- Dedicated concurrent conflicting lifecycle-update testing.
- Dedicated customer deletion-attempt testing.
- Additional token expiration and inactive-account tests.
- Independent fresh-clone setup verification.
- Final demonstration privacy review.

## 10. References

- [Software Requirements Specification](requirements.md)
- [Test Plan](test-plan.md)
- [Test Evidence](test-evidence.md)
- [Permission Matrix](permission-matrix.md)
- [Lifecycle Rules](lifecycle-rules.md)
- [API Documentation](api-documentation.md)