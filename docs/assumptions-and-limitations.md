
# Assumptions and Limitations

## Customer and Service Request Management System

| Document Information | Details |
|---|---|
| Project Name | ServiceDesk |
| Assessment Reference | SE-03 / Software Engineering |
| Assessment Provider | Neirah Tech Solution |
| Prepared By | Minothma Sithumini |
| Document Version | 1.0 |
| Date | 22 December 2026 |
| Document Status | Initial Design Baseline |

---

## 1. Introduction

### 1.1 Purpose

This document records the assumptions, implementation decisions, scope boundaries, and anticipated limitations of the Customer and Service Request Management System.

It distinguishes the mandatory assessment requirements from project-specific decisions introduced to address implementation details that are not explicitly defined in the assessment brief.

The document shall be updated throughout development to reflect confirmed policies, actual implementation limitations, incomplete features, and verification results.

### 1.2 Related Documents

This document is aligned with:

- `requirements.md`, Version 1.0.
- `architecture.md`, Version 1.0.
- SE-03 Customer and Service Request Management assessment brief.

The assumption identifiers established in the requirements baseline are preserved throughout this document.

### 1.3 Guiding Principles

The following principles guide project decisions:

- Mandatory assessment requirements take priority over optional features.
- Assumptions must not override explicit assessment requirements.
- Business rules must remain consistent across the frontend, backend, and database.
- Technical decisions must be explainable and independently verifiable.
- Incomplete functionality and failed tests must be disclosed.
- Unverified functionality must not be presented as successfully implemented.

---

## 2. Assessment Constraints

The following constraints are established by the assessment brief.

| ID | Constraint |
|---|---|
| CON-01 | The assessment must be completed individually. |
| CON-02 | The assessment completion period is five calendar days. |
| CON-03 | The suggested development effort is 12–16 hours. |
| CON-04 | A locally runnable and independently demonstrable prototype is sufficient. |
| CON-05 | Fictional customer and service request data must be used. |
| CON-06 | Mandatory business functionality must take priority over optional enhancements. |
| CON-07 | Paid services and live client access are not required. |
| CON-08 | The candidate must understand and explain the submitted implementation. |
| CON-09 | AI-assisted work must be disclosed and generated code must be reviewed and verified. |
| CON-10 | Incomplete features and failed tests must be documented transparently. |
| CON-11 | Sensitive credentials and application secrets must not be committed to the repository. |

The CON identifiers are introduced for internal documentation purposes and are not official assessment identifiers.

---

## 3. Assumptions Register

The following assumptions retain the identifiers established in `requirements.md`.

| ID | Area | Assumption or Decision | Status |
|---|---|---|---|
| ASM-01 | Authentication | JWT-based staff authentication will be used. | Selected |
| ASM-02 | Technician Eligibility | An active staff account with the Technician role will be considered eligible. | Proposed |
| ASM-03 | Customer Status | Customers will use ACTIVE and INACTIVE statuses. | Selected |
| ASM-04 | Duplicate Detection | Possible duplicates will produce a warning, with deliberate confirmation for legitimate shared contact information. | Proposed |
| ASM-05 | Customer Deletion | Customer hard deletion will not be exposed in the prototype. | Selected |
| ASM-06 | Reference Format | Customer and request references will use formats such as CUS-000001 and REQ-000001. | Selected |
| ASM-07 | Client Request ID | Client-generated UUIDs and database uniqueness constraints will support idempotency. | Selected |
| ASM-08 | SLA Duration | SLA durations will use continuous calendar hours. | Selected |
| ASM-09 | Time Storage | System timestamps will be stored and processed using UTC. | Selected |
| ASM-10 | Progress Tracking | Progress updates will be recorded as request events without additional lifecycle statuses. | Selected |
| ASM-11 | Reassignment | Coordinators may reassign requests in the ASSIGNED status. | Selected |
| ASM-12 | Request Editing | Only documented business fields may be corrected before assignment. | Proposed |
| ASM-13 | User Accounts | Staff accounts will be provided through seed data without public registration. | Selected |
| ASM-14 | Architecture | The backend will follow a modular monolith architecture. | Selected |
| ASM-15 | Deployment | The prototype will support a locally runnable environment. | Selected |

