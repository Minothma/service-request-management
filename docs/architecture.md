
# System Architecture Design

## Customer and Service Request Management System

| Document Information | Details |
|---|---|
| Project Name | ServiceDesk |
| Assessment Reference | SE-03 / Software Engineering |
| Assessment Provider | Neirah Tech Solution |
| Prepared By | Minothma Sithumini |
| Document Version | 1.0 |
| Date | 22 December 2026 |
| Architecture Pattern | Modular Monolith |
| Document Status | Proposed Architecture Baseline |

---

## 1. Introduction

### 1.1 Purpose

This document describes the proposed software architecture of the Customer and Service Request Management System.

The architecture is designed to satisfy the functional requirements, business rules, security restrictions, and acceptance criteria defined in the SE-03 technical assessment.

It establishes the technical foundation for database design, API development, frontend development, testing, and local deployment.

The corresponding requirements baseline is maintained in `requirements.md`.

### 1.2 Architectural Objectives

The architecture aims to:

- Support the complete service request lifecycle.
- Maintain clear separation of responsibilities.
- Enforce role-based and ownership-based permissions.
- Maintain data integrity across related operations.
- Prevent duplicate service request submissions.
- Support accurate and deterministic SLA calculations.
- Recover safely from failed database operations.
- Handle concurrent operations consistently.
- Maintain chronological request activity history.
- Provide a reproducible local development environment.
- Support automated testing and independent demonstration.
- Remain understandable and maintainable within the assessment timeframe.

### 1.3 Architectural Constraints

The following constraints are derived from the assessment brief:

- Individual assessment.
- Five calendar days for completion.
- Suggested development effort of 12–16 hours.
- A locally runnable prototype is sufficient.
- Fictional customer and service request data must be used.
- Core business functionality must take priority over additional features.
- Design decisions must be explainable during the interview.
- Failed or incomplete functionality must be documented.
- Generated code must be reviewed and verified.
- Secrets must not be committed to the repository.

The architecture therefore avoids unnecessary distributed infrastructure and focuses on a complete, reliable core workflow.

---

## 2. Technology Stack

### 2.1 Selected Technologies

| Layer / Area | Technology | Purpose |
|---|---|---|
| Frontend | Next.js | Staff-facing web application |
| Backend | NestJS | REST API and business logic |
| Programming Language | TypeScript | Type-safe application development |
| UI Styling | Tailwind CSS | Responsive interface styling |
| UI Components | shadcn/ui | Reusable interface components |
| Database | PostgreSQL | Relational data persistence |
| ORM | Prisma | Type-safe database access and migrations |
| Authentication | JWT | Authenticated API access |
| Password Hashing | bcrypt | Secure password storage |
| Authorization | RBAC | Role-based access control |
| Input Validation | class-validator | Backend request validation |
| Unit Testing | Jest | Business logic verification |
| API Testing | Supertest | HTTP endpoint verification |
| API Documentation | Swagger / OpenAPI | API contract documentation |
| Local Environment | Docker Compose | Reproducible application environment |
| Version Control | Git and GitHub | Source code management and submission |

Exact dependency versions shall be recorded after framework initialization using package manifests and dependency lock files.

### 2.2 Technology Justification

#### Next.js

Next.js provides a structured React-based framework for implementing the staff-facing application.

Its routing and component architecture support customer management, request forms, service queues, and role-based interfaces.

#### NestJS

NestJS provides a modular backend architecture with dependency injection, controllers, services, guards, and validation mechanisms.

These features support separation of business logic, authorization, and database access.

#### PostgreSQL

PostgreSQL provides relational integrity, foreign keys, unique constraints, transactions, and concurrency control.

These capabilities are particularly important for customer-location ownership, idempotent request creation, and safe lifecycle transitions.

#### Prisma

Prisma provides type-safe database queries, schema management, database migrations, and transaction support.

It reduces repetitive database access code while preserving access to PostgreSQL integrity mechanisms.

#### Docker Compose

Docker Compose provides a consistent local environment for the frontend, backend, and database.

It simplifies setup and independent demonstration by reducing machine-specific configuration differences.

### 2.3 Assessment Alignment

The selected frontend, backend, and database technologies are consistent with the options specified in Section 9 of the assessment brief.

The additional libraries and development tools are project-level implementation decisions.

---

## 3. Architectural Style

### 3.1 Modular Monolith

The backend shall follow a Modular Monolith architecture.

The application is divided into modules with clearly defined responsibilities, while all backend modules operate within a single NestJS application and share one PostgreSQL database.

The frontend is maintained as a separate Next.js application.

```mermaid
flowchart TB
    UI["Next.js Frontend"]

    subgraph Backend["NestJS Modular Monolith"]
        AUTH["Auth Module"]
        USERS["Users Module"]
        CUSTOMERS["Customers Module"]
        CONTACTS["Contacts Module"]
        LOCATIONS["Locations Module"]
        REQUESTS["Requests Module"]
        EVENTS["Request Events Module"]
        SLA["SLA Module"]
        CLOCK["Clock Module"]
        PRISMA["Prisma Data Access"]
    end

    DB[("PostgreSQL Database")]

    UI <-->|REST API| Backend
    Backend <--> DB
```

### 3.2 Architectural Justification

A Modular Monolith is selected because it provides:

- Clear separation of business responsibilities.
- Simplified application deployment.
- Straightforward database transaction management.
- Reduced infrastructure complexity.
- Easier debugging and testing.
- Lower development overhead.
- A maintainable structure suitable for the assessment scope.

### 3.3 Alternative Considered

A microservices architecture was considered but is not selected for the initial prototype.

| Consideration | Modular Monolith | Microservices |
|---|---|---|
| Deployment | Single backend application | Multiple independent services |
| Database Transactions | Straightforward shared transactions | Distributed consistency challenges |
| Communication | Internal service calls | Network-based communication |
| Infrastructure | Minimal | Higher complexity |
| Development Effort | Lower for this scope | Higher |
| Assessment Suitability | Appropriate | Unnecessary complexity |

Microservices, message brokers, distributed caching, and container orchestration platforms are excluded from the initial prototype.

This decision prioritizes the required business workflow rather than infrastructure complexity.

---

## 4. High-Level System Architecture

### 4.1 Architecture Overview

The system follows a three-tier architecture consisting of:

1. Presentation Layer.
2. Application Layer.
3. Data Layer.

```mermaid
flowchart TB
    subgraph Actors["System Actors"]
        INTAKE["Intake Staff"]
        COORD["Coordinator"]
        TECH["Technician"]
    end

    subgraph Presentation["Presentation Layer"]
        FE["Next.js Application"]
        UI["Pages and UI Components"]
        CLIENT["API Client"]
        SESSION["Authentication State"]

        FE --> UI
        FE --> CLIENT
        FE --> SESSION
    end

    subgraph Application["Application Layer - NestJS"]
        SECURITY["Authentication and Authorization"]
        VALIDATION["DTO Validation"]
        CONTROLLERS["REST Controllers"]

        subgraph Modules["Business Modules"]
            AUTH["Auth"]
            USERS["Users"]
            CUSTOMER["Customers"]
            CONTACT["Contacts"]
            LOCATION["Locations"]
            REQUEST["Requests"]
            EVENT["Request Events"]
            SLA["SLA"]
            CLOCK["Clock"]
        end

        ORM["Prisma Service"]

        SECURITY --> VALIDATION
        VALIDATION --> CONTROLLERS
        CONTROLLERS --> Modules
        Modules --> ORM
    end

    subgraph Data["Data Layer"]
        DB[("PostgreSQL")]
        STORAGE["Persistent Database Volume"]

        DB --- STORAGE
    end

    INTAKE --> FE
    COORD --> FE
    TECH --> FE

    CLIENT <-->|HTTP / JSON / JWT| SECURITY
    ORM <--> DB
```

### 4.2 Presentation Layer

The presentation layer is responsible for:

- Staff login.
- Role-based navigation.
- Customer registration forms.
- Customer and service location views.
- Service request creation forms.
- Request queue and filtering.
- Assignment and reassignment interfaces.
- Technician progress and resolution forms.
- Request closure actions.
- Activity history visualization.
- Validation and error feedback.

The presentation layer communicates with the backend through REST API endpoints.

It shall not access the database directly.

### 4.3 Application Layer

The application layer is responsible for:

- Authentication.
- Authorization.
- Input validation.
- Customer and contact management.
- Service location ownership validation.
- Request lifecycle enforcement.
- Technician eligibility validation.
- SLA calculations.
- Idempotent request creation.
- Database transaction coordination.
- Request activity history.
- Queue filtering and pagination.

All authoritative business rules shall be enforced within this layer.

### 4.4 Data Layer

The data layer is responsible for:

- Persistent data storage.
- Relational integrity.
- Foreign key constraints.
- Unique constraints.
- Database transactions.
- Database indexes.
- Schema migrations.
- Seed data management.

The backend shall access PostgreSQL through Prisma.

---

## 5. Backend Layered Architecture

### 5.1 Internal Request Processing

