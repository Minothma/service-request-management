# Software Requirements Specification

## Customer and Service Request Management System

| Document Information | Details |
|---|---|
| Project Name | ServiceDesk |
| Assessment Reference | SE-03 / Software Engineering |
| Assessment Provider | Neirah Tech Solution |
| Prepared By | Minothma Sithumini |
| Document Version | 1.1 |
| Date | 25 December 2026 |
| Document Status | Requirements baseline reconciled with implementation |

---

## 1. Introduction

### 1.1 Project Background

A field service company requires a centralized system to manage customer information, service locations, and service requests.

The Customer and Service Request Management System provides a structured workflow for office staff and technicians, covering customer registration, request intake, triage, technician assignment, resolution, and closure.

The system is intended to be a locally runnable and independently demonstrable prototype that enforces business rules, maintains data integrity, prevents unauthorized operations, and recovers safely from failed operations.

### 1.2 Project Objectives

The primary objectives of the system are to:

- Maintain a centralized customer directory.
- Support multiple service locations for each customer.
- Manage the complete service request lifecycle.
- Assign service requests to eligible technicians.
- Monitor Service Level Agreement (SLA) deadlines.
- Prevent unauthorized access and invalid operations.
- Detect possible duplicate customer contact information.
- Prevent duplicate service request submissions.
- Maintain a chronological history of request activities.
- Provide a reliable, maintainable, and testable application.

### 1.3 Document Purpose

This document defines the functional requirements, non-functional requirements, business rules, acceptance criteria, data requirements, and initial verification plan for the system.

It serves as the requirements baseline for system architecture, database design, API design, implementation, testing, and final assessment documentation.

### 1.4 Requirement Identification

The following identifiers are introduced for project-level requirement traceability.

| Prefix | Description |
|---|---|
| ACT | System Actor |
| FR | Functional Requirement |
| BR | Business Rule |
| NFR | Non-Functional Requirement |
| AC | Acceptance Criterion |
| ENT | Data Entity |
| API | Mandatory API Endpoint |
| TC | Test Case |
| ASM | Assumption or Design Decision |

These identifiers are project-specific and are not official identifiers assigned by the assessment provider.

---

## 2. Project Scope

### 2.1 In Scope

The following features are included in the system:

- Staff authentication and role-based authorization.
- Customer registration and directory management.
- Customer contact management.
- Multiple customer service locations.
- Contact normalization and duplicate detection.
- Service request creation and triage.
- Pre-assignment request corrections.
- Technician assignment and reassignment.
- Technician progress updates.
- Request resolution and closure.
- Chronological request activity history.
- SLA deadline calculation and overdue monitoring.
- Service request search, filtering, and pagination.
- Status counts based on applied filters.
- Idempotent request creation.
- Database validation and transaction management.
- Automated and manual testing.
- Seed data and demonstration environment setup.
- Technical documentation.

### 2.2 Out of Scope

The following features are excluded from the initial prototype to prioritize the mandatory assessment requirements:

- Customer self-service portal.
- Public user registration.
- Online payments.
- Billing and invoicing.
- GPS-based technician tracking.
- Native mobile applications.
- Email and SMS notifications.
- AI-powered chatbots.
- Machine learning features.
- Advanced business analytics.
- Microservices architecture.
- Multi-tenant SaaS functionality.
- Production cloud deployment.

These exclusions are project scope decisions rather than restrictions imposed by the assessment provider.

---

## 3. System Actors

The system supports three primary staff roles.

### ACT-01: Intake Staff

Intake Staff members are responsible for customer registration and service request intake.

Responsibilities:

- Register customers.
- Maintain customer contact information.
- Add customer service locations.
- Create service requests.
- Correct permitted request fields before assignment.
- Triage newly created requests.
- View authorized service request information.

### ACT-02: Coordinator

Coordinators are responsible for managing service request assignments and completion.

Responsibilities:

- Review service requests.
- Assign requests to eligible technicians.
- Reassign existing requests.
- Monitor request status and SLA deadlines.
- Review resolution information.
- Close resolved requests.
- View authorized request activity history.

### ACT-03: Technician

Technicians are responsible for performing assigned service work.

Responsibilities:

- View assigned service requests.
- Record work progress.
- Provide resolution notes.
- Record resolution time through the resolution operation.
- Resolve assigned requests.

Technicians must not access or modify requests outside their authorized assignments.

### 3.1 Customer as a Data Entity

Customers are represented as business data entities rather than authenticated system users.

A customer-facing login or self-service portal is not required for the initial prototype.

Detailed access permissions are defined separately in `permission-matrix.md`.

---

## 4. Functional Requirements

### 4.1 Customer Management

Source: Assessment Sections 2.1, 3.01, and 4.

| ID | Requirement |
|---|---|
| FR-01 | The system shall allow authorized staff to register new customers. |
| FR-02 | The system shall generate or maintain a customer reference. |
| FR-03 | The system shall store customer name, phone number, email address, and status. |
| FR-04 | The system shall provide a customer directory and customer details view. |
| FR-05 | The system shall support the creation and maintenance of contact records. |
| FR-06 | The system shall normalize email addresses and phone numbers before duplicate checks and persistence. |
| FR-07 | The system shall detect possible duplicate customer contact information. |
| FR-08 | The system shall display clear warnings when possible duplicate contact information is detected. |
| FR-09 | The system shall support customer deactivation instead of prohibited customer deletion. |

### 4.2 Service Location Management

Source: Assessment Sections 2.1, 3.01, and 4.

| ID | Requirement |
|---|---|
| FR-10 | The system shall allow authorized staff to add service locations to a customer. |
| FR-11 | The system shall support multiple service locations for a single customer. |
| FR-12 | The system shall store a location label, address, and relevant contact information. |
| FR-13 | The request creation interface shall display only service locations belonging to the selected customer. |
| FR-14 | The backend shall validate customer-location ownership before accepting a request. |

### 4.3 Request Intake and Triage

Source: Assessment Sections 2.2, 3.02, 3.03, and 4.

| ID | Requirement |
|---|---|
| FR-15 | The system shall allow Intake Staff to create service requests. |
| FR-16 | Each service request shall be associated with a valid customer and service location. |
| FR-17 | The system shall capture the service category, title, description, and priority of each request. |
| FR-18 | The system shall generate a unique reference for each service request. |
| FR-19 | The system shall calculate the SLA deadline when a service request is created. |
| FR-20 | The system shall display a successful creation confirmation only after database persistence. |
| FR-21 | The system shall support idempotent request creation using a client request ID. |
| FR-22 | Intake Staff shall be able to correct permitted request fields before assignment. |
| FR-23 | The system shall allow Intake Staff to triage newly created requests. |
| FR-24 | The system shall provide a detailed view of authorized service requests. |

### 4.4 Assignment, Resolution, and Closure

Source: Assessment Sections 2.3, 3.03, and 4.

| ID | Requirement |
|---|---|
| FR-25 | The system shall allow a Coordinator to assign a triaged request to an eligible technician. |
| FR-26 | The system shall support the reassignment of an assigned request by a Coordinator. |
| FR-27 | The system shall allow technicians to view their assigned service requests. |
| FR-28 | The system shall allow assigned technicians to record work progress. |
| FR-29 | The system shall capture mandatory resolution notes when a request is resolved. |
| FR-30 | The system shall record the resolution time of a resolved request. |
| FR-31 | The system shall allow the assigned technician to resolve a service request. |
| FR-32 | The system shall allow a Coordinator to close a valid resolved request. |
| FR-33 | The system shall maintain a full chronological history of request activities. |
| FR-34 | The system shall record status changes, assignments, and reassignments in the request activity history. |

### 4.5 Service Queue and SLA Monitoring

Source: Assessment Sections 2.4, 3.04, 3.05, 4, and 7.

| ID | Requirement |
|---|---|
| FR-35 | The system shall provide a service request queue for authorized users. |
| FR-36 | The queue shall display the request reference, customer, and service location. |
| FR-37 | The queue shall display the priority, assigned technician, due time, and current status. |
| FR-38 | The system shall support searching service requests. |
| FR-39 | The system shall support filtering service requests by priority. |
| FR-40 | The system shall support filtering overdue service requests. |
| FR-41 | The system shall support pagination of service request results. |
| FR-42 | The system shall display status counts matching the currently applied filters. |
| FR-43 | The system shall display SLA deadline and overdue indicators. |
| FR-44 | The system shall support an injected or controllable clock for deterministic SLA verification. |
| FR-45 | Resolved and closed requests shall not appear as overdue open work. |

