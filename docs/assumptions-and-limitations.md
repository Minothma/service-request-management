# ServiceDesk — Assumptions and Limitations

| Document information | Details |
|---|---|
| Assessment | SE-03 / Software Engineering, Neirah Tech Solution |
| Prepared for | Minothma Sithumini |
| Version | 1.1 |
| Date | 25 December 2026 |
| Status | Implementation-aligned assumptions and known limitations |

The assessment calls for a locally runnable prototype for internal staff and technicians. The following assumptions address details that are not explicitly specified in the assessment brief. They are design choices, not additional assessment requirements. Original ASM, POL, LIM and RSK identifiers are maintained for traceability.

## 1. Implemented assumptions

| ID | Area | Decision and rationale |
|---|---|---|
| ASM-01 | Authentication | JWT-based staff login identifies the actor for authorization and activity history. Passwords are hashed; authentication is enforced in the API. |
| ASM-02 | Technician eligibility | Active users with TECHNICIAN role are eligible. No skill matching, shift or workload optimizer is required. |
| ASM-03 | Customer status | ACTIVE and INACTIVE supported. Inactive customers cannot receive new requests or new locations; historical data is retained. |
| ASM-04 | Duplicate contacts | Normalized phone/email matches produce warnings, not a blanket rejection, because contact details can legitimately be shared. |
| ASM-05 | Customer deletion | Customer hard deletion is not exposed; users can correct permitted data or deactivate a customer. |
| ASM-06 | References | Human-readable CUS-000001 and REQ-000001 formats use database-backed reference generation and uniqueness. Sequence gaps are acceptable. |
| ASM-07 | Client request ID | Client-generated UUID is unique. The same actor and original canonical creation payload can obtain an idempotent replay. Conflicts are rejected. |
| ASM-08 | SLA duration | Continuous calendar hours: URGENT 4, NORMAL 24, LOW 72; holidays and weekends are not excluded. |
| ASM-09 | Time storage | UTC timestamps are used for persistence, deadlines and event history. |
| ASM-10 | Progress tracking | Non-empty progress notes are stored as request events; progress does not introduce another lifecycle status. |
| ASM-11 | Reassignment | Coordinator may reassign an ASSIGNED request to another eligible technician; ownership changes and an event records both technicians. |
| ASM-12 | Request corrections | Intake Staff may correct category, title, description and priority only in NEW or TRIAGED; associations and historical identifiers are protected. |
| ASM-13 | User provisioning | Fictional staff are created through the seed; no public signup or administrator account-management UI. |
| ASM-14 | Backend architecture | Modular NestJS monolith with PostgreSQL and separate Next.js frontend; no unnecessary distributed infrastructure. |
| ASM-15 | Deployment | Local assessment environment with PostgreSQL in Docker Compose and local frontend/backend Node.js processes. |

## 2. Finalized policies

| ID | Related assumption | Implemented behavior |
|---|---|---|
| POL-01 | ASM-08, ASM-12 | A priority correction calculates dueAt from the original createdAt, not the time of correction. |
| POL-02 | ASM-07 | Same client request ID and same actor/payload returns the existing request; changed payload or different actor produces a conflict without creating another record. |
| POL-03 | ASM-03, ASM-05 | Reject requests and new locations for inactive customers; preserve existing history. |
| POL-04 | ASM-12 | Only category/title/description/priority can be corrected; neither customer nor service-location ownership changes. |
| POL-05 | Queue search | Search request reference, title, customer and service location information. Apply role scope, filters and pagination consistently. |
| POL-06 | ASM-04 | Normalize validated phone numbers using libphonenumber-js with Sri Lanka as the default region for national numbers; store a consistent international representation. Unsupported or invalid inputs are rejected. |

At exactly the SLA deadline an open request is due, but is not overdue. RESOLVED and CLOSED requests never appear as overdue open work. Closure is only allowed from RESOLVED by a coordinator with required resolution information and a non-empty closure note. CLOSED is terminal.

The authoritative operation rules appear in [Lifecycle Rules](lifecycle-rules.md), [Permission Matrix](permission-matrix.md) and [API Documentation](api-documentation.md).