The backend separates HTTP request handling, business logic, and database access.

```mermaid
flowchart TD
    HTTP["Incoming HTTP Request"]
    GUARDS["Authentication and Authorization Guards"]
    PIPES["DTO Validation Pipes"]
    CONTROLLER["Controller"]
    SERVICE["Business Service"]
    POLICY["Business and Ownership Policies"]
    PRISMA["Prisma Service"]
    DATABASE[("PostgreSQL")]
    RESPONSE["HTTP Response"]

    HTTP --> GUARDS
    GUARDS --> PIPES
    PIPES --> CONTROLLER
    CONTROLLER --> SERVICE
    SERVICE --> POLICY
    POLICY --> SERVICE
    SERVICE <--> PRISMA
    PRISMA <--> DATABASE
    SERVICE --> CONTROLLER
    CONTROLLER --> RESPONSE
```

### 5.2 Layer Responsibilities

| Component | Responsibility |
|---|---|
| Guard | Authenticate users and enforce endpoint-level permissions |
| Validation Pipe | Validate and transform incoming DTOs |
| Controller | Receive HTTP requests and delegate operations |
| Service | Execute business logic and coordinate transactions |
| Policy | Evaluate lifecycle, ownership, and permission rules |
| Prisma Service | Execute database queries and transactions |
| Exception Filter | Convert application errors into consistent HTTP responses |
| Database | Persist records and enforce integrity constraints |

### 5.3 Separation of Concerns

Controllers shall remain focused on HTTP request handling.

Business rules shall be implemented in services and reusable policy functions.

Database access shall be performed through Prisma.

Frontend components shall remain focused on presentation and user interaction.

A separate generic repository abstraction is not required for every entity in the initial prototype.

---

## 6. Backend Module Design

### 6.1 Module Overview

| Module ID | Module | Primary Responsibility |
|---|---|---|
| MOD-01 | Auth | Staff authentication and JWT generation |
| MOD-02 | Users | Staff identity, roles, and technician eligibility |
| MOD-03 | Customers | Customer registration and directory management |
| MOD-04 | Contacts | Contact normalization and duplicate detection |
| MOD-05 | Locations | Service locations and ownership validation |
| MOD-06 | Requests | Request lifecycle and service queue |
| MOD-07 | Request Events | Chronological request activity history |
| MOD-08 | SLA | Deadline calculation and overdue evaluation |
| MOD-09 | Clock | System time and deterministic test time |

An additional Prisma Module shall provide shared database infrastructure.

### 6.2 MOD-01: Auth Module

Responsibilities:

- Authenticate staff credentials.
- Verify bcrypt password hashes.
- Reject inactive staff accounts.
- Generate signed JWT access tokens.
- Provide authentication mechanisms for protected endpoints.

Primary components:

- AuthController.
- AuthService.
- JWT strategy.
- Login DTO.

Related requirements:

- FR-46.
- FR-47.
- FR-48.
- FR-50.
- NFR-01.
- NFR-12.

### 6.3 MOD-02: Users Module

Responsibilities:

- Retrieve staff account information.
- Maintain staff roles and active status.
- Identify eligible technicians.
- Support authorization and technician assignment.

The proposed technician eligibility policy requires an active account with the Technician role.

Related requirements:

- FR-25.
- FR-26.
- FR-47.
- BR-16.

### 6.4 MOD-03: Customers Module

Responsibilities:

- Register customers.
- Generate customer references.
- Retrieve customer directory information.
- Retrieve customer details.
- Manage customer active and inactive status.
- Coordinate customer contact creation.
- Preserve customer service history.

Related requirements:

- FR-01 to FR-09.
- BR-01 to BR-03.
- BR-06.

### 6.5 MOD-04: Contacts Module

Responsibilities:

- Validate contact information.
- Normalize email addresses.
- Normalize supported phone number formats.
- Detect possible duplicate contact information.
- Return structured duplicate warnings.
- Support customer and service location contact records.

Possible duplicates shall be distinguished from mandatory database uniqueness constraints.

The proposed policy allows legitimate shared contact information after deliberate confirmation.

Related requirements:

- FR-05 to FR-08.
- BR-01 to BR-03.

### 6.6 MOD-05: Locations Module

Responsibilities:

- Create service locations.
- Retrieve locations belonging to a customer.
- Maintain location labels, addresses, and contact information.
- Validate customer-location ownership.
- Prevent cross-customer location associations.

Related requirements:

- FR-10 to FR-14.
- BR-04.
- BR-05.
- AC-01.

### 6.7 MOD-06: Requests Module

The Requests Module is the central business module of the system.

Responsibilities:

- Create service requests.
- Generate unique request references.
- Enforce idempotent request creation.
- Validate customer and service location associations.
- Calculate SLA deadlines.
- Support permitted pre-assignment corrections.
- Perform request triage.
- Assign and reassign technicians.
- Record progress.
- Resolve requests.
- Close resolved requests.
- Enforce lifecycle and ownership policies.
- Retrieve authorized request details.
- Support queue search, filtering, and pagination.
- Coordinate atomic request mutations and event creation.

Related requirements:

- FR-15 to FR-45.
- FR-48 to FR-50.
- BR-07 to BR-35.
- AC-01 to AC-04.

### 6.8 MOD-07: Request Events Module

Responsibilities:

- Record request creation events.
- Record permitted request corrections.
- Record status changes.
- Record technician assignments.
- Record technician reassignments.
- Record progress updates.
- Record resolution and closure events.
- Retrieve chronological request history.

Request events shall be treated as append-only records through the application API.

Related requirements:

- FR-28.
- FR-33.
- FR-34.
- BR-23.
- BR-33.

### 6.9 MOD-08: SLA Module

Responsibilities:

- Define SLA durations by priority.
- Calculate request due times.
- Evaluate SLA boundary conditions.
- Identify overdue open requests.
- Exclude resolved and closed requests from overdue open work.

Related requirements:

- FR-19.
- FR-40.
- FR-43 to FR-45.
- BR-24 to BR-31.
- AC-03.

### 6.10 MOD-09: Clock Module

Responsibilities:

- Provide the current application time.
- Support a fixed or controllable time provider.
- Enable deterministic SLA testing.
- Provide consistent timestamps during business operations.

Related requirements:

- FR-44.
- NFR-05.
- AC-03.

### 6.11 Prisma Module

The Prisma Module provides shared infrastructure for:

- Database connection management.
- Type-safe database queries.
- Transaction execution.
- Database access lifecycle management.

Database schema definitions, migrations, and seed scripts are maintained separately from business modules.

---

## 7. Module Dependencies

### 7.1 Dependency Diagram

```mermaid
flowchart TD
    AUTH["Auth Module"]
    USERS["Users Module"]
    CUSTOMERS["Customers Module"]
    CONTACTS["Contacts Module"]
    LOCATIONS["Locations Module"]
    REQUESTS["Requests Module"]
    EVENTS["Request Events Module"]
    SLA["SLA Module"]
    CLOCK["Clock Module"]
    PRISMA["Prisma Module"]

    AUTH --> USERS

    CUSTOMERS --> CONTACTS
    LOCATIONS --> CONTACTS

    REQUESTS --> USERS
    REQUESTS --> CUSTOMERS
    REQUESTS --> LOCATIONS
    REQUESTS --> EVENTS
    REQUESTS --> SLA
    REQUESTS --> CLOCK

    SLA --> CLOCK

    USERS --> PRISMA
    CUSTOMERS --> PRISMA
    CONTACTS --> PRISMA
    LOCATIONS --> PRISMA
    REQUESTS --> PRISMA
    EVENTS --> PRISMA
```

Arrows represent proposed service dependencies rather than network communication.

### 7.2 Dependency Principles

- Modules shall expose only the services required by other modules.
- Circular module dependencies shall be avoided.
- Shared infrastructure shall be managed through dedicated providers.
- Business modules shall not depend on frontend components.
- Request Events shall not depend on the Requests Module.
- Request-related transactions shall be coordinated by the Requests Service.
- Services participating in a transaction shall use the same transaction context.

The final NestJS import and export configuration shall be verified during implementation.

---

## 8. Service Request Creation Flow

### 8.1 Successful Creation

The request creation operation shall validate permissions, customer-location ownership, input data, and idempotency before persistence.

```mermaid
sequenceDiagram
    actor Staff as Intake Staff
    participant UI as Next.js Frontend
    participant API as NestJS API
    participant RS as Requests Service
    participant LS as Locations Service
    participant SLA as SLA Service
    participant DB as PostgreSQL

    Staff->>UI: Complete request form
    UI->>UI: Generate client request ID
    UI->>API: POST /requests
    API->>API: Authenticate and validate role
    API->>API: Validate request DTO
    API->>RS: Create request

    RS->>DB: Find existing client request ID
    DB-->>RS: Lookup result

    alt Existing matching authorized request
        RS-->>API: Return existing request
        API-->>UI: 200 OK
        UI-->>Staff: Display existing reference
    else New submission
        RS->>LS: Validate customer-location ownership
        LS->>DB: Retrieve customer and location
        DB-->>LS: Location data
        LS-->>RS: Valid ownership

        RS->>SLA: Calculate due time
        SLA-->>RS: SLA deadline

        RS->>DB: Begin transaction
        RS->>DB: Insert request
        RS->>DB: Insert creation event
        RS->>DB: Commit transaction
        DB-->>RS: Persistence confirmed

        RS-->>API: Created request
        API-->>UI: 201 Created
        UI-->>Staff: Display confirmation and reference
    end
```

