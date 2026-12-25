# ServiceDesk — Entity Relationship Diagram

**Assessment:** SE-03 — Customer and Service Request Management\
**Database:** PostgreSQL\
**ORM:** Prisma ORM\
**Diagram Type:** Logical and Physical Entity Relationship Model\
**Document Status:** Implemented

---

## 1. Introduction

This document describes the entity relationships implemented in the ServiceDesk relational database.

The model supports customer registration, multiple service locations, contact management, role-based request processing, technician assignment, SLA monitoring, and chronological request activity history.

The ER diagram is based on the implemented Prisma schema and applied PostgreSQL migrations.

## 2. Related Documents

- [Requirements Analysis](requirements.md)
- [System Architecture](architecture.md)
- [Database Design](database-design.md)
- [Assumptions and Limitations](assumptions-and-limitations.md)

## 3. Complete Entity Relationship Diagram

```mermaid
erDiagram
    CUSTOMER ||--o{ CONTACT : has
    CUSTOMER ||--o{ SERVICE_LOCATION : owns
    CUSTOMER ||--o{ REQUEST : submits

    SERVICE_LOCATION |o--o{ CONTACT : associated_with
    SERVICE_LOCATION ||--o{ REQUEST : receives

    USER ||--o{ REQUEST : creates
    USER |o--o{ REQUEST : assigned_to

    REQUEST ||--o{ REQUEST_EVENT : records

    USER ||--o{ REQUEST_EVENT : performs
    USER |o--o{ REQUEST_EVENT : previous_technician
    USER |o--o{ REQUEST_EVENT : new_technician

    CUSTOMER {
        uuid id PK
        text ref UK
        text name
        CustomerStatus status
        timestamptz createdAt
        timestamptz updatedAt
    }

    CONTACT {
        uuid id PK
        uuid customerId FK
        uuid serviceLocationId FK "Nullable"
        text name
        text phone "Nullable"
        text email "Nullable"
        boolean isPrimary
        timestamptz createdAt
        timestamptz updatedAt
    }

    SERVICE_LOCATION {
        uuid id PK
        uuid customerId FK "Unique together with id"
        text label
        text address
        timestamptz createdAt
        timestamptz updatedAt
    }

    USER {
        uuid id PK
        text name
        text email UK
        text passwordHash
        UserRole role
        boolean isActive
        timestamptz createdAt
        timestamptz updatedAt
    }

    REQUEST {
        uuid id PK
        text reference UK
        uuid clientRequestId UK
        text creationFingerprint
        uuid customerId FK
        uuid serviceLocationId FK
        uuid createdById FK
        uuid assignedTechnicianId FK "Nullable"
        text category
        text title
        text description
        Priority priority
        RequestStatus status
        timestamptz createdAt
        timestamptz dueAt
        timestamptz updatedAt
        text resolutionNotes "Nullable"
        timestamptz resolvedAt "Nullable"
        timestamptz closedAt "Nullable"
        int version
    }

    REQUEST_EVENT {
        uuid id PK
        uuid requestId FK
        uuid actorId FK
        RequestEventType type
        int sequence "Unique together with requestId"
        RequestStatus fromStatus "Nullable"
        RequestStatus toStatus "Nullable"
        uuid previousTechnicianId FK "Nullable"
        uuid newTechnicianId FK "Nullable"
        text notes "Nullable"
        jsonb metadata "Nullable"
        timestamptz occurredAt
    }
```

## 4. Diagram Notation

| Symbol / Abbreviation | Meaning |
|---|---|
| PK | Primary Key |
| FK | Foreign Key |
| UK | Unique Key |
| Zero or one | Optional single relationship |
| Exactly one | Mandatory single relationship |
| Zero or many | Optional collection of related records |

Entity names are displayed in uppercase for diagram readability. The implemented Prisma model and PostgreSQL table names use Customer, Contact, ServiceLocation, User, Request, and RequestEvent.

Timestamp attributes are implemented using TIMESTAMPTZ(3).

## 5. Entity Responsibilities

| Entity | Responsibility |
|---|---|
| Customer | Stores customer identity, reference, and status. |
| Contact | Stores customer and location contact information. |
| ServiceLocation | Stores service addresses belonging to customers. |
| User | Stores staff accounts, roles, and password hashes. |
| Request | Stores service request details, assignment, lifecycle status, and SLA deadline. |
| RequestEvent | Stores chronological request activity and accountability information. |

The five business entities specified by the assessment are implemented. The User entity extends the model to support staff authentication and authorization.

## 6. Relationship Definitions