## 3. Scope exclusions

| ID | Excluded capability | Reason |
|---|---|---|
| LIM-01 | Customer self-service portal | Internal role-based workflow is the mandatory scope. |
| LIM-02 | Public user registration | Fictional seeded staff accounts are sufficient. |
| LIM-03 | Payment processing | Outside service request workflow. |
| LIM-04 | Billing or invoicing | Not required. |
| LIM-05 | GPS tracking | No real-time technician location requirement. |
| LIM-06 | Native mobile application | Browser-based workflow is sufficient. |
| LIM-07 | Email or SMS notifications | External integrations are outside scope. |
| LIM-08 | AI chatbot or machine learning | No requirement for AI features in the application. |
| LIM-09 | Advanced business analytics | Queue and matching status counts are prioritized. |
| LIM-10 | Multi-tenancy | One fictional service company. |
| LIM-11 | Microservices infrastructure | Modular monolith is simpler and meets scope. |
| LIM-12 | Production cloud deployment | Local execution is sufficient. |

## 4. Technical and operational limitations

| ID | Limitation | Impact / mitigation |
|---|---|---|
| LIM-13 | JWT stored in an HTTP-only session cookie; access token lifetime is 15 minutes | A user signs in again when expired; token is not stored in browser local storage. |
| LIM-14 | No refresh-token infrastructure | No long-lived session renewal; authenticate again. |
| LIM-15 | Simple technician eligibility | No skills, shift or capacity optimization. |
| LIM-16 | Continuous SLA hours | No business-hours or holiday calendar. |
| LIM-17 | Supported phone formats only | Sri Lanka is the default national region; not every international format has been tested independently. |
| LIM-18 | No customer hard deletion | Deactivate incorrect or inactive customer records instead. |
| LIM-19 | Single backend deployment unit | Modules cannot scale independently; responsibilities are separated inside the monolith. |
| LIM-20 | No production-scale performance guarantee | Pagination and indexes support the prototype; no comprehensive load tests. |
| LIM-21 | Local environment prerequisites | Correct Node.js, dependencies, Docker, environment configuration and database migrations are required. Candidate-executed fresh checkout verification passed using an isolated database. |
| LIM-22 | Limited operational monitoring | No advanced production observability or alerting stack. |
| LIM-23 | Browser client IDs are not persisted across full reloads | Backend idempotency works when the original client ID is resubmitted. |
| LIM-24 | No comprehensive security, accessibility or cross-browser test suite | The recorded functional and code-quality checks do not establish production readiness. |
| LIM-25 | Remaining development dependency advisories | Full backend npm audit reported 19 moderate toolchain findings; the production dependency audits for backend and frontend reported zero findings. This is not a blanket security guarantee. |
| LIM-26 | Runtime warnings in E2E | Node VM Modules experimental warning and PostgreSQL driver query deprecation warning were observed; all recorded tests passed. |

## 5. Test data, reset and security boundaries

The seed creates three fictional customers, including one with two locations, four fictional users, four locations, seven contacts, four requests and eleven request events in a freshly initialized database. It provides all priority levels and deadline-boundary cases, including a closed request. Prior exploratory runs can add records. The seed uses a fixed reference instant of 2026-01-15T12:00:00.000Z; the controllable clock supports deterministic SLA assertions. This clock is not allowed in production.

The normal local database is servicedesk; tests use the separate servicedesk_test database. Follow [README setup and test instructions](../README.md). A volume reset is destructive and must be used only for a disposable environment. Do not reset working demonstration evidence unintentionally.

No real customer information is required or intended for submission. Any personal information entered during exploratory local testing must be excluded from recordings, screenshots and data exports. Keep actual .env files, JWT signing secrets and database passwords out of Git. Example configuration contains placeholders and fictional demo credentials. The application is not intended for production operation without further security and operational controls.

## 6. Risk register