### 8.2 Processing Rules

1. Generate a client request ID for each logical submission.
2. Reuse the same ID when retrying that submission.
3. Authenticate the staff member.
4. Validate the required role and input fields.
5. Check whether the client request ID already exists.
6. Return an authorized matching existing request for a valid retry.
7. Validate customer and service location ownership for new requests.
8. Generate a unique request reference.
9. Obtain the creation timestamp from the application clock.
10. Calculate the SLA deadline.
11. Persist the request and creation event atomically.
12. Return a successful response only after transaction commit.
13. Display the request reference and confirmation.

The sequence diagram illustrates the normal creation and retry paths. Concurrent uniqueness conflicts are handled separately by the idempotency mechanism.

### 8.3 Proposed Request Example

```json
{
  "clientRequestId": "550e8400-e29b-41d4-a716-446655440000",
  "customerId": "customer-001",
  "serviceLocationId": "location-001",
  "category": "Air Conditioning",
  "title": "AC not working",
  "description": "The office AC is not cooling.",
  "priority": "URGENT"
}
```

### 8.4 Proposed Response Example

```json
{
  "id": "request-001",
  "reference": "REQ-000001",
  "status": "NEW",
  "priority": "URGENT",
  "createdAt": "2026-12-22T08:00:00.000Z",
  "dueAt": "2026-12-22T12:00:00.000Z",
  "assignedTechnicianId": null
}
```

These examples are proposed API contracts containing fictional data. They are not captured responses from an implemented application.

---

## 9. Customer-Location Ownership Validation

### 9.1 Validation Strategy

The frontend shall display only locations associated with the selected customer.

However, frontend filtering alone is insufficient because a user may submit a modified API request.

The backend shall independently verify that the selected location belongs to the selected customer.

The database design shall also enforce the customer-location relationship using an appropriate relational constraint.

```mermaid
flowchart TD
    START["Receive Create Request"]
    AUTH["Authenticate and Validate Role"]
    INPUT["Validate Input"]
    CUSTOMER{"Valid Customer?"}
    LOCATION{"Location Belongs to Customer?"}
    REJECT["Reject Operation"]
    SAVE["Persist Request and Event"]
    SUCCESS["Return Successful Response"]

    START --> AUTH
    AUTH --> INPUT
    INPUT --> CUSTOMER

    CUSTOMER -->|No| REJECT
    CUSTOMER -->|Yes| LOCATION

    LOCATION -->|No| REJECT
    LOCATION -->|Yes| SAVE

    SAVE --> SUCCESS
```

### 9.2 Failure Behavior

When the selected location belongs to another customer:

- The request shall be rejected.
- A clear validation error shall be returned.
- No service request shall be created.
- No creation event shall be persisted.
- Existing customer and location data shall remain unchanged.

Proposed response:

```json
{
  "statusCode": 400,
  "code": "INVALID_CUSTOMER_LOCATION",
  "message": "The selected service location does not belong to the selected customer."
}
```

This mechanism supports FR-13, FR-14, BR-05, BR-33, and AC-01.

---

## 10. Request Lifecycle Architecture

### 10.1 Lifecycle State Machine

The system shall implement the five lifecycle states specified in the assessment brief.

```mermaid
stateDiagram-v2
    [*] --> NEW

    NEW --> TRIAGED : Intake Staff
    TRIAGED --> ASSIGNED : Coordinator assigns
    ASSIGNED --> ASSIGNED : Coordinator reassigns
    ASSIGNED --> RESOLVED : Assigned Technician
    RESOLVED --> CLOSED : Coordinator closes

    CLOSED --> [*]
```

### 10.2 Transition Rules

| Current State | Target State | Authorized Actor | Required Conditions |
|---|---|---|---|
| None | NEW | Intake Staff | Valid input and successful persistence |
| NEW | TRIAGED | Intake Staff | Valid request information |
| TRIAGED | ASSIGNED | Coordinator | Eligible technician selected |
| ASSIGNED | ASSIGNED | Coordinator | Eligible replacement technician selected |
| ASSIGNED | RESOLVED | Assigned Technician | Valid ownership and non-empty resolution notes |
| RESOLVED | CLOSED | Coordinator | Resolved state and valid resolution notes |

All unspecified transitions shall be rejected.

### 10.3 Lifecycle Policy

A centralized lifecycle policy shall evaluate:

- Current request status.
- Requested target status.
- Authenticated user role.
- Current technician assignment.
- Technician eligibility.
- Required resolution notes.
- Relevant concurrency conditions.

The policy shall be invoked by every operation that changes request status or assignment.

### 10.4 Progress Updates

Progress updates shall be recorded as RequestEvent records.

A progress update does not introduce an additional lifecycle status.

Only the currently assigned technician may record progress for an assigned request.

### 10.5 Reassignment

Reassignment shall:

- Be performed by a Coordinator.
- Require an eligible replacement technician.
- Preserve the ASSIGNED status.
- Update the current technician assignment.
- Record the previous and new technician in the activity history.
- Revoke the previous technician's assignment-based access.

### 10.6 Closure Restrictions

Closure shall be rejected when:

- The authenticated user is not a Coordinator.
- The current request status is not RESOLVED.
- Valid resolution notes are missing.
- The request has been modified concurrently in a conflicting manner.

Rejected closure operations shall not modify the request or create a successful closure event.

Related acceptance criterion: AC-02.

---

## 11. Security Architecture

### 11.1 Security Objectives

The security architecture shall protect:

- Staff authentication credentials.
- Customer and contact information.
- Restricted service requests.
- Technician assignments.
- Request lifecycle operations.
- Database integrity.
- Application configuration secrets.

### 11.2 Authentication

The system shall use JWT-based staff authentication.

Staff accounts shall be created through seed data for the initial prototype.

Public registration is outside the project scope.

```mermaid
sequenceDiagram
    actor User as Staff Member
    participant UI as Frontend
    participant API as Auth Controller
    participant AUTH as Auth Service
    participant DB as PostgreSQL

    User->>UI: Enter email and password
    UI->>API: POST /auth/login
    API->>AUTH: Validate credentials
    AUTH->>DB: Find staff account
    DB-->>AUTH: Account information

    AUTH->>AUTH: Verify active status
    AUTH->>AUTH: Compare bcrypt password hash

    alt Valid credentials
        AUTH->>AUTH: Generate signed JWT
        AUTH-->>API: Access token and user details
        API-->>UI: 200 OK
        UI-->>User: Open authorized workspace
    else Invalid credentials
        AUTH-->>API: Authentication failure
        API-->>UI: 401 Unauthorized
        UI-->>User: Display login error
    end
```

### 11.3 Password Security

Passwords shall:

- Be hashed using bcrypt before persistence.
- Never be stored as plaintext.
- Never be returned through API responses.
- Never be written to application logs.

Sample demonstration credentials shall be clearly identified as fictional local accounts.

### 11.4 JWT Security

JWT access tokens shall contain the minimum identity information required for authentication.

Proposed claims:

- `sub`: authenticated staff identifier.
- `role`: staff role.
- `iat`: token issue time.
- `exp`: token expiration time.

Protected endpoints shall verify token signatures and expiration.

The backend shall also verify the current staff account status and use authoritative role information when enforcing permissions.

JWT signing secrets shall be provided through environment variables.

### 11.5 Frontend Token Handling

The initial prototype shall use short-lived access tokens maintained in frontend application memory.

Tokens shall not be stored in browser localStorage.

This approach reduces persistent token exposure but does not eliminate the risk of malicious scripts accessing an active session.

A browser refresh may require the staff member to authenticate again.

Persistent login sessions and refresh-token rotation are outside the initial implementation scope.

### 11.6 Role-Based Access Control

The following roles shall be supported:

- INTAKE_STAFF.
- COORDINATOR.
- TECHNICIAN.

The backend shall use role guards for endpoint-level restrictions.

### 11.7 Initial Permission Matrix

| Operation | Intake Staff | Coordinator | Technician |
|---|---|---|---|
| Register customer | Allowed | Denied | Denied |
| View customer directory | Allowed | Allowed | Denied |
| Add service location | Allowed | Denied | Denied |
| Create request | Allowed | Denied | Denied |
| Edit permitted fields before assignment | Allowed | Denied | Denied |
| Triage request | Allowed | Denied | Denied |
| View service queue | Allowed | Allowed | Assigned only |
| View request details | Allowed | Allowed | Assigned only |
| Assign technician | Denied | Allowed | Denied |
| Reassign technician | Denied | Allowed | Denied |
| Record progress | Denied | Denied | Assigned only |
| Resolve request | Denied | Denied | Assigned only |
| Close request | Denied | Allowed | Denied |
| View request history | Allowed | Allowed | Assigned only |