### 3.1 Status Definitions

| Status | Meaning |
|---|---|
| Proposed | Requires confirmation during detailed design. |
| Selected | Accepted as part of the current design baseline but not necessarily implemented. |
| Implemented | The corresponding functionality has been developed. |
| Verified | The implementation has been tested and supporting evidence is available. |
| Revised | The original assumption has been modified with a documented justification. |

A selected assumption must not be interpreted as evidence of successful implementation.

---

## 4. Detailed Assumptions

### 4.1 ASM-01: Staff Authentication

**Decision**

JWT-based authentication shall be used to identify staff members accessing protected API endpoints.

Passwords shall be hashed using bcrypt.

The backend shall enforce role-based and ownership-based authorization.

**Rationale**

The assessment requires restricted operations for Intake Staff, Coordinators, and Technicians but does not mandate a specific authentication technology.

JWT provides a suitable authentication mechanism for the selected REST API architecture.

**Implications**

- Protected endpoints require valid authentication.
- Inactive staff accounts shall be denied access.
- Backend authorization shall use authoritative staff information.
- Frontend permission checks shall not replace backend enforcement.

**Traceability**

- FR-46 to FR-51.
- BR-32.
- NFR-01.
- ADR-06.

### 4.2 ASM-02: Technician Eligibility

**Assumption**

A technician is considered eligible when the staff account:

- Exists in the system.
- Has the TECHNICIAN role.
- Has an active account status.

**Rationale**

The assessment requires assignment to eligible technicians but does not fully define technician eligibility criteria.

**Limitations**

The initial eligibility policy does not consider:

- Technician workload.
- Geographic location.
- Technical specialization.
- Shift schedules.
- Real-time availability.

**Traceability**

- FR-25.
- FR-26.
- BR-16.
- MOD-02.
- ADR-07.

### 4.3 ASM-03: Customer Status

**Decision**

Customers shall use the following statuses:

| Status | Description |
|---|---|
| ACTIVE | Customer is available for normal service operations. |
| INACTIVE | Customer information and service history are retained, but new operations may be restricted. |

**Rationale**

A documented inactive status supports the assessment requirement to preserve customer service history.

The exact restrictions applicable to inactive customers shall be finalized during detailed design.

**Traceability**

- FR-03.
- FR-09.
- BR-06.
- ADR-03.

### 4.4 ASM-04: Duplicate Contact Handling

**Assumption**

Possible duplicate customer contact information shall generate a clear warning.

A legitimate duplicate may be accepted through deliberate confirmation.

**Rationale**

Different customers may legitimately share a telephone number or email address.

For example, two departments within an organization may use the same reception telephone number.

The assessment requires possible duplicate detection and clear warnings rather than explicitly requiring all duplicate contact values to be rejected.

**Implications**

- Contact values shall be normalized before duplicate checks.
- Duplicate warnings shall identify the relevant matching information.
- Normalized email addresses and phone numbers shall not automatically be treated as globally unique identifiers.
- Confirmation shall not bypass other validation requirements.

The exact confirmation mechanism shall be finalized during API design.

**Traceability**

- FR-05 to FR-08.
- BR-02.
- BR-03.
- TC-14.

### 4.5 ASM-05: Customer Deletion

**Decision**

The prototype shall not expose a customer hard-deletion operation.

Customer deactivation shall be used instead.

**Rationale**

Removing customer records may invalidate existing service request relationships and destroy historical information.

The assessment explicitly requires preservation of customers with active service history.

Disabling hard deletion entirely is a stricter project-level decision that simplifies history preservation.