| ID | Risk | Implemented mitigation or outstanding check |
|---|---|---|
| RSK-01 | Limited timeframe | Prioritized mandatory workflow and acceptance tests over optional features. |
| RSK-02 | Ambiguous business policies | Documented ASM/POL decisions and reconciled them with implementation. |
| RSK-03 | Duplicate concurrent submission | Unique client IDs and transactional replay logic; AC04-02 passed. |
| RSK-04 | Cross-customer association | Service ownership checks plus composite foreign key; AC01-02 passed. |
| RSK-05 | Unauthorized technician access | JWT, roles and ownership restrictions; tested reassignment/access scenarios. |
| RSK-06 | Incorrect SLA boundaries | Injected clock plus automated before/equal/after verification. |
| RSK-07 | Partial database changes | Transactional request/event updates; tested business rejection paths; dedicated failure injection remains NOT RUN. |
| RSK-08 | Conflicting request mutations | Optimistic version checks; dedicated conflicting-update test remains NOT RUN. |
| RSK-09 | Environment differences | Lockfiles, example configurations and setup instructions; fresh-clone installation and browser smoke checks passed. |
| RSK-10 | Unverified AI suggestions | Candidate-executed builds, tests, manual and SQL checks; residual risks and unfinished tests disclosed. |
| RSK-11 | Scope creep | Excluded unrelated features; focused on mandatory criteria. |
| RSK-12 | Documentation inconsistency | Final docs synchronized against recorded implementation and verification; review before submission. |

## 7. Implementation and verification status

As of 25 December 2026, the requirements, architecture, database schema/migrations/seed, backend and frontend core workflow, Docker configuration and supporting documentation are available in the project repository. Local development validation and manual workflow verification have been recorded.

| Verification area | Recorded status |
|---|---|
| Unit tests | 20 passed |
| End-to-end API and database tests | 11 passed, covering AC-01 through AC-04 |
| Manual UI and SQL workflow | Recorded: customer/location management, complete request lifecycle, reassignment, technician view and event history |
| Concurrent creation | AC04-02 passed |
| Backend/frontend builds, TypeScript and lint | Recorded successful |
| Production dependency audit | Recorded zero findings for both applications |
| Full backend dependency audit | 19 moderate findings |
| Fresh checkout | PASS - candidate-executed verification |
| 3–5 minute demonstration recording | Not yet completed |

A passed test confirms the tested scenario, not every possible edge case. [Test Evidence](test-evidence.md) and [Requirement-to-Test Mapping](requirement-test-mapping.md) are the authoritative source for actual test results. No test is marked passed merely because an implementation mechanism exists.

## 8. Remaining work and known verification gaps

- TC-17: no dedicated injected database-failure test.
- TC-20: no separate deletion-attempt test; customer deletion is not exposed and manual preservation evidence is partial.
- TC-21: no dedicated conflicting concurrent lifecycle mutation test.
- Token expiry and inactive-account authentication are not independently tested in the recorded automated suite.
- No exhaustive performance, penetration, accessibility or cross-browser testing.
- Development-toolchain audit findings and runtime warnings remain disclosed.
- Capture a fictional-data-only demonstration before submission.

No mandatory acceptance criterion failed in the recorded suite. That does not establish that the system is defect-free or ready for production.

## 9. Change management and final review

Update the relevant requirement, business rule, policy, API contract and test evidence when a decision changes. Do not report an unexecuted test as passed. Prior to submission, verify the assessment repository is accessible to the reviewer, no actual credentials or personal data are included, diagrams and README render, and the recorded demonstration shows the main workflow and at least one rejected operation.

## 10. Revision history

| Version | Date | Description |
|---|---|---|
| 1.0 | 22 December 2026 | Initial assumptions, risks and limitations from assessment interpretation. |
| 1.1 | 25 December 2026 | Reconciled assumptions, implementation policies, actual verification status and known limitations. |

Reference: Neirah Tech Solution, *Customer and Service Request Management*, SE-03 / Software Engineering Candidate Task Brief, Sections 1–12. See [Requirements](requirements.md), [Architecture](architecture.md), [Test Evidence](test-evidence.md) and [AI Assistance](ai-assistance.md).