This matrix represents the initial proposed authorization policy.

Permissions not explicitly defined by the assessment shall be finalized in `permission-matrix.md`.

### 11.8 Ownership-Based Authorization

Role validation alone is insufficient for technician operations.

The backend shall verify that the authenticated technician is currently assigned to the requested service request.

Ownership checks shall apply to:

- Request details.
- Assigned work lists.
- Progress updates.
- Resolution operations.
- Request activity history.

```mermaid
flowchart TD
    START["Protected API Request"]
    TOKEN{"Valid JWT?"}
    ROLE{"Allowed Role?"}
    OWNER{"Required Ownership Satisfied?"}
    RULE{"Business Rules Satisfied?"}
    EXECUTE["Execute Operation"]
    UNAUTH["401 Unauthorized"]
    FORBIDDEN["403 Forbidden"]
    INVALID["400 or 409 Error"]

    START --> TOKEN

    TOKEN -->|No| UNAUTH
    TOKEN -->|Yes| ROLE

    ROLE -->|No| FORBIDDEN
    ROLE -->|Yes| OWNER

    OWNER -->|No| FORBIDDEN
    OWNER -->|Yes or Not Required| RULE

    RULE -->|No| INVALID
    RULE -->|Yes| EXECUTE
```

### 11.9 Input Validation

Backend input validation shall use DTOs and class-validator.

Validation shall include:

- Required fields.
- Valid data types.
- Supported enum values.
- Valid email formats.
- Supported phone number formats.
- Non-empty required text.
- Valid identifier formats.
- Permitted request fields.
- Pagination parameter boundaries.

Unexpected input properties shall be rejected or excluded through a documented validation configuration.

Business rules such as ownership and lifecycle validity shall be evaluated in the service layer.

### 11.10 Additional Security Controls

| Security Area | Proposed Control |
|---|---|
| Environment Secrets | Environment variables and Git exclusion |
| Cross-Origin Requests | Restricted CORS configuration |
| SQL Injection | Prisma parameterized database operations |
| Sensitive Responses | Explicit response field selection |
| Error Handling | Sanitized error responses |
| Database Access | Restricted local database connectivity |
| UI Permissions | Role-based navigation and action visibility |
| Configuration | Validated application configuration |
| Production Transport | HTTPS required if deployed beyond local development |

Frontend permission checks improve usability but shall not replace backend enforcement.

---

## 12. Contact Normalization and Duplicate Detection

### 12.1 Normalization Strategy

Contact information shall be normalized before duplicate checks and persistence.

The proposed normalization policy includes:

- Trimming leading and trailing whitespace.
- Converting email addresses to a consistent lowercase representation.
- Normalizing supported phone number formats.
- Validating normalized contact values.

For supported Sri Lankan telephone numbers, equivalent local and international representations should produce the same normalized value.

The exact supported formats shall be documented during implementation.

### 12.2 Duplicate Detection Flow

```mermaid
flowchart TD
    START["Receive Customer or Contact Input"]
    VALIDATE["Validate Contact Fields"]
    NORMALIZE["Normalize Email and Phone"]
    SEARCH["Search Existing Normalized Values"]
    DUPLICATE{"Possible Duplicate?"}
    WARNING["Return Clear Duplicate Warning"]
    CONFIRM{"Deliberate Confirmation?"}
    SAVE["Persist Customer and Contact Records"]
    CANCEL["Cancel Without Persistence"]

    START --> VALIDATE
    VALIDATE --> NORMALIZE
    NORMALIZE --> SEARCH
    SEARCH --> DUPLICATE

    DUPLICATE -->|No| SAVE
    DUPLICATE -->|Yes| WARNING

    WARNING --> CONFIRM
    CONFIRM -->|Yes| SAVE
    CONFIRM -->|No| CANCEL
```

### 12.3 Duplicate Handling Policy

The assessment requires possible duplicates to be detected and clearly communicated.

The proposed implementation shall allow deliberate confirmation when different customers legitimately share contact information.

Normalized contact fields shall therefore not automatically be treated as globally unique identifiers.

This confirmation behavior is a project-level assumption and shall be finalized during API design.

Related requirements:

- FR-06 to FR-08.
- BR-02.
- BR-03.
- TC-14.

---

## 13. SLA and Clock Architecture

### 13.1 SLA Policy

| Priority | SLA Duration |
|---|---:|
| URGENT | 4 hours |
| NORMAL | 24 hours |
| LOW | 72 hours |

SLA timing begins at request creation.

All SLA calculations shall use UTC timestamps.

### 13.2 Deadline Calculation

```text
dueAt = createdAt + SLA duration
```

The proposed policy uses continuous calendar hours.

If a permitted priority correction occurs before assignment, the proposed policy is to recalculate the deadline from the original creation timestamp.

This priority correction policy shall be confirmed during detailed business rule design.

### 13.3 Clock Abstraction

Direct dependence on the system clock shall be avoided in SLA business logic.

An injectable clock abstraction shall provide the current time.

```mermaid
flowchart TD
    REQUESTS["Requests Service"]
    SLA["SLA Service"]
    CLOCK["Clock Interface"]

    SYSTEM["SystemClock"]
    FIXED["FixedClock"]

    REQUESTS --> SLA
    REQUESTS --> CLOCK
    SLA --> CLOCK

    CLOCK -.-> SYSTEM
    CLOCK -.-> FIXED

    SYSTEM --> REAL["Actual Current Time"]
    FIXED --> CONTROLLED["Controlled Test Time"]
```

### 13.4 Proposed Clock Interface

```typescript
export interface Clock {
  now(): Date;
}
```

### 13.5 System Clock

```typescript
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
```

### 13.6 Fixed Clock

```typescript
export class FixedClock implements Clock {
  constructor(private readonly fixedTime: Date) {}

  now(): Date {
    return new Date(this.fixedTime.getTime());
  }
}
```

A NestJS injection token shall be used to register the clock provider because TypeScript interfaces do not exist at runtime.

The SystemClock shall be used during normal operation.

The FixedClock or an equivalent controllable provider shall be used during automated tests and controlled local demonstrations.

Any demonstration-only clock configuration shall be disabled in normal operation.

### 13.7 Overdue Evaluation

```typescript
const isOverdue =
  status !== 'RESOLVED' &&
  status !== 'CLOSED' &&
  now.getTime() > dueAt.getTime();
```

Overdue is a derived condition rather than a lifecycle status.

### 13.8 Boundary Conditions

Assume the SLA deadline is `12:00:00.000 UTC`.

| Current Time | Request Status | Expected Result |
|---|---|---|
| 11:59:59.999 | ASSIGNED | Within SLA |
| 12:00:00.000 | ASSIGNED | Due, not overdue |
| 12:00:00.001 | ASSIGNED | Overdue |
| 12:00:00.001 | RESOLVED | Not overdue open work |
| 12:00:00.001 | CLOSED | Not overdue open work |

The overdue comparison shall use a strict greater-than condition.

### 13.9 Consistent Time Evaluation

A single clock snapshot shall be captured for each queue retrieval operation.

The same timestamp shall be used for:

- Overdue filtering.
- SLA indicators.
- Filtered status counts.
- Related response metadata.

This prevents inconsistent results when a request reaches its deadline during processing.

Related acceptance criterion: AC-03.

---

## 14. Idempotency Architecture

### 14.1 Objective

The system shall prevent duplicate service request creation caused by repeated submissions, network retries, or concurrent requests.

### 14.2 Client Request Identifier

The frontend shall generate a UUID for each logical service request submission.

The same identifier shall be retained when retrying that submission.

A new logical service request shall receive a new identifier.

### 14.3 Database Enforcement

The Request entity shall contain a unique `clientRequestId` field.

Database-level uniqueness shall provide the final protection against concurrent duplicate submissions.

An application-level existence check alone is insufficient.

### 14.4 Concurrent Submission Flow

```mermaid
sequenceDiagram
    participant A as Client A
    participant B as Client B
    participant API as Requests Service
    participant DB as PostgreSQL

    par First submission
        A->>API: Create request with ID X
    and Concurrent submission
        B->>API: Create request with ID X
    end

    API->>DB: Attempt transaction A
    API->>DB: Attempt transaction B

    DB-->>API: One transaction commits
    DB-->>API: Other transaction encounters unique conflict

    API-->>A: Created request reference

    API->>DB: Retrieve committed request
    DB-->>API: Existing request

    API->>API: Verify access and payload consistency
    API-->>B: Same request reference
```

Either submission may be the successful initial creation.

The diagram illustrates one possible execution order.

### 14.5 Retry Handling

When an existing client request ID is detected:

- Retrieve the existing request.
- Verify that the authenticated user is authorized to access it.
- Verify that the submission represents the same logical creation operation.
- Return the existing request reference.
- Do not create another request or creation event.

A proposed implementation may store an immutable creation-payload fingerprint to distinguish genuine retries from conflicting identifier reuse.