### 4.6 Authentication and Authorization

Source: Assessment Sections 3.03, 4, and 7.

Staff authentication is implemented as the mechanism for enforcing the assessment's role and ownership restrictions.

| ID | Requirement |
|---|---|
| FR-46 | The system shall identify authenticated staff members before allowing protected operations. |
| FR-47 | The system shall support Intake Staff, Coordinator, and Technician roles. |
| FR-48 | The system shall restrict operations according to the authenticated user's permissions. |
| FR-49 | The system shall restrict technicians to their authorized assigned requests. |
| FR-50 | The backend API shall enforce role-based and ownership-based authorization. |
| FR-51 | The frontend shall restrict navigation and available actions according to user permissions. |

Frontend restrictions shall not replace backend authorization checks.

---

## 5. Business Rules

### 5.1 Customer and Location Rules

| ID | Business Rule |
|---|---|
| BR-01 | Required customer and contact fields must be validated before persistence. |
| BR-02 | Email addresses and phone numbers must be normalized before duplicate checks and persistence. |
| BR-03 | Possible duplicate contact information must produce a clear warning. |
| BR-04 | A customer may have multiple service locations. |
| BR-05 | A service request's selected location must belong to its selected customer. |
| BR-06 | A customer with active service history must not be deleted. A documented inactive status must be used instead. |

### 5.2 Request Creation Rules

| ID | Business Rule |
|---|---|
| BR-07 | Every service request must have a unique reference. |
| BR-08 | Every newly created service request must begin in the NEW status. |
| BR-09 | Repeated submissions using the same client request ID must not create duplicate service requests. |
| BR-10 | A successful creation confirmation must be displayed only after database persistence. |
| BR-11 | Intake Staff may correct only permitted request fields before assignment. |
| BR-12 | Every service request must contain valid customer, location, category, title, description, and priority information. |

### 5.3 Lifecycle and Permission Rules

| ID | Business Rule |
|---|---|
| BR-13 | Service requests must follow the defined request lifecycle. |
| BR-14 | Only Intake Staff may create and triage service requests. |
| BR-15 | Only a Coordinator may assign or reassign technicians. |
| BR-16 | A technician must satisfy the documented eligibility policy before assignment. |
| BR-17 | Technicians may access only their authorized assigned service requests. |
| BR-18 | Only the currently assigned technician may resolve a request. |
| BR-19 | Non-empty resolution notes are mandatory for request resolution. |
| BR-20 | The resolution time must be recorded when a request is resolved. |
| BR-21 | Only a Coordinator may close a service request. |
| BR-22 | A request may be closed only when it is resolved and contains valid resolution notes. |
| BR-23 | Status changes, assignments, and reassignments must be recorded in chronological request activity history. |

### 5.4 SLA Rules

| ID | Business Rule |
|---|---|
| BR-24 | Urgent service requests have an SLA duration of 4 hours. |
| BR-25 | Normal service requests have an SLA duration of 24 hours. |
| BR-26 | Low-priority service requests have an SLA duration of 72 hours. |
| BR-27 | SLA timing begins at request creation and is calculated using UTC. |
| BR-28 | An open request is within SLA before its due instant. |
| BR-29 | An open request is due, but not overdue, exactly at its due instant. |
| BR-30 | An open request becomes overdue only after its due instant. |
| BR-31 | Resolved and closed requests must not be classified as overdue open work. |

### 5.5 Data Integrity and Security Rules

| ID | Business Rule |
|---|---|
| BR-32 | Unauthorized API operations must be rejected. |
| BR-33 | Failed operations must not leave partial or inconsistent database changes. |
| BR-34 | Concurrent operations must not create duplicate or inconsistent records. |
| BR-35 | Service queue status counts must match the currently applied filters. |

---

## 6. Service Request Lifecycle

The required service request lifecycle consists of five states:

```mermaid
stateDiagram-v2
    [*] --> NEW
    NEW --> TRIAGED : Intake Staff
    TRIAGED --> ASSIGNED : Coordinator
    ASSIGNED --> ASSIGNED : Reassignment
    ASSIGNED --> RESOLVED : Assigned Technician
    RESOLVED --> CLOSED : Coordinator
    CLOSED --> [*]
```

