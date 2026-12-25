# ServiceDesk — System Architecture

| Document information | Details |
|---|---|
| Assessment | SE-03 / Software Engineering, Neirah Tech Solution |
| Prepared for | Minothma Sithumini |
| Version | 1.1 |
| Date | 25 December 2026 |
| Status | Implemented architecture and verification boundaries |

This revision consolidates the original proposed architecture (22 December 2026) into an implementation-oriented reference. The original ADR and requirement identifiers are retained. Detailed historical design proposals remain in Git history; current API contracts, permissions and lifecycle rules are in their dedicated documents.

## 1. Objectives and architectural style

ServiceDesk supports an internal service desk workflow: customer registration and location management, request intake, triage, assignment, reassignment, progress, resolution, closure and SLA monitoring. The system prioritizes a complete, locally runnable core workflow, testable business rules and data integrity.

The backend is a **modular monolith**: one NestJS application with clear domain boundaries and a single PostgreSQL database. A separate Next.js frontend provides role-specific workspaces and a server-side API proxy. Independent microservices, message brokers and cloud infrastructure are unnecessary for this single-company assessment prototype. Direct transactions simplify consistency between requests and their event history.

## 2. Technology stack

| Layer | Implemented technology |
|---|---|
| Frontend | Next.js 16.5.3, React 19.3.1, TypeScript |
| UI | Tailwind CSS 4.3.3 and Lucide icons |
| Backend | NestJS 11, TypeScript |
| Database access | Prisma 7.10.1 with PostgreSQL adapter |
| Database | PostgreSQL 16 |
| Authentication | JWT (HS256), bcryptjs, Passport |
| Validation | class-validator, class-transformer, libphonenumber-js |
| Testing | Jest, Supertest |
| Infrastructure | Docker Compose for PostgreSQL; local Node.js processes |
| Documentation | Markdown and Mermaid |
| Version control | Git / GitHub |

Node.js 22.16.0, npm 10.9.2 and NestJS CLI 11.0.24 were used in the recorded development environment. Exact versions are tracked in the lockfiles. Interactive Swagger and shadcn/ui were considered in the initial design but were not integrated; the REST contract is documented in [API Documentation](api-documentation.md).

## 3. System context and component architecture

```mermaid
flowchart LR
    U[Internal staff and technicians] -->|Browser| UI[Next.js role-based UI]
    UI -->|Same-origin requests| BFF[Next.js session and API proxy]
    BFF -->|REST and bearer JWT| API[NestJS controllers]
    API --> G[JWT and role guards]
    G --> C[Customers module]
    G --> R[Requests module]
    G --> US[Users module]
    API --> AU[Authentication module]
    R --> CLK[ClockService]
    C --> P[PrismaService]
    R --> P
    US --> P
    AU --> P
    P --> DB[(PostgreSQL 16)]
```

- Presentation: browser pages display API data, validate forms for usability, and expose actions appropriate to the authenticated role.
- Server-side frontend: session and proxy routes communicate with the backend; authentication tokens are held in an HTTP-only cookie rather than browser local storage.
- Application: controllers define endpoints and DTOs. Guards enforce authentication and roles. Services enforce ownership, state transition and data rules.
- Persistence: Prisma and PostgreSQL enforce transactions, relationships, uniqueness and constraints. The database is not accessed directly from the browser.

## 4. Backend modules and responsibilities

The module identifiers derive from the original design. Contacts, locations, SLA and event-history responsibilities are implemented within the indicated modules rather than as standalone NestJS modules.

