# ServiceDesk — Customer and Service Request Management

A full-stack customer and service request management system developed for the
SE-03 Software Engineering Technical Assessment by Neirah Tech Solution.

ServiceDesk supports customer registration, service location management,
request intake, technician assignment, SLA monitoring, resolution,
closure, and chronological activity tracking through a role-based workflow.

## 1. Key Features

### Customer Management

- Customer registration with unique reference numbers
- Customer contact information and multiple service locations
- Phone number and email normalization
- Duplicate contact detection and warnings
- Active and inactive customer status
- Customer and location ownership validation

### Service Request Management

- Unique service request reference generation
- Idempotent request creation
- Request intake and triage
- Request detail correction before assignment
- Technician assignment and reassignment
- Technician progress recording
- Resolution and closure with mandatory notes
- Chronological request event history

### Service Queue and SLA

- Search, filtering, and pagination
- Priority and status filters
- Overdue request indicators
- Status counts matching current filters
- Role-specific request visibility
- Deterministic SLA testing through a controllable clock

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16.5.3 |
| UI library | React 19.3.1 |
| Styling | Tailwind CSS 4.3.3 |
| Backend | NestJS 11 |
| Programming language | TypeScript |
| ORM | Prisma 7.10.1 |
| Database | PostgreSQL 16 |
| Authentication | JWT and bcrypt |
| Containerization | Docker Compose |
| Automated testing | Jest and Supertest |
| Version control | Git and GitHub |

### Tested Development Environment

| Tool | Version |
|---|---|
| Node.js | 22.16.0 |
| npm | 10.9.2 |
| Docker | 29.2.0 |
| Docker Compose | 5.0.2 |
| NestJS CLI | 11.0.24 |
| Backend TypeScript | 5.9.3 |

Exact installed dependency versions are recorded in the frontend and
backend package-lock.json files.

## 3. System Architecture

The application follows a modular monolith architecture with a separate
frontend, REST API backend, and PostgreSQL database.

```mermaid
flowchart LR
    U[Office Staff and Technicians] --> F[Next.js Frontend]
    F --> BFF[Next.js API Proxy]
    BFF --> API[NestJS REST API]
    API --> A[Authentication and RBAC]
    API --> C[Customer Module]
    API --> R[Request Module]
    API --> US[User Module]
    C --> P[Prisma ORM]
    R --> P
    A --> P
    US --> P
    P --> DB[(PostgreSQL)]
    R --> CLK[Clock Service]
```

The backend is responsible for business rules, authorization, validation,
transaction management, and database persistence. The frontend provides
role-specific workspaces and communicates with the backend through an API
proxy.

## 4. Repository Structure

```text
service-request-management/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── common/
│   │   ├── database/
│   │   └── modules/
│   │       ├── auth/
│   │       ├── customers/
│   │       ├── requests/
│   │       └── users/
│   ├── test/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   ├── .env.example
│   └── package.json
├── docs/
├── .env.example
├── docker-compose.yml
└── README.md
```

## 5. User Roles

| Role | Responsibilities |
|---|---|
| Intake Staff | Register customers and locations, create requests, correct permitted details and triage requests |
| Coordinator | Review requests, assign or reassign technicians, and close resolved requests |
| Technician | View assigned requests, record progress, and resolve assigned work |

Authorization is enforced by the backend. Restricted frontend actions
are also controlled according to the authenticated user's role.

See [Permission Matrix](docs/permission-matrix.md) for detailed permissions.

## 6. Request Lifecycle

```mermaid
stateDiagram-v2
    [*] --> NEW
    NEW --> TRIAGED: Intake Staff
    TRIAGED --> ASSIGNED: Coordinator
    ASSIGNED --> ASSIGNED: Reassignment / Progress
    ASSIGNED --> RESOLVED: Assigned Technician
    RESOLVED --> CLOSED: Coordinator
    CLOSED --> [*]
```

Resolution requires non-empty resolution notes. Closure is allowed only
after resolution and requires a closure note.

Request mutations are recorded in the event history. Optimistic
version checks help prevent conflicting concurrent updates.

See [Lifecycle Rules](docs/lifecycle-rules.md).

## 7. SLA Policy

| Priority | SLA duration |
|---|---:|
| Urgent | 4 hours |
| Normal | 24 hours |
| Low | 72 hours |

Deadlines are calculated from the creation timestamp in UTC.