### 6.1 Status Definitions

| Status | Description |
|---|---|
| NEW | The request has been successfully created. |
| TRIAGED | The request has been reviewed and prepared for assignment. |
| ASSIGNED | The request has been assigned to an eligible technician. |
| RESOLVED | The assigned technician has completed the work and provided resolution notes. |
| CLOSED | The Coordinator has reviewed and closed the resolved request. |

### 6.2 Allowed State Transitions

| Current Status | Next Status | Authorized Actor | Preconditions |
|---|---|---|---|
| None | NEW | Intake Staff | Valid request information and successful persistence |
| NEW | TRIAGED | Intake Staff | Valid request details |
| TRIAGED | ASSIGNED | Coordinator | Eligible technician selected |
| ASSIGNED | ASSIGNED | Coordinator | Eligible replacement technician selected |
| ASSIGNED | RESOLVED | Assigned Technician | Valid ownership and non-empty resolution notes |
| RESOLVED | CLOSED | Coordinator | Valid resolution notes and resolved status |

All other state transitions shall be rejected.

Reassignment does not introduce a new lifecycle status. It updates the assigned technician and creates an activity history event.

Progress updates are recorded as request events without introducing an additional lifecycle state.

The CLOSED status is treated as a terminal state within the prototype.

---

## 7. Service Level Agreement Policy

### 7.1 SLA Durations

| Priority | SLA Duration |
|---|---:|
| URGENT | 4 hours |
| NORMAL | 24 hours |
| LOW | 72 hours |

### 7.2 Deadline Calculation

The SLA deadline is calculated from the original request creation time.

```text
dueAt = createdAt + SLA duration
```

The system shall use UTC timestamps for SLA calculations.

The SLA policy uses continuous calendar hours rather than business hours.

### 7.3 Overdue Calculation

A request is overdue only when:

- Its current status is neither RESOLVED nor CLOSED.
- The current time is strictly later than its due time.

```text
isOverdue =
    status != RESOLVED
    AND status != CLOSED
    AND currentTime > dueAt
```

Overdue is a derived condition rather than a separate lifecycle status.

### 7.4 SLA Boundary Conditions

Example:

```text
Priority: URGENT
Created At: 2026-12-22T08:00:00.000Z
Due At:     2026-12-22T12:00:00.000Z
```

| Current Time (UTC) | Request Status | Expected Result |
|---|---|---|
| 11:59:59.999 | ASSIGNED | Within SLA |
| 12:00:00.000 | ASSIGNED | Due, not overdue |
| 12:00:00.001 | ASSIGNED | Overdue |
| 12:00:00.001 | RESOLVED | Not overdue open work |
| 12:00:00.001 | CLOSED | Not overdue open work |

### 7.5 Clock Control

The system shall use an injected or controllable clock to support deterministic testing of SLA boundary conditions.

The same reference time should be used when calculating overdue indicators, filtered queue results, and related status counts within a single operation.

---

## 8. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-01 | Security | The system shall prevent unauthorized access and modifications through authentication, role checks, and ownership validation. |
| NFR-02 | Data Integrity | The system shall maintain valid data relationships and consistent persistent records. |
| NFR-03 | Reliability | Failed operations shall recover safely without leaving partial database changes. |
| NFR-04 | Concurrency | Concurrent operations shall not create duplicate records or invalid request states. |
| NFR-05 | Testability | The system shall support automated verification and deterministic SLA testing. |
| NFR-06 | Maintainability | The codebase shall be organized into understandable modules with clearly defined responsibilities. |
| NFR-07 | Reproducibility | The project shall provide repeatable setup, migration, seed, and reset instructions. |
| NFR-08 | Usability | The user interface shall provide understandable validation messages, duplicate warnings, error messages, and success confirmations. |
| NFR-09 | Privacy | The prototype shall use fictional customer and service request data only. |
| NFR-10 | Portability | The application shall be runnable in a documented local development environment. |
| NFR-11 | Documentation | The project shall document its API contracts, setup instructions, assumptions, limitations, and verification procedures. |
| NFR-12 | Secret Management | Sensitive credentials, database passwords, and authentication secrets shall not be committed to the repository. |