**Traceability**

- FR-09.
- BR-06.
- TC-20.
- ADR-03.

### 4.6 ASM-06: Reference Generation

**Decision**

Customer and request references shall follow readable formats.

| Entity | Example |
|---|---|
| Customer | CUS-000001 |
| Request | REQ-000001 |

**Rationale**

Readable references simplify customer lookup, request tracking, and communication between staff members.

**Implementation Considerations**

- References shall be generated by the backend.
- Request references must be unique.
- Customer references shall also be unique under the proposed design.
- Reference generation shall use a concurrency-safe mechanism.
- Existing record counts shall not be used as the sole basis for reference generation.
- Gaps in reference numbering are acceptable.

The exact sequence generation mechanism shall be finalized during database design.

**Traceability**

- FR-02.
- FR-18.
- BR-07.
- BR-34.
- ADR-09.

### 4.7 ASM-07: Client Request ID

**Decision**

The frontend shall generate a UUID for each logical service request submission.

The same identifier shall be reused when retrying that submission.

The database shall enforce uniqueness of the client request ID.

**Rationale**

Repeated submissions and concurrent retries must not create multiple service requests.

Database uniqueness provides protection even when concurrent requests pass an application-level existence check.

**Implications**

- Matching retries shall return the existing request reference.
- Duplicate creation events shall not be generated.
- Authorization shall be checked before returning an existing request.
- A new logical submission shall receive a new identifier.

The handling of conflicting payloads using an existing identifier is recorded as a pending policy decision.

**Traceability**

- FR-18.
- FR-20.
- FR-21.
- BR-09.
- BR-34.
- AC-04.
- TC-12.
- TC-13.
- ADR-09.
- ADR-10.

### 4.8 ASM-08: Continuous SLA Hours

**Decision**

SLA durations shall be calculated using continuous calendar hours.

| Priority | Duration |
|---|---:|
| URGENT | 4 hours |
| NORMAL | 24 hours |
| LOW | 72 hours |

Weekends, public holidays, and non-working hours shall not pause the SLA timer.

**Rationale**

The assessment specifies SLA durations but does not define a business-hours calendar.

Continuous elapsed-time calculation provides a clear and reproducible interpretation.

**Traceability**

- FR-19.
- FR-43 to FR-45.
- BR-24 to BR-31.
- AC-03.
- ADR-08.

### 4.9 ASM-09: UTC Timestamp Handling

**Decision**

System timestamps shall be stored and processed using UTC.

The backend shall use a consistent time representation for:

- Request creation.
- SLA deadlines.
- Resolution timestamps.
- Request activity events.
- Overdue evaluation.

**Rationale**

UTC prevents ambiguity caused by local time differences and supports deterministic SLA verification.

UTC-based SLA calculation is an explicit assessment requirement. Applying UTC consistently to other system timestamps is an additional implementation decision.

The frontend may display localized timestamps for usability, provided the underlying UTC values remain unchanged.

**Traceability**

- FR-19.
- FR-30.
- FR-44.
- BR-27.
- AC-03.
- ADR-08.

### 4.10 ASM-10: Progress Tracking

**Decision**

Technician progress updates shall be represented as RequestEvent records.

The required lifecycle shall remain:

```text
NEW → TRIAGED → ASSIGNED → RESOLVED → CLOSED
```

Additional statuses such as IN_PROGRESS or ON_HOLD shall not be introduced.

**Rationale**

The assessment defines a five-state lifecycle while requiring technicians to record progress.

Activity events allow progress information to be maintained without modifying the required lifecycle.

**Traceability**

- FR-28.
- FR-33.
- FR-34.
- BR-13.
- BR-23.
- ADR-07.
- ADR-13.

### 4.11 ASM-11: Technician Reassignment

**Decision**

A Coordinator may reassign a request while its status is ASSIGNED.

The request shall remain in the ASSIGNED state.

**Implications**

