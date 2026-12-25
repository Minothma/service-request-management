# ServiceDesk — Database Design

**Assessment:** SE-03 — Customer and Service Request Management\
**Database:** PostgreSQL 16.16\
**ORM:** Prisma ORM 7.10.1\
**Architecture:** Modular Monolith\
**Document Status:** Implemented database design

---

## 1. Introduction

This document describes the relational database design implemented for the ServiceDesk Customer and Service Request Management System.

The design supports customer registration, multiple service locations, contact management, service request intake, staff assignment, request lifecycle management, SLA monitoring, idempotent request creation, and chronological activity history.

The database is implemented using PostgreSQL, with Prisma ORM providing type-safe access from the NestJS backend.

## 2. Related Documents

- [Requirements Analysis](requirements.md)
- [System Architecture](architecture.md)
- [Assumptions and Limitations](assumptions-and-limitations.md)
- [Entity Relationship Diagram](er-diagram.md)
- [Lifecycle Rules](lifecycle-rules.md)
- [Permission Matrix](permission-matrix.md)
- [AI Assistance Disclosure](ai-assistance.md)

## 3. Database Technology

| Component | Implementation |
|---|---|
| Database engine | PostgreSQL 16.16 |
| Database name | servicedesk |
| ORM | Prisma ORM 7.10.1 |
| Database driver | PostgreSQL driver adapter |
| Container image | postgres:16-alpine |
| Host port | 5433 |
| Container port | 5432 |
| Database schema | public |
| Primary key strategy | UUID |
| Timestamp strategy | UTC-based timestamp with time zone |
| Migration strategy | Prisma Migrate with custom SQL |

Database credentials are provided through environment variables and must not be committed to version control.

## 4. Database Design Objectives

- Maintain relational data integrity.
- Prevent cross-customer service location associations.
- Support multiple contacts and locations per customer.
- Prevent duplicate service request creation.
- Preserve service request history.
- Support role-based access control.
- Enable SLA monitoring and efficient queue filtering.
- Support reproducible development and testing environments.

## 5. Entity Overview

| Entity | Purpose |
|---|---|
| Customer | Stores customer identity and account status. |
| Contact | Stores customer-level and location-level contact information. |
| ServiceLocation | Stores service addresses belonging to customers. |
| User | Stores staff accounts and roles. |
| Request | Stores service requests, assignments, deadlines, and resolution details. |
| RequestEvent | Stores chronological service request activity. |

The first five business entities required by the assessment are Customer, Contact, ServiceLocation, Request, and RequestEvent. The User entity is an additional design decision supporting authentication, authorization, assignment, and accountability.

## 6. Data Dictionary

### 6.1 Customer

| Attribute | Database Type | Constraint / Purpose |
|---|---|---|
| id | UUID | Primary key |
| ref | TEXT | Unique customer reference |
| name | TEXT | Required customer name |
| status | CustomerStatus | Defaults to ACTIVE |
| createdAt | TIMESTAMPTZ(3) | Creation timestamp |
| updatedAt | TIMESTAMPTZ(3) | Last update timestamp |

Customer phone and email details are stored through the associated primary Contact record rather than duplicated in the Customer table.

### 6.2 Contact

| Attribute | Database Type | Constraint / Purpose |
|---|---|---|
| id | UUID | Primary key |
| customerId | UUID | Required customer foreign key |
| serviceLocationId | UUID | Optional location association |
| name | TEXT | Required contact name |
| phone | TEXT | Nullable normalized phone number |
| email | TEXT | Nullable normalized email address |
| isPrimary | BOOLEAN | Defaults to false |
| createdAt | TIMESTAMPTZ(3) | Creation timestamp |
| updatedAt | TIMESTAMPTZ(3) | Last update timestamp |

A contact may belong directly to a customer or be associated with one of that customer's service locations.

### 6.3 ServiceLocation

| Attribute | Database Type | Constraint / Purpose |
|---|---|---|
| id | UUID | Primary key |
| customerId | UUID | Required customer foreign key |
| label | TEXT | Required location label |
| address | TEXT | Required service address |
| createdAt | TIMESTAMPTZ(3) | Creation timestamp |
| updatedAt | TIMESTAMPTZ(3) | Last update timestamp |

A composite unique constraint on customerId and id supports ownership-aware foreign key relationships.

### 6.4 User