| Design ID | Responsibility | Actual implementation |
|---|---|---|
| MOD-01 | Authentication | AuthModule: login, JWT issuance, JWT strategy, global authentication and role guards |
| MOD-02 | Staff lookup | UsersModule: eligible technician lookup for coordinators |
| MOD-03 | Customer management | CustomersModule: register, search, view, update, activate/deactivate customers |
| MOD-04 | Contacts | CustomersModule: contact normalization, primary contact and duplicate detection |
| MOD-05 | Service locations | CustomersModule: customer-owned location creation and listing |
| MOD-06 | Request workflow | RequestsModule: creation, corrections, lifecycle, progress, request detail and queue |
| MOD-07 | Activity history | RequestsModule: transactional RequestEvent records and history retrieval |
| MOD-08 | SLA | RequestsModule utilities: deadline calculation, overdue evaluation |
| MOD-09 | Time abstraction | common/clock: ClockModule and ClockService |
| Shared | Database | DatabaseModule and PrismaService: connection lifecycle and persistence |

```mermaid
flowchart TD
    CTRL[RequestsController] --> CREATE[RequestsService]
    CTRL --> LIFE[RequestLifecycleService]
    CTRL --> QUEUE[RequestQueueService]
    CREATE --> DB[PrismaService]
    LIFE --> DB
    QUEUE --> DB
    CREATE --> CLOCK[ClockService]
    LIFE --> CLOCK
    QUEUE --> CLOCK
    CREATE --> FP[Creation fingerprint utility]
    CREATE --> SLA[SLA utilities]
    LIFE --> SLA
    QUEUE --> SLA
```

The request services separate creation, lifecycle mutations and queue reads. Business rules are implemented server-side and are not dependent on which frontend controls happen to be visible.

## 5. Authentication and authorization

Staff accounts are seeded. Passwords are hashed; login creates a short-lived JWT (900 seconds) using a unique 64-character hexadecimal secret. Authentication checks the token and active user identity; roles and technician ownership are enforced at the API. The frontend proxy forwards the token as a bearer credential instead of exposing it to browser JavaScript. The session cookie is HTTP-only, SameSite=Lax and Secure in production. State-changing frontend proxy operations are subject to same-origin checks.

The backend uses a global ValidationPipe with whitelist, forbidNonWhitelisted and transform. DTO constraints, UUID parsing, service checks and database constraints provide layered validation. Errors return meaningful HTTP statuses without showing database internals to the user.

| Role | Main permissions |
|---|---|
| Intake Staff | Customer registration/updates and locations; create, correct and triage requests |
| Coordinator | Read customers and requests; list eligible technicians; assign/reassign; close resolved requests |
| Technician | View only currently assigned work; record progress and resolve own assigned requests |

A reassigned technician loses access to the request. A technician filter never broadens their ownership scope. Role checks in UI improve usability but are not the security boundary. See [Permission Matrix](permission-matrix.md) for operation-level rules. No public signup, refresh-token infrastructure or comprehensive production security hardening is included.

## 6. Customer registration and ownership

The customer service normalizes contact details, using a consistent email representation and valid international phone format (Sri Lanka is the default region for national inputs). Duplicate contact information is a warning, not a uniqueness restriction on legitimately shared contact details. Primary contact creation and the customer are related records.

A customer may have many service locations. Requests must reference a service location belonging to the selected active customer. A backend ownership check rejects invalid associations; the composite customer/location foreign key additionally protects persisted relationships. Inactive customers cannot receive new requests or new locations. Existing records and event history remain available; hard deletion is not exposed.

## 7. Request creation and idempotency

```mermaid
sequenceDiagram
    actor I as Intake Staff
    participant UI as Next.js
    participant API as RequestsService
    participant DB as PostgreSQL
    I->>UI: Complete request form
    UI->>API: POST /requests with clientRequestId
    API->>API: Validate DTO, role and creation fingerprint
    API->>DB: Look up existing clientRequestId
    alt Existing identical submission by same actor
        DB-->>API: Original request
        API-->>UI: 200 replayed true
    else Existing conflicting submission
        API-->>UI: 409 Conflict
    else New submission
        API->>DB: Transaction: validate customer/location, insert request and CREATED event
        DB-->>API: Commit (unique references and client IDs)
        API-->>UI: 201 replayed false
    end
    UI-->>I: Show reference or meaningful error
```