- The replacement technician must satisfy the eligibility policy.
- The previous and new technician assignments shall be recorded.
- The previous technician shall lose assignment-based access.
- The reassignment and related event shall be persisted atomically.
- Concurrent conflicting mutations shall be rejected safely.

**Rationale**

Reassignment changes the responsible technician rather than the lifecycle stage.

**Traceability**

- FR-26.
- FR-33.
- FR-34.
- BR-15 to BR-17.
- BR-23.
- ADR-07.
- ADR-10.
- ADR-11.
- ADR-13.

### 4.12 ASM-12: Pre-Assignment Request Corrections

**Assumption**

Intake Staff may correct permitted business fields while a request is in the NEW or TRIAGED status.

Corrections shall not be permitted after technician assignment under the proposed policy.

**Rationale**

The assessment allows Intake Staff to correct permitted fields before assignment but does not provide a complete editable-field list.

**Proposed Editable Fields**

- Service category.
- Request title.
- Request description.
- Priority.
- Service location belonging to the existing customer.

**Protected Fields**

- Request identifier.
- Request reference.
- Client request ID.
- Original creation timestamp.
- Customer association.
- Current lifecycle status.
- Assigned technician.
- Resolution information.
- Activity history.

The SLA deadline shall not be directly editable. It may be recalculated by the backend if the proposed priority correction policy is adopted.

The final field-level policy shall be confirmed during API and permission design.

**Traceability**

- FR-22.
- BR-11.
- BR-12.
- ADR-07.

### 4.13 ASM-13: Staff Account Provisioning

**Decision**

Staff accounts shall be provided through database seed data.

At least one fictional account shall be available for each required role:

- INTAKE_STAFF.
- COORDINATOR.
- TECHNICIAN.

Additional technician accounts may be seeded to demonstrate reassignment and ownership restrictions.

**Rationale**

Public registration and staff account administration are not required for the core assessment workflow.

Seeded accounts reduce development overhead and support repeatable demonstrations.

**Implications**

- Public registration is outside the initial scope.
- Seeded passwords shall be hashed before persistence.
- Sample credentials shall be documented for local demonstration.
- Actual application secrets shall remain outside version control.

**Traceability**

- FR-46.
- FR-47.
- NFR-07.
- NFR-09.
- NFR-12.
- ADR-06.
- ADR-12.

### 4.14 ASM-14: Modular Monolith Architecture

**Decision**

The backend shall follow a modular monolith architecture using NestJS.

The frontend shall be maintained as a separate Next.js application.

All backend business modules shall use a shared PostgreSQL database.

**Rationale**

A modular monolith provides separation of responsibilities without introducing distributed communication and transaction complexity.

This approach is appropriate for the assessment scope and suggested development effort.

**Traceability**

- NFR-06.
- ADR-01.
- ADR-02.
- ADR-03.
- ADR-14.

### 4.15 ASM-15: Local Deployment

**Decision**

The prototype shall support local execution using Docker Compose.

The proposed environment contains:

- Next.js frontend.
- NestJS backend.
- PostgreSQL database.
- Persistent database volume.

**Rationale**

The assessment accepts a locally runnable prototype.

Docker Compose is selected to improve setup reproducibility and simplify independent demonstration.

**Implications**

- Production cloud deployment is not required.
- Database migrations and seed commands shall be documented.
- Environment variable templates shall be provided.
- Fresh environment setup shall be verified before submission.

**Traceability**

- NFR-07.
- NFR-10.
- NFR-12.
- ADR-12.
- ADR-14.

---

## 5. Pending Policy Decisions

The following policies extend the initial assumptions without changing the existing ASM identifiers.

The POL identifiers are introduced to track unresolved implementation details separately.