No numerical response-time, throughput, availability, or concurrent-user targets are specified by the assessment brief.

---

## 9. Data Requirements

### 9.1 Required Data Entities

| ID | Entity | Purpose |
|---|---|---|
| ENT-01 | Customer | Stores customer identity, reference, contact information, and status. |
| ENT-02 | Contact | Stores contact information associated with customers or service locations. |
| ENT-03 | ServiceLocation | Stores service addresses and their associated customer relationships. |
| ENT-04 | Request | Stores service request details, lifecycle status, assignment, SLA information, and resolution information. |
| ENT-05 | RequestEvent | Stores chronological service request activity history. |
| ENT-06 | User | Stores staff accounts, authentication information, roles, and technician eligibility information. |

Customer, Contact, ServiceLocation, Request, and RequestEvent are explicitly required by the assessment.

User is an additional entity introduced to support authentication, authorization, and technician assignment.

### 9.2 Required Request Information

Each service request shall maintain the following information:

- Unique request reference.
- Client request ID.
- Associated customer.
- Associated service location.
- Service category or service type.
- Request title.
- Request description.
- Priority.
- Current lifecycle status.
- Assigned staff member, where applicable.
- Creation timestamp.
- SLA deadline.
- Resolution notes, where applicable.
- Resolution timestamp, where applicable.

Additional technical fields may be introduced during database design to support data integrity, auditing, and concurrency control.

### 9.3 Data Integrity Requirements

The data model shall support:

- Unique service request references.
- Unique client request IDs.
- Valid customer-location relationships.
- Valid technician assignments.
- Valid request-event relationships.
- Required field constraints.
- Preservation of customer service history.
- Atomic persistence of related request mutations and activity events.

Detailed attributes, data types, relationships, constraints, and indexes are defined separately in `database-design.md`.

---

## 10. Mandatory API Requirements

The following endpoint contracts are specified in the assessment brief.

| ID | Method | Endpoint | Purpose |
|---|---|---|---|
| API-01 | POST | `/customers` | Create a customer. |
| API-02 | POST | `/customers/{id}/locations` | Add a service location to a customer. |
| API-03 | POST | `/requests` | Create a service request. |
| API-04 | PATCH | `/requests/{id}/status` | Perform an authorized lifecycle transition. |
| API-05 | GET | `/requests?priority=&overdue=&page=` | Retrieve filtered and paginated service requests. |

Additional endpoints may be introduced for authentication, customer retrieval, request details, assignment, progress updates, and activity history.

Detailed request and response schemas, authorization rules, validation requirements, and API error examples are defined in `api-documentation.md`.

---

## 11. Mandatory Acceptance Criteria

The following acceptance criteria are derived from Section 6 of the assessment brief.

### AC-01: Customer and Service Location Ownership

A customer with multiple service locations must be able to create separate service requests for each valid location.

The system must reject any attempt to associate a request with a location belonging to another customer.

**Expected outcomes:**

- Separate requests can be created for valid locations.
- Cross-customer location associations are rejected.
- Rejected operations do not create request or activity records.

**Related requirements:** FR-10 to FR-14, FR-16.

**Related business rules:** BR-04, BR-05, BR-33.

### AC-02: Resolution and Closure Authorization

The system must prevent request closure when resolution notes are missing or when the user does not have the required permission.

**Expected outcomes:**

- Resolution without valid notes is rejected.
- Closure without valid resolution notes is rejected.
- Unauthorized closure attempts are rejected.
- A Coordinator can close a valid resolved request.
- Rejected operations do not change the persisted request state.

**Related requirements:** FR-29 to FR-32, FR-48 to FR-51.

**Related business rules:** BR-18 to BR-22, BR-32, BR-33.

### AC-03: SLA Boundary Accuracy

The system must calculate overdue conditions correctly around the SLA deadline.

**Expected outcomes:**

- Before the due instant, an open request is within SLA.
- Exactly at the due instant, an open request is due but not overdue.
- After the due instant, an open request is overdue.
- Resolved and closed requests are excluded from overdue open work.

**Related requirements:** FR-19, FR-40, FR-43 to FR-45.

**Related business rules:** BR-24 to BR-31.

### AC-04: Idempotent Request Creation