| Attribute | Database Type | Constraint / Purpose |
|---|---|---|
| id | UUID | Primary key |
| name | TEXT | Required staff name |
| email | TEXT | Unique login identifier |
| passwordHash | TEXT | Hashed password |
| role | UserRole | Required staff role |
| isActive | BOOLEAN | Defaults to true |
| createdAt | TIMESTAMPTZ(3) | Creation timestamp |
| updatedAt | TIMESTAMPTZ(3) | Last update timestamp |

Passwords are hashed using bcrypt-compatible password hashing. Plain-text passwords are not stored in the database.

### 6.5 Request

| Attribute | Database Type | Constraint / Purpose |
|---|---|---|
| id | UUID | Primary key |
| reference | TEXT | Unique request reference |
| clientRequestId | UUID | Unique idempotency identifier |
| creationFingerprint | TEXT | Hash of the creation payload |
| customerId | UUID | Customer foreign key |
| serviceLocationId | UUID | Customer-owned service location |
| createdById | UUID | Request creator foreign key |
| assignedTechnicianId | UUID | Optional technician foreign key |
| category | TEXT | Service type or category |
| title | TEXT | Request title |
| description | TEXT | Detailed request description |
| priority | Priority | Required priority |
| status | RequestStatus | Defaults to NEW |
| createdAt | TIMESTAMPTZ(3) | Explicit creation timestamp |
| dueAt | TIMESTAMPTZ(3) | Calculated SLA deadline |
| updatedAt | TIMESTAMPTZ(3) | Last update timestamp |
| resolutionNotes | TEXT | Nullable resolution information |
| resolvedAt | TIMESTAMPTZ(3) | Nullable resolution timestamp |
| closedAt | TIMESTAMPTZ(3) | Nullable closure timestamp |
| version | INTEGER | Optimistic concurrency field |

### 6.6 RequestEvent

| Attribute | Database Type | Constraint / Purpose |
|---|---|---|
| id | UUID | Primary key |
| requestId | UUID | Request foreign key |
| actorId | UUID | Acting user foreign key |
| type | RequestEventType | Activity classification |
| sequence | INTEGER | Per-request event ordering |
| fromStatus | RequestStatus | Optional previous status |
| toStatus | RequestStatus | Optional resulting status |
| previousTechnicianId | UUID | Optional previous technician |
| newTechnicianId | UUID | Optional new technician |
| notes | TEXT | Optional activity notes |
| metadata | JSONB | Optional structured activity details |
| occurredAt | TIMESTAMPTZ(3) | Event timestamp |

The combination of requestId and sequence is unique.

## 7. Enumerations

### UserRole

- INTAKE_STAFF
- COORDINATOR
- TECHNICIAN

### CustomerStatus

- ACTIVE
- INACTIVE

### Priority

- LOW
- NORMAL
- URGENT

### RequestStatus

- NEW
- TRIAGED
- ASSIGNED
- RESOLVED
- CLOSED

### RequestEventType

- CREATED
- UPDATED
- STATUS_CHANGED
- ASSIGNED
- REASSIGNED
- PROGRESS_RECORDED
- RESOLVED
- CLOSED

## 8. Entity Relationships

| Parent Entity | Related Entity | Cardinality |
|---|---|---|
| Customer | Contact | One-to-many |
| Customer | ServiceLocation | One-to-many |
| Customer | Request | One-to-many |
| ServiceLocation | Contact | One-to-many |
| ServiceLocation | Request | One-to-many |
| User | Created Request | One-to-many |
| User | Assigned Request | One-to-many |
| User | Performed RequestEvent | One-to-many |
| User | Previous Technician Event | One-to-many |
| User | New Technician Event | One-to-many |
| Request | RequestEvent | One-to-many |

The service location association is optional for a Contact and mandatory for a Request. The assigned technician association is optional until assignment.

Foreign key constraints use restrictive referential actions to protect related historical records.

## 9. Cross-Customer Location Protection

Both Request and location-associated Contact records use composite foreign keys based on:

- customerId
- serviceLocationId

These reference the corresponding customerId and id combination in ServiceLocation.

This prevents records from referencing a service location that belongs to an unrelated customer, even if an invalid association reaches the database.

## 10. Database Constraints

The initial Prisma migration establishes primary keys, foreign keys, unique constraints, and standard indexes.

Additional PostgreSQL constraints are implemented in a separate SQL migration.