| ID | Related Assumption | Area | Status |
|---|---|---|---|
| POL-01 | ASM-08, ASM-12 | Priority correction and SLA recalculation | Proposed |
| POL-02 | ASM-07 | Idempotency payload conflicts | Proposed |
| POL-03 | ASM-03, ASM-05 | Inactive customer restrictions | Proposed |
| POL-04 | ASM-12 | Editable request fields | Proposed |
| POL-05 | — | Search fields | Proposed |
| POL-06 | ASM-04 | Phone normalization | Proposed |

### 5.1 POL-01: Priority Correction and SLA Recalculation

If an authorized Intake Staff member changes the priority before assignment, the proposed policy is to recalculate the SLA deadline using the original request creation timestamp.

```text
newDueAt = originalCreatedAt + newPriorityDuration
```

The SLA timer shall not restart from the correction timestamp.

The correction shall be recorded in the request activity history.

This policy requires confirmation during detailed lifecycle design.

### 5.2 POL-02: Idempotency Payload Conflicts

When an existing client request ID is reused with a different logical creation payload, the proposed behavior is to return HTTP 409 Conflict.

The original request shall remain unchanged.

An immutable creation-payload fingerprint may be used to distinguish genuine retries from conflicting identifier reuse.

The comparison shall not rely solely on mutable request fields.

Valid matching retries must continue to return the existing request reference.

### 5.3 POL-03: Inactive Customer Restrictions

The proposed policy is to prevent the creation of new service requests for inactive customers.

Existing service requests and historical records shall remain accessible to authorized staff.

Deactivation shall not automatically delete or cancel existing service requests.

The handling of active requests during customer deactivation shall be confirmed during detailed business rule design.

### 5.4 POL-04: Editable Request Fields

The proposed editable fields are defined under ASM-12.

The final field whitelist shall be enforced by the backend.

Protected technical fields shall not be directly modified through the request correction endpoint.

### 5.5 POL-05: Search Fields

The proposed service queue search shall support:

- Request reference.
- Customer name.
- Request title.
- Service location.

Search results shall remain subject to role-based and ownership-based restrictions.

The final search behavior, including case sensitivity and partial matching, shall be documented during API design.

### 5.6 POL-06: Phone Normalization

The proposed implementation shall normalize supported Sri Lankan telephone numbers into a consistent international representation.

Example fictional formats:

| Input | Proposed Normalized Value |
|---|---|
| 077 123 4567 | +94771234567 |
| 077-123-4567 | +94771234567 |
| +94 77 123 4567 | +94771234567 |
| 0094 77 123 4567 | +94771234567 |

These examples illustrate the intended normalization behavior and do not represent actual customer records.

The exact supported formats and handling of international telephone numbers shall be finalized during implementation.

---

## 6. Architectural Assumptions

The following technical assumptions are documented in `architecture.md`.

They are linked to existing Architecture Decision Records rather than assigned new ASM identifiers.

| Related ADR | Technical Decision |
|---|---|
| ADR-01 | A single modular NestJS backend will be used. |
| ADR-02 | Next.js and NestJS will provide separate presentation and application layers. |
| ADR-03 | PostgreSQL will provide relational data persistence. |
| ADR-04 | Prisma will provide database access and schema migrations. |
| ADR-05 | Frontend and backend communication will use REST and JSON. |
| ADR-06 | JWT, bcrypt, role guards, and ownership checks will enforce access restrictions. |
| ADR-07 | Lifecycle rules will be centralized in reusable policies. |
| ADR-08 | An injected clock will support deterministic SLA verification. |
| ADR-09 | Database uniqueness constraints will prevent duplicate request persistence. |
| ADR-10 | Related database mutations will be executed atomically. |
| ADR-11 | Version-based optimistic concurrency control will protect conflicting mutations. |
| ADR-12 | Docker Compose will support local deployment. |
| ADR-13 | RequestEvent records will maintain chronological activity history. |
| ADR-14 | Frontend, backend, and documentation will share one Git repository. |

These decisions describe the intended implementation and shall be verified during development.

---