The request includes clientRequestId, customerId, serviceLocationId, category, title, description and priority. The backend generates a creation fingerprint from canonical payload data and verifies the original actor for replays. Customer/request references use database sequences and uniqueness. The original request and CREATED event are written in one transaction.

If two independent submissions race, the unique client ID is the final protection; the duplicate-key path reevaluates the existing record and returns a replay or conflict as appropriate. Corrections do not alter the original creation fingerprint. Idempotency applies when the same client ID is reused; browser IDs are not persisted across a full reload.

## 8. Request lifecycle and activity history

```mermaid
stateDiagram-v2
    [*] --> NEW: Intake creates
    NEW --> TRIAGED: Intake triages
    TRIAGED --> ASSIGNED: Coordinator assigns
    ASSIGNED --> ASSIGNED: Reassign or progress
    ASSIGNED --> RESOLVED: Assigned technician resolves
    RESOLVED --> CLOSED: Coordinator closes
    CLOSED --> [*]
```

Intake Staff may correct category, title, description and priority in NEW or TRIAGED. Customer, service location, creation timestamp, identifiers and history cannot be corrected through this endpoint. Priority changes recalculate dueAt from the original createdAt. A coordinator assigns an active technician and may reassign in ASSIGNED. Only the current technician may record non-empty progress notes or resolve with non-empty resolution notes. Closure requires a resolved request, valid resolution information and a coordinator's closure note.

Successful mutations increment the request version and write a RequestEvent with a sequence, actor, event type, timestamp, relevant status and assignment information, and applicable notes/metadata. History is ordered by sequence, not timestamp alone. Version-based conditional updates prevent stale mutations; request and event persistence are atomic. Dedicated conflicting-update and injected transaction-failure tests remain outstanding. The concurrent creation acceptance test has passed.

## 9. SLA and queue architecture

| Priority | Deadline from original creation |
|---|---:|
| URGENT | 4 hours |
| NORMAL | 24 hours |
| LOW | 72 hours |

The SLA uses continuous UTC hours. A request is overdue only when its status is not RESOLVED or CLOSED and now is strictly later than dueAt. At equality it is due, not overdue.

ClockService returns real system time by default. DEMO_CLOCK_ISO enables a fixed UTC time outside production; the test suite controls time via the injected clock. This makes the before/equal/after deadline cases reproducible without waiting or changing machine time. Time is evaluated consistently within queue queries.

The queue supports search, priority/status/overdue and technician filters, pagination, deadline indicators and role-scoped results. The queue response includes data, pagination, statusCounts and asOf. Results and counts use the same matching filter set and status counts describe the matching set rather than only the displayed page. As documented in the test evidence, filtered count checks are manual; the E2E SLA suite verifies matching records and pagination totals.

## 10. Relational data and API contract

The six persisted entities are Customer, Contact, ServiceLocation, User, Request and RequestEvent. PostgreSQL uses UUID identities, unique human-readable references, unique client request IDs, status/priority enums, timestamp fields, version numbers, foreign keys and supporting indexes. The migration history includes custom business constraints and reference sequences. See [Database Design](database-design.md) and [ER Diagram](er-diagram.md) for the physical data model.

| Method | Endpoint group | Purpose |
|---|---|---|
| GET | / | API smoke check |
| POST, GET | /auth/login, /auth/me | Authenticate and retrieve identity |
| GET | /users/technicians | Eligible technicians |
| POST, GET, PATCH | /customers and /customers/:id | Customer management |
| POST | /customers/check-duplicates | Contact warning check |
| POST, GET | /customers/:id/locations | Customer locations |
| POST, GET | /requests | Idempotent creation and filtered queue |
| GET, PATCH | /requests/:id | Details/history and permitted correction |
| PATCH | /requests/:id/status | Triage, assignment/reassignment, resolution and closure |
| POST | /requests/:id/progress | Assigned technician's progress |