| Relationship ID | Parent | Child | Cardinality | Description |
|---|---|---|---|---|
| REL-01 | Customer | Contact | 1:N | A customer may have multiple contacts. |
| REL-02 | Customer | ServiceLocation | 1:N | A customer may own multiple service locations. |
| REL-03 | Customer | Request | 1:N | A customer may have multiple service requests. |
| REL-04 | ServiceLocation | Contact | 0..1:N | A contact may optionally belong to a specific service location. |
| REL-05 | ServiceLocation | Request | 1:N | Each request must refer to one service location. |
| REL-06 | User | Request | 1:N | Each request is created by one staff user. |
| REL-07 | User | Request | 0..1:N | Each request has at most one assigned technician at a given time. |
| REL-08 | Request | RequestEvent | 1:N | A request may have multiple activity history records. |
| REL-09 | User | RequestEvent | 1:N | Each activity event is associated with one acting user. |
| REL-10 | User | RequestEvent | 0..1:N | An event may identify a previous technician. |
| REL-11 | User | RequestEvent | 0..1:N | An event may identify a new technician. |

Relationship IDs are local to this ER diagram document and do not replace the previously defined requirement IDs.

## 7. Composite Foreign Key Relationships

A service location must belong to the customer associated with a service request.

The following composite unique constraint is defined in ServiceLocation:

    UNIQUE (customerId, id)

The Request entity references this combination through:

    FOREIGN KEY (customerId, serviceLocationId)
    REFERENCES ServiceLocation (customerId, id)

The Contact entity uses the same ownership-aware relationship when a service location is specified.

This design prevents cross-customer service location associations at the database level.

## 8. Unique Constraints

| Entity | Unique Attribute or Combination |
|---|---|
| Customer | ref |
| ServiceLocation | customerId, id |
| User | email |
| Request | reference |
| Request | clientRequestId |
| RequestEvent | requestId, sequence |

All entities additionally have a UUID primary key.

A partial unique PostgreSQL index allows at most one primary Contact per Customer.

## 9. Data Integrity Rules

The entity relationship model is supported by the following database and application responsibilities:

- Every service location must belong to a customer.
- Every request must reference a valid customer and a location belonging to that customer.
- Every request must have a valid creator.
- A request may be unassigned during initial intake and triage.
- Assigned, resolved, and closed requests must have an assigned technician.
- Resolved and closed requests must contain resolution notes and a resolution timestamp.
- Every request event must have an acting user.
- Request event sequence numbers must be positive and unique within the request.
- Historical records are protected by restrictive foreign key actions.

The database enforces structural integrity. Role-specific access, permitted status transitions, technician eligibility, and mandatory event creation must also be enforced by the backend.

## 10. Normalization

The design separates customers, contacts, service locations, staff accounts, requests, and activity history into distinct entities to reduce unnecessary duplication.

### First Normal Form

Attributes use atomic values, and repeating groups such as customer locations and contacts are represented as separate records.

### Second Normal Form

Non-key attributes depend on the corresponding entity's primary key.

### Third Normal Form

Customer details, service location details, and staff information are stored independently rather than repeatedly embedded in service request records.

The model is designed according to Third Normal Form principles for its core relational entities.

Intentional derived or historical information, including SLA deadlines, payload fingerprints, and event snapshots, supports business operations and accountability.

## 11. Implementation References

| Component | Location |
|---|---|
| Prisma schema | backend/prisma/schema.prisma |
| Initial migration | backend/prisma/migrations/20261222133509_init/migration.sql |
| Business constraints migration | backend/prisma/migrations/20261222133528_business_constraints/migration.sql |
| Seed script | backend/prisma/seed.ts |
| Database service | backend/src/database/prisma.service.ts |
| Database module | backend/src/database/database.module.ts |

## 12. Implementation Verification

The implemented database contains the following six business and supporting entities:

- Customer
- Contact
- ServiceLocation
- User
- Request
- RequestEvent

A separate _prisma_migrations table is maintained internally by Prisma and is intentionally excluded from the business ER diagram.

Database migration execution, constraint creation, and sample data insertion have been verified.

The seeded customer-location relationships were confirmed through direct PostgreSQL queries.

The subsequent E2E suite passed AC01-02 (cross-customer location rejection), AC02-01 (authorization, lifecycle and event history), and AC04-02 (concurrent idempotent creation). See [Test Evidence](test-evidence.md). Dedicated transaction failure injection and conflicting lifecycle-update tests remain unexecuted. The diagram describes the implemented Prisma schema; browser rendering and fresh-installation verification are separate checks.

## 13. Conclusion

The implemented entity relationship model provides a consistent relational foundation for the ServiceDesk system.

The design supports customer-owned service locations, staff accountability, request lifecycle management, and chronological activity tracking while protecting critical data relationships through database constraints.