## 7. Project Scope Limitations

The following features are intentionally excluded from the initial prototype.

| ID | Limitation | Justification |
|---|---|---|
| LIM-01 | No customer self-service portal | The required workflow focuses on internal staff operations. |
| LIM-02 | No public user registration | Seeded staff accounts are sufficient for role-based demonstration. |
| LIM-03 | No payment processing | Financial transactions are outside the core service request workflow. |
| LIM-04 | No billing or invoicing | Billing functionality is not required by the assessment. |
| LIM-05 | No GPS tracking | Real-time technician location tracking is outside the mandatory scope. |
| LIM-06 | No native mobile application | A responsive web application is sufficient for the prototype. |
| LIM-07 | No email or SMS notifications | External notification services are not required for the core workflow. |
| LIM-08 | No AI chatbot or machine learning functionality | These features do not contribute directly to the mandatory acceptance criteria. |
| LIM-09 | No advanced business analytics | Basic queue information and filtered status counts are prioritized. |
| LIM-10 | No multi-tenant functionality | The prototype represents a single fictional field service company. |
| LIM-11 | No microservices infrastructure | A modular monolith reduces unnecessary complexity. |
| LIM-12 | No production cloud deployment | A locally runnable prototype satisfies the deployment boundary. |

These are deliberate scope exclusions and must not be confused with unfinished mandatory requirements.

---

## 8. Anticipated Technical Limitations

The following limitations are associated with the proposed architecture.

They are anticipated design trade-offs rather than verified implementation defects.

| ID | Limitation | Impact | Proposed Mitigation |
|---|---|---|---|
| LIM-13 | Access tokens are maintained in frontend memory. | Refreshing the browser may require reauthentication. | Provide a clear login flow and short-lived access tokens. |
| LIM-14 | No persistent refresh-token sessions. | Users must authenticate again when an access token expires. | Handle authentication expiry consistently. |
| LIM-15 | Technician eligibility is based on active status and role. | Workload and specialization are not considered. | Document the eligibility policy clearly. |
| LIM-16 | SLA calculations do not use a business-hours calendar. | Weekends and holidays count toward deadlines. | Apply continuous-hour calculations consistently. |
| LIM-17 | Phone normalization initially focuses on supported Sri Lankan formats. | Some international formats may require additional handling. | Document supported formats and reject unsupported input clearly. |
| LIM-18 | Customer hard deletion is unavailable. | Incorrect customer records cannot be permanently removed through the application. | Support customer deactivation and permitted corrections. |
| LIM-19 | The backend uses a single deployment unit. | Modules cannot be deployed independently. | Maintain clear module boundaries. |
| LIM-20 | No production-scale performance guarantees. | High-volume production workloads remain unverified. | Use pagination, appropriate indexes, and efficient queries. |
| LIM-21 | Local execution depends on the documented runtime environment. | Missing prerequisites may prevent startup. | Provide dependency versions and reproducible setup instructions. |
| LIM-22 | No advanced production monitoring infrastructure. | Operational visibility is limited to implemented application logs and error handling. | Provide understandable errors and useful diagnostic logs without exposing secrets. |

---

## 9. Data and Demonstration Limitations

### 9.1 Fictional Data

All demonstration data shall be fictional.

The system shall not use:

- Real customer records.
- Actual client service history.
- Private organizational information.
- Real production credentials.

### 9.2 Seed Data Coverage

Seed data shall be designed to demonstrate:

- Multiple customers.
- Multiple service locations.
- All required staff roles.
- All three service request priorities.
- SLA boundary conditions.
- An already closed request.
- Technician reassignment.
- Idempotent request submission.

Seed fixtures represent controlled demonstration scenarios rather than a production dataset.

### 9.3 Controlled Clock

A controlled clock shall be available for deterministic SLA testing and local demonstration.

This mechanism shall not be exposed as an unrestricted production API.

Normal application execution shall use the system clock.