The API distinguishes 201 creation, 200 successful reads/mutations or idempotent replay, 400 validation failures, 401 missing/invalid credentials, 403 forbidden actions, 404 missing resources and 409 conflicts. Exact request/response shapes and constraints are in [API Documentation](api-documentation.md); illustrative examples are not a substitute for the actual API implementation.

## 11. Frontend implementation

Next.js App Router pages use common workspace navigation and role-specific controls. The frontend session handler manages sign-in, session lookup and sign-out. The backend proxy provides a same-origin interface to authorized backend operations.

| Actual frontend route | Function |
|---|---|
| / | Sign-in |
| /dashboard | Service request queue or technician's My work |
| /dashboard/customers | Customer list |
| /dashboard/customers/[id] | Customer details, contacts, locations and corrections |
| /dashboard/requests/new | Intake request form |
| /dashboard/requests/[id] | Request details, allowed actions and event history |
| /api/session | Server-side session endpoint |
| /api/backend/[...path] | Backend API proxy |

The interface shows validation feedback, filtered counts, loading and empty states, errors and success feedback. It does not expose technician actions to incompatible roles. Backend checks still apply to all directly submitted requests.

## 12. Repository and local deployment

```text
service-request-management/
  backend/
    prisma/schema.prisma
    prisma/migrations/
    prisma/seed.ts
    prisma7.config.ts
    src/app.module.ts
    src/main.ts
    src/common/clock/
    src/database/
    src/modules/auth/
    src/modules/customers/
    src/modules/users/
    src/modules/requests/
    test/
  frontend/
    src/app/
    src/components/
    public/
  docs/
  docker-compose.yml
  .env.example
  README.md
```

PostgreSQL runs in Docker Compose (default host binding 127.0.0.1:5433 mapped to container port 5432); backend and frontend run locally on ports 4000 and 3001. A named volume preserves database state. Backend database URL, JWT secret, demo seed password and optional clock are supplied through the local environment; frontend BACKEND_URL and APP_ORIGIN are configured separately. Secret-bearing environment files are excluded from Git. The [main README](../README.md) documents setup, migrations, fixtures, test database setup and reset instructions. The test database is separate from the demonstration database.

## 13. Verification architecture and status

| Level | Recorded evidence |
|---|---|
| Unit | 19 SLA tests plus app smoke unit test = 20 passed |
| API/database E2E | 11 tests passed, including all four mandatory acceptance criteria |
| Manual | Customer, location, request workflow, queue and role-specific UI checks; SQL event inspection |
| Build/quality | Backend and frontend builds, TypeScript checks and lint succeeded in the recorded environment |
| Dependency review | npm audit --omit=dev reported zero findings for both applications after targeted backend overrides |

The E2E tests use a dedicated PostgreSQL database, real app routes and database assertions. Tests cover invalid cross-customer associations, role/lifecycle enforcement, deterministic deadlines and concurrent idempotent creation. Dedicated failure injection, conflicting lifecycle updates, token expiration and inactive-account authentication are not independently verified. Full backend audit retains 19 moderate development-toolchain findings; Node VM Modules and PostgreSQL driver warnings were observed. Fresh checkout installation, isolated database migration, builds and browser smoke checks passed. The final video remains pending. See [Test Evidence](test-evidence.md) and [Requirement-to-Test Mapping](requirement-test-mapping.md).

## 14. Architecture decision records