| Constraint / Index | Responsibility |
|---|---|
| contact_one_primary_per_customer | Allows at most one primary contact per customer. |
| contact_valid_details | Requires non-blank contact information and validates primary contact fields. |
| request_valid_resolution | Requires resolution notes and a resolution timestamp for RESOLVED and CLOSED requests. |
| request_valid_assignment | Ensures technician assignment is consistent with the request status. |
| request_valid_timing | Validates deadline, resolution, closure, and version values. |
| event_positive_sequence | Requires positive request event sequence numbers. |

The primary contact uniqueness rule does not guarantee that every customer has a primary contact. Customer registration must create the required contact through the application layer.

Role eligibility and permitted lifecycle transitions also require application-level validation.

## 11. Indexing Strategy

| Entity | Indexed Attributes |
|---|---|
| Customer | name |
| Customer | status |
| Contact | phone |
| Contact | email |
| Contact | customerId, serviceLocationId |
| User | role, isActive |
| Request | customerId, serviceLocationId |
| Request | createdById |
| Request | assignedTechnicianId, status |
| Request | status, dueAt |
| Request | priority, createdAt |
| Request | createdAt, id |
| RequestEvent | actorId |

Primary key constraints and unique constraints provide additional indexes.

The partial unique index on Contact enforces primary contact uniqueness without restricting the number of non-primary contacts.

## 12. Reference Number Generation

Two PostgreSQL sequences are implemented:

- customer_reference_seq
- request_reference_seq

Reference formats:

| Record | Example |
|---|---|
| Customer | CUS-000001 |
| Request | REQ-000001 |

Sequence-generated values support concurrent number allocation. The application generates formatted references using the allocated sequence value.

Unique constraints provide additional protection against reference duplication.

Sequence numbers are not guaranteed to be gapless because allocated values may remain consumed after a failed or rolled-back operation.

## 13. Idempotency Strategy

Request.clientRequestId contains a globally unique client-generated UUID.

Request.creationFingerprint stores a SHA-256 hash representing the request creation payload.

The intended behaviour is:

1. A new client request ID creates a new request.
2. Repeating an identical submission returns the existing request.
3. Reusing an identifier for a different payload is rejected.
4. Concurrent submissions are protected by database uniqueness.

The database fields, uniqueness constraint and API replay handling are implemented. AC04-01 and AC04-02 passed, verifying sequential replay, conflicts, and independent concurrent submissions with one persisted request and creation event.

## 14. SLA Deadline Design

| Priority | SLA Duration |
|---|---:|
| URGENT | 4 hours |
| NORMAL | 24 hours |
| LOW | 72 hours |

The deadline is calculated from the request creation timestamp using the relevant SLA duration.

A request is overdue when:

- The current time is strictly later than dueAt; and
- The request is neither RESOLVED nor CLOSED.

At exactly the due instant, the request is not overdue.

Overdue status is derived rather than stored as a permanent database field.

## 15. Timestamp Management

Timestamp fields use PostgreSQL TIMESTAMPTZ(3).

Explicit creation, deadline, resolution, and event timestamps enable the application to use a controllable clock.

The database seed uses the following fixed demonstration instant:

2026-01-15T12:00:00.000Z

The fixed instant supports reproducible SLA boundary tests. The application uses ClockService, including an optional fixed demonstration clock outside production. The E2E suite overrides the clock to test immediately before, exactly at, and after the deadline.

## 16. Concurrency and Transaction Design

The version field supports optimistic concurrency control. Lifecycle mutations use version-based conditional updates and record corresponding events in the same transaction.

Request mutations and corresponding RequestEvent records are written within a single database transaction.

A rejected operation is required to leave neither a partial request update nor an incomplete event history.

Database uniqueness and foreign keys provide structural protection. Transactional lifecycle services and concurrent idempotent request creation are implemented; AC01-02, AC02-01, AC04-01 and AC04-02 include persisted-state checks. Dedicated injected database failures and conflicting concurrent lifecycle updates remain untested.

## 17. Database Migration Management

### Migration 1

**Name:** 20261222133509_init

Creates the initial PostgreSQL schema, including tables, enumerations, foreign keys, unique constraints, and indexes.

### Migration 2

**Name:** 20261222133528_business_constraints

Adds custom CHECK constraints, the partial unique contact index, and reference number sequences.

Both migrations have been successfully applied.

### Migration Commands

Run from the backend directory:

    npx prisma migrate status --config prisma7.config.ts
    npx prisma migrate deploy --config prisma7.config.ts
    npx prisma generate --config prisma7.config.ts

Applied migration files must not be modified. Future database changes should be introduced through additional migrations.