### 9.4 Environment Reset

The project shall provide a repeatable demonstration reset procedure.

Any destructive reset command shall be clearly identified and restricted to the intended local or test database.

The exact commands shall be documented after implementation and verification.

---

## 10. Security Boundaries

The prototype shall implement the security controls necessary to enforce the assessment requirements.

The selected security scope includes:

- Staff authentication.
- Password hashing.
- JWT validation.
- Role-based authorization.
- Technician ownership validation.
- Backend input validation.
- Database integrity constraints.
- Safe transaction handling.
- Environment-based secret management.

The prototype shall not be presented as a fully audited production security solution.

Advanced capabilities outside the initial scope include:

- Multi-factor authentication.
- Enterprise single sign-on.
- Automated password recovery.
- Persistent refresh-token rotation.
- Formal penetration testing.
- Production security certification.

These exclusions do not reduce the requirement to enforce all mandatory access restrictions.

---

## 11. Concurrency and Consistency Boundaries

The architecture proposes database uniqueness constraints, atomic transactions, and optimistic concurrency control.

These mechanisms are intended to protect:

- Concurrent duplicate request creation.
- Conflicting lifecycle transitions.
- Technician reassignment during another request mutation.
- Request and activity event consistency.
- Rejected operations that must leave no partial changes.

The effectiveness of these mechanisms must be demonstrated through actual integration and concurrency tests.

Architecture diagrams and proposed implementation mechanisms alone do not establish concurrency correctness.

The prototype does not claim verified behavior under production-scale traffic or distributed multi-region workloads.

---

## 12. Risk Register

| ID | Risk | Impact | Proposed Mitigation |
|---|---|---|---|
| RSK-01 | Limited development timeframe | Incomplete mandatory features | Prioritize the core workflow and acceptance criteria. |
| RSK-02 | Incorrect interpretation of unspecified policies | Inconsistent business behavior | Document assumptions and confirm them before implementation. |
| RSK-03 | Duplicate concurrent submissions | Multiple request records | Enforce database uniqueness and transaction-safe retry handling. |
| RSK-04 | Incorrect customer-location association | Invalid service requests | Apply backend validation and database relationship constraints. |
| RSK-05 | Unauthorized technician access | Exposure of restricted information | Enforce role and ownership checks. |
| RSK-06 | Incorrect SLA boundary calculations | Incorrect overdue classification | Use an injected clock and deterministic tests. |
| RSK-07 | Partial database changes | Inconsistent request history | Use atomic database transactions. |
| RSK-08 | Conflicting request mutations | Invalid lifecycle states | Apply version-based conditional updates. |
| RSK-09 | Environment configuration differences | Failed independent demonstration | Provide Docker configuration and verified setup instructions. |
| RSK-10 | Unverified AI-generated code | Functional or security defects | Review generated code and execute relevant tests. |
| RSK-11 | Excessive optional features | Reduced time for mandatory requirements | Maintain the documented project scope. |
| RSK-12 | Inaccurate documentation | Mismatch between documented and actual behavior | Update documentation after implementation and verification. |

---

## 13. Current Implementation and Verification Status

At the time of preparing this document, the project is in the initial design stage.

| Area | Current Status |
|---|---|
| Requirements Analysis | Drafted |
| System Architecture Design | Drafted |
| Initial Project Folder Structure | Created |
| Requirements Documentation | Prepared |
| Architecture Documentation | Prepared |
| Database Design | Pending |
| Detailed Permission Matrix | Pending |
| API Design | Pending |
| Framework Initialization | Pending |
| Backend Development | Pending |
| Frontend Development | Pending |
| Database Migrations | Pending |
| Seed Data Implementation | Pending |
| Docker Configuration | Pending |
| Automated Testing | Not Executed |
| Manual Verification | Not Executed |
| Concurrency Verification | Not Executed |
| Final Demonstration | Pending |