The comparison must not depend solely on mutable request fields that may have been corrected after creation.

### 14.6 Conflicting Payloads

If an existing client request ID is reused with a different creation payload, the proposed policy is to return `409 Conflict`.

The original request shall remain unchanged.

This behavior is an implementation assumption because the assessment does not explicitly define conflicting-payload semantics.

### 14.7 Proposed Response Codes

| Scenario | Response |
|---|---|
| First successful submission | 201 Created |
| Valid repeated submission | 200 OK |
| Concurrent matching submission | 200 OK for the replay |
| Same ID with conflicting payload | 409 Conflict |
| Unauthorized request retrieval | 403 Forbidden |

Related requirements:

- FR-18.
- FR-20.
- FR-21.
- BR-09.
- BR-34.
- AC-04.

---

## 15. Transaction and Concurrency Architecture

### 15.1 Atomic Transactions

Operations that modify a request and its related activity history shall be executed within a single database transaction.

Applicable operations include:

- Request creation.
- Request correction.
- Triage.
- Assignment.
- Reassignment.
- Progress recording.
- Resolution.
- Closure.

```mermaid
flowchart TD
    START["Begin Transaction"]
    CHECK["Validate Current State and Permissions"]
    MUTATE["Persist Business Mutation"]
    EVENT["Persist Request Event"]
    SUCCESS{"All Operations Successful?"}
    COMMIT["Commit Transaction"]
    ROLLBACK["Rollback Transaction"]
    RESPONSE["Return Success"]
    ERROR["Return Error"]

    START --> CHECK
    CHECK --> MUTATE
    MUTATE --> EVENT
    EVENT --> SUCCESS

    SUCCESS -->|Yes| COMMIT
    SUCCESS -->|No| ROLLBACK

    COMMIT --> RESPONSE
    ROLLBACK --> ERROR
```

Any validation or persistence failure shall abort the transaction.

### 15.2 Transaction Context

When multiple services participate in a transaction, they shall use the same Prisma transaction client.

The Request Events Service shall not create an independent transaction for an event belonging to an existing request mutation.

This ensures that the request and its corresponding event either persist together or fail together.

### 15.3 Optimistic Concurrency Control

The proposed Request model shall contain a `version` field.

The version shall be incremented after each successful request mutation.

State-changing operations shall use conditional database updates to ensure that the request has not changed since it was read.

Relevant conditions include:

- Request identifier.
- Expected version.
- Expected lifecycle status.
- Current assignment where ownership is required.

### 15.4 Concurrent Update Example

```mermaid
sequenceDiagram
    actor Tech as Technician
    actor Coord as Coordinator
    participant API as Requests Service
    participant DB as PostgreSQL

    Tech->>API: Read assigned request
    API->>DB: Retrieve request
    DB-->>API: Version 1
    API-->>Tech: Version 1

    Coord->>API: Read same request
    API->>DB: Retrieve request
    DB-->>API: Version 1
    API-->>Coord: Version 1

    Coord->>API: Reassign using version 1
    API->>DB: Conditional update and event transaction
    DB-->>API: Committed version 2
    API-->>Coord: Success

    Tech->>API: Resolve using version 1
    API->>DB: Conditional update using old version
    DB-->>API: No matching record
    API-->>Tech: Conflict or authorization failure
```

The rejected operation shall not persist a resolution event or partial request changes.

### 15.5 Conflict Recovery

When a concurrency conflict occurs:

- Reject the stale mutation.
- Return a clear error response.
- Refresh the affected request data in the frontend.
- Reevaluate permissions and lifecycle rules.
- Require a new valid operation if appropriate.

### 15.6 Reference Generation

Customer and request references shall be generated using a concurrency-safe mechanism.

A database-backed sequence or equivalent atomic generator is proposed.

Reference generation shall not rely on counting existing records and adding one.

Database uniqueness constraints shall provide additional protection.

Gaps in generated reference numbers are acceptable when transactions fail or sequence values are unused.

Related requirements:

- BR-07.
- BR-33.
- BR-34.
- NFR-02.
- NFR-03.
- NFR-04.

---

## 16. Request Activity History

### 16.1 Event-Based History

The RequestEvent entity shall provide a chronological record of service request activities.

The event history is an audit-oriented activity log rather than a full event-sourcing architecture.

The Request entity remains the authoritative representation of the current request state.

### 16.2 Proposed Event Types

| Event Type | Description |
|---|---|
| CREATED | Request successfully created |
| UPDATED | Permitted request fields corrected |
| STATUS_CHANGED | Request lifecycle status changed |
| ASSIGNED | Technician assigned |
| REASSIGNED | Assigned technician replaced |
| PROGRESS_RECORDED | Technician progress recorded |
| RESOLVED | Request resolved with notes |
| CLOSED | Request closed by Coordinator |

Assignment, resolution, and closure events shall include the relevant state changes.

A single logical operation should not generate unnecessary duplicate events.

### 16.3 Event Information

Each request event should contain:

- Unique event identifier.
- Associated request identifier.
- Event type.
- Acting staff identifier.
- Event timestamp.
- Previous status, where applicable.
- New status, where applicable.
- Previous technician, where applicable.
- New technician, where applicable.
- Relevant notes or change metadata.

The final event schema shall be defined during database design.

### 16.4 Chronological Ordering

Events shall be retrieved using a deterministic ordering strategy.

The proposed ordering uses an event timestamp and a stable sequence or ordering identifier.

Concurrent events with identical timestamps shall remain consistently ordered.

### 16.5 Event Integrity

Request events shall:

- Be created only for successful business operations.
- Be persisted atomically with related mutations.
- Remain associated with their original request.
- Not expose unrestricted editing or deletion endpoints.
- Be accessible only to authorized users.

Related requirements:

- FR-33.
- FR-34.
- BR-23.
- BR-33.

---

## 17. Service Queue Architecture

### 17.1 Queue Responsibilities

The service queue shall display:

- Request reference.
- Customer name.
- Service location.
- Priority.
- Assigned technician.
- SLA deadline.
- Current status.
- Overdue indicator.

### 17.2 Search and Filtering

The proposed queue supports:

- Text search.
- Priority filtering.
- Overdue filtering.
- Status filtering.
- Pagination.

Status filtering is an additional proposed usability feature.

Technician queries shall be restricted to authorized assigned requests.

### 17.3 Queue Processing Flow

```mermaid
flowchart TD
    START["Receive Queue Request"]
    AUTH["Authenticate User"]
    QUERY["Validate Query Parameters"]
    CLOCK["Capture Current Time"]
    ACCESS["Apply Role and Ownership Scope"]
    FILTER["Apply Search and Filters"]
    DATA["Retrieve Paginated Records"]
    COUNTS["Calculate Filtered Status Counts"]
    RESULT["Return Queue Response"]

    START --> AUTH
    AUTH --> QUERY
    QUERY --> CLOCK
    CLOCK --> ACCESS
    ACCESS --> FILTER

    FILTER --> DATA
    FILTER --> COUNTS

    DATA --> RESULT
    COUNTS --> RESULT
```

### 17.4 Filtered Status Counts

Status counts shall be calculated using the same authorization scope and active filters as the queue.

Counts shall represent the complete filtered result set rather than only the current page.

The same reference time shall be used for overdue evaluation.

Where necessary, a consistent database snapshot shall be used to prevent mismatches between queue records and counts during concurrent updates.

### 17.5 Pagination

Pagination shall be performed at the database query level.

The backend shall validate page and page-size parameters and enforce a reasonable maximum page size.

A deterministic sorting strategy shall be used.

The proposed default ordering is creation time descending with a stable identifier as a secondary sort key.