Repeated submissions using the same client request ID must create only one service request.

**Expected outcomes:**

- The first valid submission creates a request.
- A retry of the same submission returns the existing request.
- The returned reference remains unchanged.
- Concurrent duplicate submissions do not create multiple requests.
- Duplicate creation activity events are not generated.

**Related requirements:** FR-18, FR-20, FR-21.

**Related business rules:** BR-07, BR-09, BR-10, BR-33, BR-34.

---

## 12. Testing and Verification Requirements

### 12.1 Required Demonstration Data

The demonstration environment shall include:

- At least three fictional customers.
- At least one customer with two service addresses.
- Service requests covering Urgent, Normal, and Low priorities.
- A request before its SLA deadline.
- A request exactly at its SLA deadline.
- A request after its SLA deadline.
- An already closed request.
- A repeated client request ID scenario.
- Sample staff accounts for the three required roles.
- Repeatable seed and environment reset instructions.

SLA boundary scenarios shall be reproduced using a controlled clock rather than relying on actual elapsed time.

### 12.2 Initial Test Case Plan

| Test ID | Test Scenario | Expected Result | Traceability |
|---|---|---|---|
| TC-01 | Create separate requests for two locations of the same customer. | Both valid requests are persisted. | AC-01 |
| TC-02 | Create a request using another customer's location. | Request rejected without database changes. | AC-01 |
| TC-03 | Resolve an assigned request without resolution notes. | Resolution rejected. | AC-02 |
| TC-04 | Attempt to close a request without resolution notes. | Closure rejected. | AC-02 |
| TC-05 | Attempt closure using an unauthorized role. | Operation rejected. | AC-02 |
| TC-06 | Close a valid resolved request as a Coordinator. | Request successfully closed. | AC-02 |
| TC-07 | Evaluate an open request immediately before its SLA deadline. | Request is not overdue. | AC-03 |
| TC-08 | Evaluate an open request exactly at its SLA deadline. | Request is due but not overdue. | AC-03 |
| TC-09 | Evaluate an open request immediately after its SLA deadline. | Request is overdue. | AC-03 |
| TC-10 | Evaluate a resolved request after its SLA deadline. | Request is excluded from overdue open work. | AC-03 |
| TC-11 | Evaluate a closed request after its SLA deadline. | Request is excluded from overdue open work. | AC-03 |
| TC-12 | Repeat a submission using the same client request ID. | Same request reference returned; only one record exists. | AC-04 |
| TC-13 | Submit the same client request ID concurrently. | Only one request is persisted. | AC-04 |
| TC-14 | Submit equivalent contact details in different formats. | Normalized duplicate warning is displayed. | BR-02, BR-03 |
| TC-15 | Access a request assigned to another technician. | Unauthorized access is rejected. | BR-17 |
| TC-16 | Attempt an invalid request lifecycle transition. | Transition rejected without changing the request state. | BR-13 |
| TC-17 | Simulate a failure during a related database mutation. | No partial database changes remain. | BR-33 |
| TC-18 | Apply service queue filters and compare status counts. | Counts match the filtered results. | BR-35 |
| TC-19 | Perform assignment, reassignment, and status updates. | Events appear in chronological history. | BR-23 |
| TC-20 | Attempt to delete a customer with active service history. | Deletion is unavailable or rejected; history is preserved. | BR-06 |
| TC-21 | Perform concurrent conflicting request mutations. | Invalid or stale mutation is rejected without partial changes. | BR-33, BR-34 |

This table represents an initial test plan rather than executed test results.

Additional test cases shall be introduced during implementation to cover the remaining functional and non-functional requirements, including all SLA priority durations.

### 12.3 Mutation Testing

For operations that modify persistent data, verification shall include:

- The database state before the operation.
- The submitted request or action.
- The API response.
- The database state after the operation.
- The presence or absence of related activity events.
- Confirmation that rejected operations leave no partial changes.

In this document, mutation testing refers to verification of data-modifying operations as described in the assessment brief.

### 12.4 Concurrency Testing

Concurrency tests shall use at least two independent requests or sessions.

Verification shall confirm that:

- Duplicate submissions create only one request.
- Conflicting updates do not produce invalid lifecycle states.
- Rejected operations do not leave partial database changes.
- Activity history remains consistent with successful operations.