| ID | Decision | Rationale and trade-off |
|---|---|---|
| ADR-01 | Modular monolith | Clear boundaries with simple local deployment and atomic transactions; no independent module deployments. |
| ADR-02 | Next.js and NestJS | TypeScript across both layers; separate frontend/backend runtime and build. |
| ADR-03 | PostgreSQL | Relational ownership, transactions, constraints and indexing. |
| ADR-04 | Prisma ORM | Typed data access and reproducible migrations; custom SQL migrations cover specialized constraints. |
| ADR-05 | REST API | Straightforward explicit operation contracts and Supertest integration. |
| ADR-06 | JWT and RBAC | Staff authentication plus role/ownership checks; short sessions without refresh tokens. |
| ADR-07 | Centralized lifecycle policy | Consistent allowed transitions and mandatory evidence across API callers. |
| ADR-08 | Injected clock | Deterministic SLA boundary tests; fixed clock forbidden in production. |
| ADR-09 | Database-level unique constraints | Reliable idempotency even with concurrent requests. |
| ADR-10 | Atomic transactions | Request mutations and event history remain consistent. |
| ADR-11 | Optimistic concurrency control | Reject stale lifecycle mutations instead of last-write-wins; conflict testing remains limited. |
| ADR-12 | Docker Compose | Repeatable local PostgreSQL setup; developer installs Node.js dependencies. |
| ADR-13 | RequestEvent activity history | Auditable chronological record independent of current request status. |
| ADR-14 | Single Git repository | Frontend, backend, migrations and docs versioned together. |

## 15. Requirement-to-architecture mapping

| Requirement | Component | ADR |
|---|---|---|
| FR-01 to FR-09 | CustomersModule: customer and contact management | ADR-01, ADR-03 |
| FR-10 to FR-14 | CustomersModule: locations and relational constraints | ADR-03, ADR-04 |
| FR-15 to FR-21 | RequestsService, idempotency and creation transaction | ADR-09, ADR-10 |
| FR-22 to FR-24 | RequestLifecycleService and allowed corrections | ADR-07 |
| FR-25 to FR-32 | RequestLifecycleService, UsersModule and role/ownership rules | ADR-06, ADR-07 |
| FR-33 to FR-34 | RequestEvent records and history | ADR-10, ADR-13 |
| FR-35 to FR-42 | RequestQueueService, filtering and pagination | ADR-03, ADR-04 |
| FR-43 to FR-45 | SLA utilities and ClockService | ADR-08 |
| FR-46 to FR-51 | Authentication, authorization and role-specific UI | ADR-06 |
| BR-33 | Database transactions | ADR-10 |
| BR-34 | Unique client IDs and optimistic version checks | ADR-09, ADR-11 |
| BR-35 | Shared filtering and matching status counts | ADR-03, ADR-04 |
| NFR-01 | JWT, RBAC and ownership checks | ADR-06 |
| NFR-02 to NFR-04 | Database integrity and transaction mechanisms | ADR-03, ADR-09, ADR-10, ADR-11 |
| NFR-05 | Dependency injection and controllable clock | ADR-08 |
| NFR-06 | Modular architecture and lifecycle service | ADR-01, ADR-07 |
| NFR-07 and NFR-10 | Docker Compose and repository layout | ADR-12, ADR-14 |
| NFR-08 | Frontend and API feedback | ADR-02, ADR-05 |
| NFR-09 | Fictional seed data | ADR-03 |
| NFR-11 | API and repository documentation | ADR-05, ADR-14 |
| NFR-12 | Environment configuration | ADR-06, ADR-12 |

The dedicated traceability matrix records verification scope and actual results, rather than treating an ADR as test evidence.

## 16. Risk and deployment boundaries

No public customer portal, billing, notifications, external integrations, multi-tenant provisioning, or production hosting is required by the brief. Production deployment would require additional security, operations and performance work. The assessment uses fictional fixtures only; any personal data entered locally for exploratory tests must not appear in screenshots, recordings or exports. Development vulnerabilities and unexecuted tests remain visible in the limitations document.

## 17. Revision history and reference

| Version | Date | Description |
|---|---|---|
| 1.0 | 22 December 2026 | Initial proposed architecture and design baseline. |
| 1.1 | 25 December 2026 | Consolidated architecture against the implemented components, recorded test evidence and remaining limitations. |

Reference: Neirah Tech Solution, *Customer and Service Request Management*, SE-03 / Software Engineering Candidate Task Brief, Sections 1–12. See [Requirements](requirements.md), [Assumptions and Limitations](assumptions-and-limitations.md) and [AI Assistance](ai-assistance.md).