### 17.6 Proposed Queue Response

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 10,
    "totalItems": 0,
    "totalPages": 0
  },
  "statusCounts": {
    "NEW": 0,
    "TRIAGED": 0,
    "ASSIGNED": 0,
    "RESOLVED": 0,
    "CLOSED": 0
  },
  "evaluatedAt": "2026-12-22T12:00:00.000Z"
}
```

This response structure is a proposed API contract.

Related requirements:

- FR-35 to FR-45.
- BR-35.

---

## 18. Database Architecture

### 18.1 Database Overview

The system shall use a single PostgreSQL database shared by the backend modules.

The mandatory business entities are:

- Customer.
- Contact.
- ServiceLocation.
- Request.
- RequestEvent.

An additional User entity shall support staff authentication and authorization.

### 18.2 Conceptual Entity Relationships

```mermaid
erDiagram
    CUSTOMER ||--o{ CONTACT : has
    CUSTOMER ||--o{ SERVICE_LOCATION : owns
    SERVICE_LOCATION o|--o{ CONTACT : may_have
    CUSTOMER ||--o{ REQUEST : raises
    SERVICE_LOCATION ||--o{ REQUEST : receives
    USER o|--o{ REQUEST : assigned_to
    USER ||--o{ REQUEST : creates
    REQUEST ||--o{ REQUEST_EVENT : records
    USER ||--o{ REQUEST_EVENT : performs
```

This diagram represents conceptual relationships.

The final physical schema, contact ownership model, cardinalities, constraints, and indexes shall be finalized in `database-design.md` and `er-diagram.md`.

### 18.3 Integrity Mechanisms

| Mechanism | Purpose |
|---|---|
| Primary Keys | Unique entity identification |
| Foreign Keys | Valid relationships |
| Composite Relationship Constraint | Customer-location ownership |
| Unique Request Reference | Prevent duplicate references |
| Unique Client Request ID | Enforce idempotency |
| Required Field Constraints | Prevent incomplete records |
| Enum or Equivalent Constraints | Restrict supported states and roles |
| Transactions | Prevent partial persistence |
| Version Field | Support optimistic concurrency control |
| Indexes | Support queue and relationship queries |

### 18.4 Customer History Preservation

Customers with active service history shall not be deleted.

The proposed prototype shall not expose customer hard deletion.

An inactive status shall be used to preserve historical records and relationships.

### 18.5 Database Migrations

Prisma migrations shall be used to manage database schema changes.

Migration files shall be committed to the repository.

Schema changes shall remain reproducible in a fresh local environment.

### 18.6 Seed Data

Seed data shall include:

- Fictional staff accounts.
- At least three customers.
- Multiple service locations.
- All three request priorities.
- Requests representing SLA boundary conditions.
- An already closed request.
- A reproducible repeated client request ID scenario.

The exact seed fixtures shall be defined during database design and testing.

---

## 19. REST API Architecture

### 19.1 Mandatory Endpoints

The following endpoint contracts are specified in Section 4 of the assessment brief.

| API ID | Method | Endpoint | Responsibility |
|---|---|---|---|
| API-01 | POST | `/customers` | Create customer |
| API-02 | POST | `/customers/{id}/locations` | Create service location |
| API-03 | POST | `/requests` | Create service request |
| API-04 | PATCH | `/requests/{id}/status` | Perform lifecycle transition |
| API-05 | GET | `/requests?priority=&overdue=&page=` | Retrieve service queue |

### 19.2 Proposed Supporting Endpoints

| Method | Endpoint | Responsibility |
|---|---|---|
| POST | `/auth/login` | Authenticate staff |
| GET | `/auth/me` | Retrieve authenticated user information |
| GET | `/customers` | Retrieve customer directory |
| GET | `/customers/{id}` | Retrieve customer details |
| PATCH | `/customers/{id}` | Update permitted customer information |
| GET | `/customers/{id}/locations` | Retrieve customer locations |
| GET | `/users/technicians` | Retrieve eligible technicians |
| GET | `/requests/{id}` | Retrieve authorized request details |
| PATCH | `/requests/{id}` | Correct permitted request fields |
| PATCH | `/requests/{id}/assignment` | Assign or reassign technician |
| POST | `/requests/{id}/progress` | Record progress |
| GET | `/requests/{id}/events` | Retrieve activity history |

These supporting endpoints are proposed rather than explicitly required endpoint contracts.

Assignment and status endpoints shall use the same centralized lifecycle policies to prevent inconsistent transition behavior.

Final request and response contracts shall be documented in `api-documentation.md`.

### 19.3 HTTP Response Strategy

| Status Code | Meaning |
|---|---|
| 200 OK | Successful retrieval, update, or valid replay |
| 201 Created | Successful resource creation |
| 400 Bad Request | Invalid input or business validation failure |
| 401 Unauthorized | Missing or invalid authentication |
| 403 Forbidden | Insufficient permission or ownership |
| 404 Not Found | Requested resource unavailable |
| 409 Conflict | Invalid state, stale update, or conflicting submission |
| 500 Internal Server Error | Unexpected server failure |

### 19.4 Standard Error Structure

```json
{
  "statusCode": 409,
  "code": "INVALID_STATUS_TRANSITION",
  "message": "The requested status transition is not permitted."
}
```

The error response shall provide understandable information without exposing stack traces, database credentials, or sensitive internal details.

### 19.5 API Documentation

Swagger and OpenAPI shall be used to document:

- Endpoint methods and paths.
- Authentication requirements.
- Request DTOs.
- Response structures.
- Query parameters.
- Validation rules.
- Example requests and responses.
- Error responses.

---

## 20. Frontend Architecture

### 20.1 Frontend Structure

The frontend shall use the Next.js App Router.

A single application shall support all three staff roles through role-based navigation and conditional action rendering.

```mermaid
flowchart TD
    LOGIN["Login Page"]
    SESSION["Authentication State"]
    ROLE{"Authenticated Role"}

    INTAKE["Intake Workspace"]
    COORD["Coordinator Workspace"]
    TECH["Technician Workspace"]

    CUSTOMER["Customer Management"]
    CREATE["Create Request"]
    QUEUE["Service Queue"]
    WORK["My Assigned Work"]
    DETAILS["Request Details and History"]

    LOGIN --> SESSION
    SESSION --> ROLE

    ROLE -->|Intake Staff| INTAKE
    ROLE -->|Coordinator| COORD
    ROLE -->|Technician| TECH

    INTAKE --> CUSTOMER
    INTAKE --> CREATE
    INTAKE --> QUEUE

    COORD --> CUSTOMER
    COORD --> QUEUE

    TECH --> WORK

    QUEUE --> DETAILS
    WORK --> DETAILS
```

### 20.2 Proposed Application Routes

| Route | Page |
|---|---|
| `/login` | Staff login |
| `/dashboard` | Role-based dashboard |
| `/customers` | Customer directory |
| `/customers/new` | Customer registration |
| `/customers/[id]` | Customer details and service locations |
| `/requests` | Service request queue |
| `/requests/new` | Service request creation |
| `/requests/[id]` | Request details and activity history |
| `/my-work` | Technician assigned work |

### 20.3 Component Responsibilities

| Component Category | Responsibility |
|---|---|
| UI Components | Reusable buttons, inputs, dialogs, and tables |
| Layout Components | Sidebar, header, and workspace layout |
| Customer Features | Customer forms and directory views |
| Location Features | Service location forms and selection |
| Request Features | Request forms, queue, and lifecycle actions |
| Authentication Provider | Staff identity and authentication state |
| API Client | Authenticated backend communication |
| Shared Utilities | Formatting and reusable helpers |

### 20.4 API Communication

A centralized API client shall handle:

- Backend base URL configuration.
- Authorization headers.
- JSON request serialization.
- Response parsing.
- Authentication failures.
- Validation error handling.
- Network errors.

### 20.5 Form Handling

Forms shall:

- Validate required input fields.
- Display backend validation messages.
- Prevent accidental repeated clicks during submission.
- Retain the client request ID during retries.
- Display successful confirmation only after backend persistence.
- Refresh affected views after successful mutations.

Disabling a submit button is a usability control and does not replace backend idempotency enforcement.

### 20.6 Role-Based Interface

The frontend shall display actions according to:

- Authenticated user role.
- Current request status.
- Current technician assignment.
- Relevant business conditions.

The backend remains responsible for enforcing every restricted operation.

---

## 21. Project Repository Structure

### 21.1 Root Structure

```text
service-request-management/
├── frontend/
├── backend/
├── docs/
├── docker-compose.yml
├── .gitignore
├── .env.example
└── README.md
```

The frontend and backend shall be maintained in a single Git repository.

Additional monorepo management tools are not required for the initial prototype.

### 21.2 Backend Structure

```text
backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── common/
│   │   ├── decorators/
│   │   ├── guards/
│   │   ├── filters/
│   │   └── enums/
│   ├── config/
│   ├── prisma/
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   └── modules/
│       ├── auth/
│       ├── users/
│       ├── customers/
│       ├── contacts/
│       ├── locations/
│       ├── requests/
│       ├── request-events/
│       ├── sla/
│       └── clock/
├── test/
│   ├── customers.e2e-spec.ts
│   ├── requests.e2e-spec.ts
│   ├── authorization.e2e-spec.ts
│   └── concurrency.e2e-spec.ts
├── .env.example
├── package.json
├── package-lock.json
├── tsconfig.json
└── Dockerfile
```

### 21.3 Requests Module Structure

```text
requests/
├── dto/
│   ├── create-request.dto.ts
│   ├── update-request.dto.ts
│   ├── update-status.dto.ts
│   ├── assign-request.dto.ts
│   └── request-query.dto.ts
├── policies/
│   ├── request-lifecycle.policy.ts
│   └── request-access.policy.ts
├── requests.controller.ts
├── requests.service.ts
├── requests.module.ts
└── requests.service.spec.ts
```

### 21.4 Frontend Structure

```text
frontend/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/
│   │   │       └── page.tsx
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx
│   │   │   ├── customers/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx
│   │   │   ├── requests/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx
│   │   │   └── my-work/
│   │   │       └── page.tsx
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   └── shared/
│   ├── features/
│   │   ├── auth/
│   │   ├── customers/
│   │   ├── locations/
│   │   └── requests/
│   ├── lib/
│   │   ├── api-client.ts
│   │   └── utils.ts
│   ├── providers/
│   │   └── auth-provider.tsx
│   ├── hooks/
│   └── types/
├── public/
├── .env.example
├── package.json
├── package-lock.json
└── Dockerfile
```

### 21.5 Documentation Structure

```text
docs/
├── requirements.md
├── architecture.md
├── database-design.md
├── er-diagram.md
├── lifecycle-rules.md
├── permission-matrix.md
├── api-documentation.md
├── test-plan.md
├── test-evidence.md
├── requirement-test-mapping.md
├── assumptions-and-limitations.md
└── ai-assistance.md
```

These structures represent the intended final organization.

Framework-generated configuration files and additional implementation files may be introduced during development.

---

## 22. Local Deployment Architecture

### 22.1 Deployment Overview

Docker Compose shall provide a reproducible local environment.

The proposed environment contains:

- Next.js frontend container.
- NestJS backend container.
- PostgreSQL database container.
- Persistent PostgreSQL volume.

```mermaid
flowchart TB
    BROWSER["Developer or Reviewer Browser"]

    subgraph Docker["Docker Compose Environment"]
        FRONTEND["Next.js Frontend - Port 3000"]
        BACKEND["NestJS Backend - Port 4000"]
        DB[("PostgreSQL - Port 5432")]
        VOLUME[("Persistent Volume")]

        BACKEND <-->|Internal Docker Network| DB
        DB --- VOLUME
    end

    BROWSER <-->|localhost:3000| FRONTEND
    BROWSER <-->|localhost:4000| BACKEND
```

Browser-based API requests shall use the host-accessible backend URL.

Container-to-container database communication shall use the internal Docker service name.

### 22.2 Proposed Service Configuration

| Service | Port | Access |
|---|---:|---|
| Frontend | 3000 | Local browser |
| Backend | 4000 | Local API access |
| Swagger | 4000 | Backend documentation route |
| PostgreSQL | 5432 | Internal Docker network by default |

### 22.3 Environment Configuration

The application shall use environment variables for:

- Database connection URL.
- Database credentials.
- JWT signing secret.
- JWT expiration configuration.
- Backend port.
- Allowed frontend origin.
- Frontend API base URL.
- Optional local demonstration clock configuration.

Environment variable templates shall be provided through `.env.example` files.

Actual secrets shall not be committed.

### 22.4 Database Initialization

The local environment shall support:

- Database readiness checks.
- Database migrations.
- Seed data execution.
- Repeatable environment initialization.
- Documented reset procedures.

Database readiness shall be verified before migration or application startup operations that require a database connection.

### 22.5 Proposed Startup Command

```bash
docker compose up --build
```

Migration, seed, and reset commands shall be documented in `README.md` after implementation.

The startup command and container configuration remain unverified until the deployment environment is implemented and tested.

### 22.6 Deployment Boundaries

The initial prototype does not require:

- Production cloud hosting.
- Kubernetes.
- Distributed message brokers.
- Managed database services.
- External authentication providers.
- Paid third-party services.

---

## 23. Testing Architecture

### 23.1 Testing Strategy

The verification strategy shall include:

- Unit testing.
- API integration testing.
- Database integration testing.
- Concurrency testing.
- Authorization testing.
- Manual UI verification.
- Fresh environment setup verification.

```mermaid
flowchart TD
    TEST["Verification Strategy"]

    UNIT["Unit Tests"]
    API["API Integration Tests"]
    DB["Database Integration Tests"]
    CONCURRENCY["Concurrency Tests"]
    UI["Manual UI Verification"]
    SETUP["Fresh Setup Verification"]

    TEST --> UNIT
    TEST --> API
    TEST --> DB
    TEST --> CONCURRENCY
    TEST --> UI
    TEST --> SETUP

    UNIT --> JEST["Jest"]
    API --> SUPERTEST["Jest and Supertest"]
    DB --> TESTDB["Isolated PostgreSQL Database"]
    CONCURRENCY --> SESSIONS["Independent Requests"]
```

### 23.2 Unit Testing

Unit tests shall verify:

- SLA duration calculations.
- SLA boundary conditions.
- Contact normalization.
- Lifecycle transition rules.
- Technician eligibility.
- Authorization policy functions.
- Required resolution notes.

### 23.3 API Integration Testing

API integration tests shall verify:

- Customer creation.
- Service location creation.
- Customer-location ownership validation.
- Request creation.
- Idempotent request submission.
- Authorized lifecycle transitions.
- Unauthorized access rejection.
- Queue filtering and pagination.
- Status count consistency.

### 23.4 Database Integration Testing

Database tests shall verify:

- Foreign key constraints.
- Unique constraints.
- Atomic transactions.
- Request-event consistency.
- Preservation of existing records after failed mutations.

An isolated PostgreSQL test database shall be used for persistence-related verification.

Tests shall not modify normal demonstration data.

### 23.5 Concurrency Testing

Concurrency tests shall use at least two independent API requests or sessions.

Required scenarios include:

- Concurrent submissions with the same client request ID.
- Concurrent conflicting lifecycle mutations.
- Resolution attempted during technician reassignment.

Verification shall inspect both API responses and persisted database state.

### 23.6 Deterministic SLA Testing

The injected clock shall support verification:

- Immediately before the SLA deadline.
- Exactly at the SLA deadline.
- Immediately after the SLA deadline.
- For resolved requests.
- For closed requests.
- Across all three priority durations.

### 23.7 UI Verification

Manual or automated UI checks shall verify:

- Role-based navigation.
- Customer-specific location selection.
- Duplicate warnings.
- Validation feedback.
- Request confirmation.
- Technician assignment visibility.
- Progress and resolution forms.
- Request closure restrictions.
- Queue filters and status counts.

### 23.8 Test Evidence

Actual test execution results shall be recorded in `test-evidence.md`.

Each test shall include:

- Test ID.
- Preconditions.
- Action or input.
- Expected result.
- Actual result.
- Pass or fail status.

Unexecuted tests shall be identified as NOT EXECUTED.

No test shall be marked as passed without actual verification.

---

## 24. Architecture Decision Records

The following architecture decisions retain the identifiers established during Step 02.

All decisions describe the proposed architecture baseline and remain subject to implementation verification.

### ADR-01: Modular Monolith Architecture

**Status:** Selected for implementation.

**Context:** The assessment has a limited timeframe and a defined business scope.

**Decision:** Use a single modular NestJS backend rather than independent microservices.

**Rationale:** Reduce deployment, communication, transaction, and debugging complexity.

**Trade-off:** Modules cannot be deployed independently.

### ADR-02: Next.js and NestJS

**Status:** Selected for implementation.

**Context:** The application requires a staff-facing interface and a structured backend.

**Decision:** Use Next.js for the frontend and NestJS for the backend.

**Rationale:** Provide clear separation between presentation and business logic while using TypeScript across both applications.

**Trade-off:** Two application processes require separate configuration and API integration.

### ADR-03: PostgreSQL Database

**Status:** Selected for implementation.

**Context:** The system requires relational integrity and reliable concurrent mutations.

**Decision:** Use PostgreSQL as the persistent relational database.

**Rationale:** Support foreign keys, unique constraints, transactions, and concurrency control.

**Trade-off:** Requires database setup and schema migration management.

### ADR-04: Prisma ORM

**Status:** Selected for implementation.

**Context:** The backend requires maintainable database access.

**Decision:** Use Prisma for schema management, migrations, queries, and transactions.

**Rationale:** Provide type-safe database operations and reduce repetitive persistence code.

**Trade-off:** Advanced database features may require custom migrations or SQL.

### ADR-05: REST API Communication

**Status:** Selected for implementation.

**Context:** The frontend and backend require a clear communication contract.

**Decision:** Use REST endpoints with JSON request and response bodies.

**Rationale:** Align with the mandatory endpoint contracts and simplify API testing and documentation.

**Trade-off:** Multiple endpoints may be required for related interface operations.

### ADR-06: JWT Authentication and RBAC

**Status:** Selected for implementation.

**Context:** The system requires authenticated staff identities and restricted operations.

**Decision:** Use JWT authentication, bcrypt password hashing, role guards, and service-level ownership checks.

**Rationale:** Provide explicit and testable access restrictions.

**Trade-off:** Token expiration and current account status must be managed correctly.

### ADR-07: Centralized Lifecycle Policy

**Status:** Selected for implementation.

**Context:** Multiple operations may modify request status and assignment.

**Decision:** Implement centralized lifecycle and access policies.

**Rationale:** Prevent inconsistent or duplicated transition rules.

**Trade-off:** Policy changes require coordinated verification of affected operations.

### ADR-08: Injected Clock

**Status:** Selected for implementation.

**Context:** SLA behavior must be verified at exact deadline boundaries.

**Decision:** Introduce a clock abstraction with system and controlled implementations.

**Rationale:** Enable deterministic tests without waiting for actual deadlines.

**Trade-off:** Time-dependent business logic must consistently use the injected provider.

### ADR-09: Database-Level Unique Constraints

**Status:** Selected for implementation.

**Context:** Concurrent submissions may bypass application-level existence checks.

**Decision:** Enforce unique request references and client request IDs in PostgreSQL.

**Rationale:** Prevent duplicate persisted requests under concurrent execution.

**Trade-off:** Unique constraint conflicts require explicit error and replay handling.

### ADR-10: Atomic Database Transactions

**Status:** Selected for implementation.

**Context:** Request mutations and activity history must remain consistent.

**Decision:** Persist related changes within a single database transaction.

**Rationale:** Prevent partial persistence when an operation fails.

**Trade-off:** Transaction boundaries and transaction client usage require careful implementation.

### ADR-11: Optimistic Concurrency Control

**Status:** Selected for implementation.

**Context:** Coordinators and technicians may modify the same request concurrently.

**Decision:** Use version-based conditional updates.

**Rationale:** Reject stale mutations and prevent conflicting request states.

**Trade-off:** Conflicting operations may require the user to refresh and retry.

### ADR-12: Docker Compose

**Status:** Selected for implementation.

**Context:** The reviewer must be able to reproduce the application environment.

**Decision:** Use Docker Compose for local application and database services.

**Rationale:** Reduce environment-specific setup differences.

**Trade-off:** Docker must be available on the demonstration machine, or an alternative local setup must be documented.

### ADR-13: RequestEvent Activity History

**Status:** Selected for implementation.

**Context:** The assessment requires chronological request activity history.

**Decision:** Maintain a dedicated RequestEvent entity associated with each request.

**Rationale:** Preserve a traceable record of assignments, status changes, progress, and completion.

**Trade-off:** Event persistence and chronological ordering require additional database operations.

### ADR-14: Single Git Repository

**Status:** Selected for implementation.

**Context:** The assessment requires a repository containing the application and documentation.

**Decision:** Maintain frontend, backend, and documentation within one Git repository.

**Rationale:** Simplify version control, setup instructions, and final submission.

**Trade-off:** Frontend and backend changes share a common repository history.

---

## 25. Requirement-to-Architecture Mapping

| Requirement | Architectural Component | Related ADR |
|---|---|---|
| FR-01 to FR-09 | Customers and Contacts Modules | ADR-01, ADR-03 |
| FR-10 to FR-14 | Locations Module and relational constraints | ADR-03, ADR-04 |
| FR-15 to FR-21 | Requests Module and idempotency mechanism | ADR-09, ADR-10 |
| FR-22 to FR-24 | Requests Service and lifecycle policy | ADR-07 |
| FR-25 to FR-32 | Requests Service, Users Module, and access policies | ADR-06, ADR-07 |
| FR-33 to FR-34 | Request Events Module | ADR-10, ADR-13 |
| FR-35 to FR-42 | Queue queries and pagination | ADR-03, ADR-04 |
| FR-43 to FR-45 | SLA and Clock Modules | ADR-08 |
| FR-46 to FR-51 | Authentication and authorization architecture | ADR-06 |
| BR-33 | Atomic database transactions | ADR-10 |
| BR-34 | Unique constraints and optimistic concurrency control | ADR-09, ADR-11 |
| BR-35 | Shared filtering and count queries | ADR-03, ADR-04 |
| NFR-01 | JWT, RBAC, and ownership validation | ADR-06 |
| NFR-02 to NFR-04 | PostgreSQL integrity and transaction mechanisms | ADR-03, ADR-09, ADR-10, ADR-11 |
| NFR-05 | Dependency injection and controlled clock | ADR-08 |
| NFR-06 | Modular and layered architecture | ADR-01, ADR-07 |
| NFR-07 and NFR-10 | Docker Compose and repository structure | ADR-12, ADR-14 |
| NFR-08 | Frontend components and error handling | ADR-02, ADR-05 |
| NFR-09 | Fictional seed fixtures | ADR-03 |
| NFR-11 | API and repository documentation | ADR-05, ADR-14 |
| NFR-12 | Environment-based configuration | ADR-06, ADR-12 |

### 25.1 Acceptance Criteria Mapping

| Acceptance Criterion | Architectural Solution | Initial Test Cases |
|---|---|---|
| AC-01 | Customer-location ownership validation and database relationship constraints | TC-01, TC-02 |
| AC-02 | JWT, RBAC, ownership checks, and lifecycle policy | TC-03 to TC-06 |
| AC-03 | SLA Service and injected Clock provider | TC-07 to TC-11 |
| AC-04 | Client request ID, database uniqueness, and transaction-safe replay handling | TC-12, TC-13 |

The complete requirement-to-test mapping shall be maintained in `requirement-test-mapping.md`.

---

## 26. Architectural Risks and Mitigation

| Risk | Potential Impact | Proposed Mitigation |
|---|---|---|
| Duplicate concurrent submissions | Multiple service requests | Unique client request ID |
| Cross-customer location selection | Invalid data relationships | Backend ownership validation and relational constraints |
| Unauthorized technician access | Exposure of restricted requests | RBAC and ownership checks |
| Missing resolution notes | Invalid request completion | Centralized lifecycle policy |
| Incorrect SLA boundary comparison | Incorrect overdue indicators | Injected clock and deterministic tests |
| Partial database mutation | Inconsistent request history | Atomic transactions |
| Concurrent status updates | Invalid lifecycle state | Optimistic concurrency control |
| Inconsistent filtered counts | Incorrect queue information | Shared predicates and consistent evaluation snapshot |
| Exposed application secrets | Unauthorized access | Environment variables and Git exclusions |
| Setup differences | Failed independent demonstration | Docker Compose and documented setup |
| Excessive implementation scope | Incomplete core functionality | Prioritize mandatory assessment requirements |
| Unverified AI-generated code | Incorrect or insecure behavior | Candidate review and actual test execution |

---

## 27. Assumptions and Architectural Limitations

### 27.1 Assumptions

The proposed architecture assumes that:

- The application is intended for a single fictional field service company.
- Staff accounts are created through seed data.
- An active Technician account satisfies the initial eligibility policy.
- SLA durations use continuous calendar hours.
- UTC is used for timestamp storage and SLA calculations.
- Customer hard deletion is not exposed.
- Request progress is represented through activity events.
- The CLOSED state is terminal.
- Reassignment occurs while a request is ASSIGNED.
- The system is demonstrated in a local environment.

### 27.2 Architectural Limitations

The initial prototype does not include:

- Customer self-service access.
- Public staff registration.
- Persistent refresh-token sessions.
- Distributed service deployment.
- Real-time GPS tracking.
- External notification services.
- Production cloud infrastructure.
- Multi-tenant data isolation.
- Advanced operational monitoring.
- Production-scale performance guarantees.

These are deliberate scope limitations rather than verified implementation failures.

Actual implementation limitations and unfinished features shall be recorded separately in `assumptions-and-limitations.md`.

### 27.3 Pending Design Details

The following items shall be finalized during subsequent design stages:

- Physical database schema.
- Contact ownership and normalization details.
- Exact customer-location database constraints.
- Reference generation mechanism.
- Final permission matrix.
- Permitted request correction fields.
- Idempotency payload comparison strategy.
- Priority correction and SLA recalculation policy.
- API DTOs and response contracts.
- Dependency versions.
- Final seed and reset procedures.

---

## 28. Current Implementation Status

This document represents the proposed system architecture.

| Area | Current Status |
|---|---|
| Requirements Analysis | Drafted |
| Architecture Design | Drafted |
| Initial Repository Folder Structure | Created |
| Database Design | Pending |
| Framework Initialization | Pending |
| Backend Implementation | Pending |
| Frontend Implementation | Pending |
| Docker Configuration | Pending |
| Automated Testing | Not Executed |
| Manual Verification | Not Executed |
| Final Demonstration | Pending |

Architecture diagrams and code examples describe intended behavior.

They do not constitute evidence that the application has been implemented or successfully tested.

---

## 29. Related Documentation

| Document | Purpose |
|---|---|
| `requirements.md` | Requirements and business rules baseline |
| `database-design.md` | Physical database design |
| `er-diagram.md` | Final entity relationship diagram |
| `lifecycle-rules.md` | Detailed request transition rules |
| `permission-matrix.md` | Role and ownership permissions |
| `api-documentation.md` | REST API contracts |
| `test-plan.md` | Verification strategy |
| `test-evidence.md` | Actual test execution results |
| `requirement-test-mapping.md` | Requirement traceability |
| `assumptions-and-limitations.md` | Assumptions and known limitations |
| `ai-assistance.md` | AI and tool assistance disclosure |

---

## 30. Reference

Neirah Tech Solution. *Customer and Service Request Management: Candidate Task Brief, SE-03 / Software Engineering*. Technical Recruitment Assessment, Sections 1–12, pp. 1–4.

Source document: `SE-03_customer_and_service_request_management.pdf`

Related internal document: `requirements.md`, Version 1.0.

---

## 31. Revision History

| Version | Date | Description |
|---|---|---|
| 1.0 | 22 December 2026 | Initial proposed system architecture based on the SE-03 assessment and requirements baseline. |

---

**End of Document**