### 12.5 Authorization Testing

Authorization shall be verified through both the API and the user interface.

Tests shall confirm that:

- Unauthorized users cannot perform restricted operations.
- Technicians cannot access requests outside their authorized assignments.
- Invalid lifecycle transitions are rejected.
- Frontend restrictions do not serve as the sole authorization mechanism.

### 12.6 Test Evidence Format

Each acceptance criterion shall have documented test evidence containing:

| Field | Description |
|---|---|
| Test ID | Unique test identifier |
| Preconditions | Required initial state and test data |
| Action/Input | Operation performed and submitted input |
| Expected Result | Required system behavior |
| Actual Result | Observed behavior during execution |
| Status | PASS, FAIL, or NOT EXECUTED |

Automated test commands shall be documented. Manual-only checks shall include an explanation of the verification procedure.

Failed and unfinished tests shall be reported transparently.

### 12.7 Current Verification Status

The requirements and test identifiers above are retained from the original design baseline. Actual results are recorded separately in [Test Evidence](test-evidence.md) and the [Requirement-to-Test Mapping](requirement-test-mapping.md).

The latest recorded local execution passed 20 unit tests and 11 end-to-end tests, including AC-01 to AC-04. Manual browser and database checks cover the customer, request and role-based workflow. TC-17 (dedicated transaction failure injection) and TC-21 (conflicting concurrent lifecycle updates) have not been executed; TC-20 is partially verified. A passed acceptance suite does not establish exhaustive coverage.

---

## 13. Assumptions and Design Decisions

The following assumptions and design decisions are introduced to address implementation details that are not fully specified in the assessment brief.

| ID | Area | Design Decision |
|---|---|---|
| ASM-01 | Authentication | JWT-based staff authentication will be used. |
| ASM-02 | Technician Eligibility | An active staff account with the Technician role will be considered eligible. |
| ASM-03 | Customer Status | Customers will use ACTIVE and INACTIVE statuses. |
| ASM-04 | Duplicate Detection | Possible duplicates will produce a warning. Legitimate shared contact information may be accepted through deliberate confirmation. |
| ASM-05 | Customer Deletion | Hard deletion of customers will not be exposed in the prototype. |
| ASM-06 | Reference Format | Customer and request references will use formats such as CUS-000001 and REQ-000001. |
| ASM-07 | Client Request ID | Client-generated UUIDs and database uniqueness constraints will support idempotent request creation. |
| ASM-08 | SLA Duration | SLA durations will use continuous calendar hours, including weekends. |
| ASM-09 | Time Storage | System timestamps will be stored and processed using UTC. |
| ASM-10 | Progress Tracking | Progress updates will be recorded as request events without additional lifecycle statuses. |
| ASM-11 | Reassignment | Coordinators may reassign requests in the ASSIGNED status. |
| ASM-12 | Request Editing | Only documented business fields may be corrected before assignment. |
| ASM-13 | User Accounts | Staff accounts will be provided through seed data without public registration. |
| ASM-14 | Architecture | The backend will follow a modular monolith architecture. |
| ASM-15 | Deployment | The prototype will support a locally runnable environment. |

### 13.1 Implemented Policy Decisions

| Area | Implemented decision |
|---|---|
| Priority changes | Recalculate the SLA deadline from the original creation timestamp. |
| Idempotency payload conflicts | Return HTTP 409 when the same client request ID is reused with a different creation payload; preserve the original request. |
| Inactive customers | Reject new requests and new service locations; retain the existing history. |
| Editable request fields | Intake Staff can correct category, title, description and priority in NEW or TRIAGED; customer and service location associations remain unchanged. |
| Search fields | Search request reference, title, customer name and service location information within the authorized queue. |
| Phone normalization | Normalize valid supported phone inputs to international format before duplicate checks; Sri Lanka is the default region for national numbers. |

These implementation choices address details not prescribed by the original brief. See [Lifecycle Rules](lifecycle-rules.md), [API Documentation](api-documentation.md) and [Assumptions and Limitations](assumptions-and-limitations.md) for the current behavior.

---

## 14. Technology and Implementation Boundaries

The selected technology stack is:

| Layer | Technology |
|---|---|
| Frontend | Next.js |
| Backend | NestJS |
| Programming Language | TypeScript |
| UI Styling | Tailwind CSS |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT and bcrypt |
| Authorization | Role-Based Access Control |
| Input Validation | class-validator |
| Backend Testing | Jest and Supertest |
| API Documentation | Markdown REST API documentation |
| Local Environment | Docker Compose |
| Version Control | Git and GitHub |

The selected stack is consistent with the technology options provided in the assessment brief.

The prototype shall prioritize the complete core business workflow over additional features.

No paid services, production cloud infrastructure, live client access, or real customer information are required.

Detailed architecture decisions are documented separately in `architecture.md`.

---

## 15. Submission Requirements

The final submission shall include:

- A working and independently demonstrable application.
- A Git repository link.
- Project setup and execution instructions.
- Dependency versions.
- Sample staff credentials.
- Database migrations.
- Seed data or fixtures.
- Demonstration environment reset instructions.
- An entity relationship diagram.
- Request lifecycle rules.
- A permission matrix.
- API documentation with example requests and responses.
- API error examples.
- SLA calculation tests.
- Requirement-to-test mapping.
- Test evidence containing actual execution results.
- Automated test commands and manual verification instructions.
- Documented assumptions and known limitations.
- AI and tool assistance disclosure.
- A 3–5 minute screen-recorded demonstration covering the main workflow and at least one failure scenario.

The candidate must be prepared to explain design decisions, demonstrate a fresh setup, and make a small change during the interview.

---

## 16. Assessment Evaluation Criteria

| Criterion | Marks |
|---|---:|
| Functional correctness and business rules | 30 |
| Architecture, data model, and API design | 20 |
| Security, validation, and edge cases | 20 |
| Testing and code maintainability | 20 |
| Documentation and demonstration | 10 |
| **Total** | **100** |

Implementation and verification activities shall prioritize the mandatory assessment requirements and their associated evaluation criteria.

---

## 17. AI and Tool Assistance

AI-assisted tools may be used to support requirements analysis, system design, implementation, documentation, and debugging.

All generated code must be reviewed and verified by the candidate before submission.

AI assistance shall be disclosed transparently in `ai-assistance.md`.

The candidate remains responsible for understanding the implementation, validating its correctness, and explaining technical decisions.

Incomplete features, failed tests, and known limitations shall be documented rather than hidden.

---

## 18. Requirement Summary

| Category | Count |
|---|---:|
| System Actors | 3 |
| Functional Requirements | 51 |
| Business Rules | 35 |
| Non-Functional Requirements | 12 |
| Mandatory Acceptance Criteria | 4 |
| Data Entities | 6 |
| Mandatory API Endpoints | 5 |
| Initial Test Cases | 21 |
| Identified Assumptions | 15 |

These counts represent the project-specific requirements breakdown.

The requirements baseline does not indicate that the corresponding features have already been implemented or verified.

---

## 19. Related Documentation

| Document | Purpose |
|---|---|
| `architecture.md` | System architecture and technical decisions |
| `database-design.md` | Database entities, attributes, and constraints |
| `er-diagram.md` | Entity relationship diagram |
| `lifecycle-rules.md` | Detailed request lifecycle policies |
| `permission-matrix.md` | Role-based and ownership-based permissions |
| `api-documentation.md` | API contracts and error examples |
| `test-plan.md` | Detailed verification strategy |
| `test-evidence.md` | Actual test execution results |
| `requirement-test-mapping.md` | Requirement traceability |
| `assumptions-and-limitations.md` | Confirmed assumptions and known limitations |
| `ai-assistance.md` | AI and tool assistance disclosure |

---

## 20. Reference

Neirah Tech Solution. (2026). *Customer and Service Request Management: Candidate Task Brief, SE-03 / Software Engineering*. Technical Recruitment Assessment, Sections 1–12, pp. 1–4.

Source document: `SE-03_customer_and_service_request_management.pdf`

---

## 21. Revision History

| Version | Date | Description |
|---|---|---|
| 1.0 | 22 December 2026 | Initial requirements baseline prepared from the SE-03 assessment brief. |
| 1.1 | 25 December 2026 | Reconciled implementation policies, technology choices and recorded verification; retained original requirement and test identifiers. |

---

**End of Document**