The assumptions and limitations recorded in this document describe the current design baseline.

They do not establish that the corresponding functionality has been implemented or verified.

---

## 14. Known Issues and Incomplete Features

### 14.1 Current Known Issues

No implementation defects have been identified at this stage because application development and testing have not yet been performed.

This statement must not be interpreted as confirmation that the application is defect-free.

### 14.2 Known Issue Register

The following register shall be updated when implementation defects are identified.

| Issue ID | Description | Related Requirement | Severity | Status | Workaround |
|---|---|---|---|---|---|
| — | No implementation issues recorded yet. | — | — | Not Evaluated | — |

### 14.3 Incomplete Feature Register

Mandatory requirements that remain incomplete at the time of submission shall be recorded using the following structure.

| Feature ID | Description | Related Requirement | Completion Status | Impact |
|---|---|---|---|---|
| — | Implementation has not started. | — | Pending | Not yet evaluated |

The register shall be revised before final submission to identify specific unfinished functionality, if any.

### 14.4 Failed Test Reporting

Failed tests shall be recorded in `test-evidence.md`.

Each failed test shall include:

- Test identifier.
- Related requirement.
- Expected result.
- Actual result.
- Identified cause, where known.
- Current resolution status.
- Relevant limitation or workaround.

Failed tests shall not be omitted or incorrectly marked as passed.

---

## 15. Assumption Change Management

Assumptions may be revised when:

- A conflict with an explicit assessment requirement is identified.
- Detailed database or API design reveals an implementation issue.
- Testing identifies incorrect behavior.
- A proposed solution introduces unnecessary complexity.
- A simpler approach satisfies the same mandatory requirement.

Changes shall preserve existing assumption identifiers.

The following information shall be recorded for each significant change:

| Field | Description |
|---|---|
| Change ID | Unique change identifier |
| Related Assumption | Existing ASM identifier |
| Previous Decision | Original assumption or policy |
| Revised Decision | Updated assumption or policy |
| Reason | Justification for the change |
| Affected Requirements | Related FR, BR, NFR, or AC identifiers |
| Affected Documents | Documentation requiring updates |
| Verification | Relevant test or review evidence |

Any revised assumption shall remain consistent with the mandatory assessment requirements.

---

## 16. Final Submission Review Checklist

Before submission, the following items shall be reviewed:

- [ ] All mandatory assessment requirements have been reviewed.
- [ ] Assumptions remain consistent with the original assessment brief.
- [ ] Pending policy decisions have been resolved or explicitly documented.
- [ ] Architecture decisions match the actual implementation.
- [ ] The permission matrix matches backend authorization behavior.
- [ ] SLA calculations have been verified at the required boundaries.
- [ ] Idempotency has been verified through repeated and concurrent submissions.
- [ ] Rejected mutations have been checked for partial database changes.
- [ ] Known implementation defects have been documented.
- [ ] Incomplete mandatory features have been disclosed.
- [ ] Failed and unexecuted tests have been identified.
- [ ] Actual setup and reset commands have been verified.
- [ ] Fictional demonstration data has been used.
- [ ] Application secrets have been excluded from version control.
- [ ] AI and tool assistance has been disclosed.
- [ ] Documentation reflects the final implemented application.

Checklist items shall only be marked as completed after the corresponding review or verification has been performed.

---

## 17. Reference

Neirah Tech Solution. *Customer and Service Request Management: Candidate Task Brief, SE-03 / Software Engineering*. Technical Recruitment Assessment, Sections 1–12, pp. 1–4.

Source document:

`SE-03_customer_and_service_request_management.pdf`

Related internal documents:

- `requirements.md`, Version 1.0.
- `architecture.md`, Version 1.0.

---

## 18. Revision History

| Version | Date | Description |
|---|---|---|
| 1.0 | 22 December 2026 | Initial assumptions, scope limitations, anticipated technical limitations, and risk register. |

---

**End of Document**