An open request is overdue only when the current time is strictly later
than its due time.

At the due instant itself, the request is not overdue.

Resolved and closed requests are excluded from overdue open work.

When the priority is corrected before assignment, the deadline is
recalculated using the original creation timestamp.

## 8. Local Setup Instructions

### 8.1 Prerequisites

Install the following software:

- Git
- Node.js and npm
- Docker Desktop with Docker Compose

Docker Desktop must be running before starting PostgreSQL.

The commands below are written for Windows PowerShell.

### 8.2 Clone the repository

Access to the repository is required if it is private.

```powershell
git clone https://github.com/Minothma/service-request-management.git
cd service-request-management
```

### 8.3 Configure environment variables

For a fresh installation, copy the example files:

```powershell
Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
```

Do not overwrite environment files in an existing installation.

Generate a local database password:

```powershell
node -e "console.log(require('node:crypto').randomBytes(24).toString('hex'))"
```

Replace `REPLACE_WITH_LOCAL_PASSWORD` in both the root `.env` file
and backend `.env` connection URL with the same generated password.

Generate a separate JWT secret:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set the generated value as `JWT_SECRET` in `backend/.env`.
The application requires a 64-character hexadecimal secret.

The root environment configuration uses PostgreSQL host port 5433.
The backend database URL must use the same port, database name,
username, and password.

The sample seed password is intended only for local fictional demo
accounts. Change it for any non-demonstration environment.

Never commit actual environment files, database passwords, or JWT secrets.

### 8.4 Start PostgreSQL

From the project root:

```powershell
docker compose up -d --wait db
docker compose ps
```

The PostgreSQL container should report a healthy status.

Default database configuration:

| Setting | Value |
|---|---|
| Host | 127.0.0.1 |
| Port | 5433 |
| Database | servicedesk |
| Username | servicedesk_user |

### 8.5 Install and initialize the backend

Open a PowerShell terminal in the `backend` directory.

```powershell
npm ci
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npx prisma db seed --config prisma7.config.ts
```

Database migrations create the required tables, relationships,
indexes, and constraints.

The seed initializes fictional users, customers, contacts, service
locations, requests, and request history.

Start the backend:

```powershell
npm run start:dev
```

The backend API is available at:

http://localhost:4000

### 8.6 Install and start the frontend

Open a separate PowerShell terminal in the `frontend` directory.

```powershell
npm ci
$env:PORT = "3001"
npm run dev
```

Open the application at:

http://localhost:3001

Keep both the frontend and backend running while using the application.

## 9. Demonstration Accounts

The following fictional accounts are created by the seed script.

| Account | Role |
|---|---|
| intake@example.com | Intake Staff |
| coordinator@example.com | Coordinator |
| technician1@example.com | Technician |
| technician2@example.com | Technician |

Default demonstration password:

```text
ServiceDesk-Demo-2026!
```

All seeded account passwords are configured through `SEED_PASSWORD`
in the backend environment.

If the seed password was customized, use the configured value
instead of the sample password.

These accounts are intended for local assessment demonstrations only.

## 10. Demonstration Data

The initial seed includes:

- 4 fictional staff accounts
- 3 customers
- 7 contacts
- 4 service locations
- 4 service requests
- 11 request events

One customer has multiple service locations.

The seed includes all three priority levels and request records
for SLA boundary demonstrations.

To demonstrate the deterministic SLA conditions, set the following
in `backend/.env` before starting the backend:

```env
DEMO_CLOCK_ISO=2026-01-15T12:00:00.000Z
```

The initial request fixtures demonstrate:

| Reference | Status | SLA condition |
|---|---|---|
| REQ-000001 | NEW | Before due time |
| REQ-000002 | TRIAGED | Exactly at due time |
| REQ-000003 | ASSIGNED | After due time |
| REQ-000004 | CLOSED | Excluded from overdue open work |

Remove or comment out `DEMO_CLOCK_ISO` and restart the backend
to return to the current system time.

A configured demonstration clock is not permitted in production mode.

### Suggested Demonstration Workflow

1. Sign in as Intake Staff.
2. Register a fictional customer with two service locations.
3. Create a service request for one location.
4. Correct the request details and mark it as triaged.
5. Sign in as Coordinator and assign a technician.
6. Reassign the request to another technician.
7. Sign in as the assigned technician and record progress.
8. Resolve the request with resolution notes.
9. Sign in as Coordinator and close the resolved request.
10. Review the complete chronological event history.