## 18. Database Seed Data

The seed script is located at:

    backend/prisma/seed.ts

The seed command is configured in:

    backend/prisma7.config.ts

Seeded records:

| Entity | Record Count |
|---|---:|
| User | 4 |
| Customer | 3 |
| Contact | 7 |
| ServiceLocation | 4 |
| Request | 4 |
| RequestEvent | 11 |
| Total | 33 |

The seed includes:

- Three fictional customers.
- One customer with two service locations.
- All three staff roles.
- Two technician accounts.
- All three service priorities.
- Requests before, exactly at, and after their SLA deadline.
- A closed request.
- Stable client request identifiers.
- Chronological activity histories.

The seed script preserves existing fixture records when executed repeatedly. It does not reset modified demonstration records.

Run the seed from the backend directory after configuring DATABASE_URL and a local SEED_PASSWORD:

    npx prisma db seed --config prisma7.config.ts

## 19. Implementation Verification

### Database Infrastructure

| Verification | Result |
|---|---|
| PostgreSQL container | Healthy |
| Database connection | Successful |
| Business tables | 6 created |
| Applied migrations | 2 |
| Pending migrations | 0 |
| Custom CHECK constraints | 5 validated |
| Primary contact index | Present |
| Reference sequences | 2 present |
| Prisma Client generation | Successful |
| NestJS compilation | 0 errors |
| NestJS database connection | Successful |

### Customer Location Verification

| Customer | Expected Locations | Actual Locations | Result |
|---|---:|---:|---|
| Demo Customer Alpha | 2 | 2 | PASS |
| Demo Customer Beta | 1 | 1 | PASS |
| Demo Customer Gamma | 1 | 1 | PASS |

### SLA Fixture Verification

Evaluation clock: 2026-01-15T12:00:00.000Z

| Reference | Priority | Status | Expected Overdue | Actual Overdue | Result |
|---|---|---|---|---|---|
| REQ-000001 | URGENT | NEW | False | False | PASS |
| REQ-000002 | NORMAL | TRIAGED | False | False | PASS |
| REQ-000003 | LOW | ASSIGNED | True | True | PASS |
| REQ-000004 | NORMAL | CLOSED | False | False | PASS |

The results above were obtained through direct PostgreSQL queries.

Repeated seed execution preserved the same record counts.

These checks verify database setup and fixture consistency. They do not constitute complete end-to-end acceptance testing.

## 20. Requirement Traceability

| Assessment Reference | Database Design Support |
|---|---|
| Section 2.1 | Customer, Contact, ServiceLocation and ownership constraints |
| Section 2.2 | Request, priority, unique references and client request IDs |
| Section 2.3 | User, assignment, resolution constraints and RequestEvent |
| Section 2.4 | Request deadline fields and queue indexes |
| Section 5 | Reproducible seed data and SLA boundary fixtures |
| Acceptance Criterion 01 | Composite customer-location foreign keys |
| Acceptance Criterion 02 | Resolution constraints and staff role model |
| Acceptance Criterion 03 | UTC deadline fields and derived overdue calculation |
| Acceptance Criterion 04 | Unique client request identifiers and creation fingerprints |

Detailed requirement-to-test mappings are maintained separately.

## 21. Current Implementation and Remaining Verification

The database schema, migrations, seed data, customer/location services, normalization, JWT authorization, request lifecycle, idempotency, event recording, clock and queue queries are implemented.

The recorded acceptance tests passed AC-01 through AC-04. Each acceptance test and its database assertions are described in [Test Evidence](test-evidence.md). The 20 unit and 11 E2E test results complement the original infrastructure and fixture checks in Section 19.

Remaining verification:

- Dedicated transaction failure injection (TC-17).
- Independent conflicting lifecycle mutations (TC-21).
- Dedicated customer deletion-attempt verification (TC-20 is partial).
- Independent evaluator-run setup on a separate host.

Database constraints complement, rather than replace, application permissions, eligibility rules and workflow validation. See [Assumptions and Limitations](assumptions-and-limitations.md) for other limitations.

## 22. Conclusion

The ServiceDesk relational database provides a structured foundation for customer management and service request processing.

PostgreSQL constraints protect critical data relationships, while Prisma provides type-safe database access within the NestJS modular monolith architecture.

The implemented migration history and repeatable seed data support reproducible local development and the verified business workflow. Fresh-clone database setup, migrations, seed and browser smoke checks passed using a separate review database.