Suggested failure demonstrations include invalid location ownership,
unauthorized lifecycle actions, missing resolution notes, and repeated
request submission.

### Recorded Demonstration

The recorded demonstration covers the main service request workflow, role-based operations, SLA monitoring, and failure scenarios.

- **Duration:** 4 minutes 58 seconds
- **Demo video:** [Watch the ServiceDesk demonstration](https://drive.google.com/file/d/1fjaTSzW3tXRy-qyIrDu4V2TuZ-kGZQMl/view?usp=sharing)

## 11. Running Automated Tests

### 11.1 Unit tests

From the `backend` directory:

```powershell
npm test -- --runInBand
```

The unit tests include SLA durations, boundary conditions,
and exclusion of resolved and closed requests from overdue results.

### 11.2 End-to-end acceptance tests

End-to-end tests use a dedicated PostgreSQL database named
`servicedesk_test`.

They must not run against the normal demonstration database.

For the first-time setup, run the following from the project root:

```powershell
docker compose exec -T db psql -U servicedesk_user -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE servicedesk_test OWNER servicedesk_user;"
```

Skip this database-creation command if `servicedesk_test` already exists.

Open a separate PowerShell terminal in the `backend` directory.

Configure the dedicated test database URL:

```powershell
$testDbUrl = @'
const fs = require('node:fs');
const dotenv = require('dotenv');

const config = dotenv.parse(fs.readFileSync('.env'));
const url = new URL(config.DATABASE_URL);

if (
  url.pathname !== '/servicedesk' ||
  !['localhost', '127.0.0.1'].includes(url.hostname)
) {
  throw new Error('Unexpected development database');
}

url.pathname = '/servicedesk_test';
process.stdout.write(url.toString());
'@ | node -

if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($testDbUrl)) {
    throw "Test database configuration failed"
}

$env:TEST_DATABASE_URL = $testDbUrl
$env:DATABASE_URL = $testDbUrl
$env:SEED_PASSWORD = "ServiceDesk-Test-2026!"
```

For the initial test database setup:

```powershell
npx prisma migrate deploy --config prisma7.config.ts
npx prisma db seed --config prisma7.config.ts
```

Run the acceptance tests:

```powershell
npm run test:e2e
```

The test setup validates the database configuration to prevent
accidental testing against the demonstration database.

Tests create isolated test records and may be repeated without
resetting the normal demonstration environment.

Close the dedicated test terminal after testing. Do not start
the normal backend server from that terminal while the test
database environment variables remain set.

### 11.3 Verified Test Results

| Test category | Passed | Total |
|---|---:|---:|
| Unit tests | 20 | 20 |
| End-to-end tests | 11 | 11 |
| Total | 31 | 31 |

The acceptance tests cover:

- AC-01: Customer and service location ownership
- AC-02: Request lifecycle and authorization
- AC-03: SLA and overdue filtering
- AC-04: Idempotent and concurrent request creation

See the [Test Evidence](docs/test-evidence.md) and
[Requirement-to-Test Mapping](docs/requirement-test-mapping.md).

## 12. API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/login` | Authenticate user |
| GET | `/auth/me` | Retrieve authenticated user |
| GET | `/users/technicians` | Retrieve eligible technicians |
| POST | `/customers` | Create customer |
| GET | `/customers` | Search and list customers |
| GET | `/customers/:id` | Retrieve customer details |
| PATCH | `/customers/:id` | Update customer information |
| POST | `/customers/check-duplicates` | Check duplicate contacts |
| GET | `/customers/:id/locations` | Retrieve customer locations |
| POST | `/customers/:id/locations` | Create service location |
| POST | `/requests` | Create service request |
| GET | `/requests` | Retrieve filtered service queue |
| GET | `/requests/:id` | Retrieve request and event history |
| PATCH | `/requests/:id` | Correct request details |
| PATCH | `/requests/:id/status` | Update request lifecycle |
| POST | `/requests/:id/progress` | Record technician progress |

Protected backend endpoints require a valid Bearer access token.

See [API Documentation](docs/api-documentation.md) for request
and response examples, validation rules, and error responses.

## 13. Security and Data Integrity

The implementation includes:

- JWT authentication with a 15-minute access token lifetime
- bcrypt password hashing
- Backend role-based authorization
- Request ownership restrictions
- DTO validation
- Customer and service location ownership checks
- HTTP-only frontend session cookies
- Request mutation origin validation
- Database transactions for request and event persistence
- Unique request references and client request IDs
- Optimistic concurrency control
- Chronological activity history
- Environment-based secret configuration

### Dependency Security Review

Both frontend and backend reported zero known vulnerabilities
when audited with:

```powershell
npm audit --omit=dev
```

The backend uses targeted npm overrides to patch the vulnerable
Prisma transitive dependencies:

- effect: 3.22.1
- mysql2: 3.25.0

Prisma CLI and Prisma Client remain at version 7.10.1.

The full backend dependency audit reported 19 moderate
vulnerabilities associated with development tooling, including
glob and minimatch dependency chains.

Breaking framework upgrades were not applied automatically.
These findings remain documented limitations.

The audit results describe the dependency state at the time
of verification and are not a guarantee of complete system security.

## 14. Build and Code Quality Checks

### Backend

```powershell
npm run build
npx tsc --noEmit -p tsconfig.json --pretty false
npx eslint "src/**/*.ts" "test/**/*.ts" --ignore-pattern "src/generated/**"
npm test -- --runInBand
```

### Frontend

```powershell
npm run build
npx tsc --noEmit --pretty false
npm run lint
```

The backend and frontend production builds, TypeScript checks,
and ESLint checks were successfully verified.

## 15. Stopping and Resetting the Environment

Stop the frontend and backend processes with `Ctrl+C`.

To stop PostgreSQL without deleting its data, run from the project root:

```powershell
docker compose down
```

### Resetting a Disposable Demonstration Environment

**Warning:** The following command permanently removes the local
PostgreSQL volume, including existing customer records, request
history, and the dedicated test database.

Only perform this reset on an intentionally disposable demonstration
installation. Back up any data that must be retained first.

```powershell
docker compose down --volumes
docker compose up -d --wait db
```

Then, from the `backend` directory:

```powershell
npx prisma migrate deploy --config prisma7.config.ts
npx prisma db seed --config prisma7.config.ts
```

Recreate the separate test database if end-to-end testing is required
after a full reset.

## 16. Known Limitations

- The application is designed as a locally runnable assessment prototype.
- JWT access tokens expire after 15 minutes; users authenticate again
  when a new session is required.
- Browser form submission identifiers are not persisted across full
  page reloads. The backend supports idempotency for repeated client IDs.
- Notification services and external integrations are outside the scope.
- Some moderate vulnerabilities remain in development-only dependencies.
- E2E execution reports Node.js VM Modules experimental warnings and a
  PostgreSQL driver deprecation warning. The automated tests still pass.

See [Assumptions and Limitations](docs/assumptions-and-limitations.md)
for additional details.

## 17. Supporting Documentation

| Document | Description |
|---|---|
| [Requirements](docs/requirements.md) | Functional and technical requirements |
| [Architecture](docs/architecture.md) | System architecture and design decisions |
| [Database Design](docs/database-design.md) | Database entities and constraints |
| [ER Diagram](docs/er-diagram.md) | Entity relationships |
| [Lifecycle Rules](docs/lifecycle-rules.md) | Request transitions and SLA policy |
| [Permission Matrix](docs/permission-matrix.md) | Role-based access permissions |
| [API Documentation](docs/api-documentation.md) | Endpoint contracts and error examples |
| [Test Plan](docs/test-plan.md) | Test strategy and scenarios |
| [Test Evidence](docs/test-evidence.md) | Verified test execution results |
| [Requirement-to-Test Mapping](docs/requirement-test-mapping.md) | Requirement traceability |
| [Assumptions and Limitations](docs/assumptions-and-limitations.md) | Scope and known limitations |
| [AI Assistance](docs/ai-assistance.md) | AI and tool assistance disclosure |

## 18. AI Assistance

AI tools were used to assist with requirement analysis, architecture
planning, implementation guidance, debugging, test development,
and documentation.

The implementation was reviewed and verified through local builds,
manual workflow demonstrations, database inspections, automated
tests, and code quality checks.

Further details are provided in [AI Assistance](docs/ai-assistance.md).

## 19. Author

**Minothma Sithumini**

Undergraduate — Faculty of Information Technology

University of Moratuwa

GitHub: [Minothma](https://github.com/Minothma)

Developed for the Neirah Tech Solution SE-03 Software Engineering
Technical Assessment.