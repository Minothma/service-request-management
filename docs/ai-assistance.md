# ServiceDesk — AI and Tool Assistance Disclosure

| Document information | Details |
|---|---|
| Assessment | SE-03 / Software Engineering, Neirah Tech Solution |
| Candidate | Minothma Sithumini |
| Version | 1.1 |
| Date | 25 December 2026 |
| Status | Updated assistance record; candidate review required |

## 1. Scope and disclosure

ChatGPT was used substantially throughout the assessment, not only for initial planning. Assistance included interpreting the brief, proposing design decisions, generating draft application code and database scripts, troubleshooting, developing tests, writing technical documentation and reviewing the final documentation for consistency. The candidate followed the implementation process in the local development environment, made project decisions, applied changes, executed commands, inspected results and committed/pushed the repository.

The AI assistant did not independently execute the full application or test suite on the candidate's Windows computer. Recorded verification results originate from the candidate's supplied terminal outputs, database queries, screenshots and shared project files. The assistant reviewed these materials and helped interpret the results. Neither generated code nor a documented design alone is treated as evidence of an executed test.

The disclosure is intended to satisfy Section 12 of the assessment brief. It does not claim that the candidate authored all code or documents without AI assistance.

## 2. AI assistance register

AI-01 through AI-09 retain the identifiers from the initial design-stage disclosure. AI-10 through AI-18 extend that record across implementation, verification and final documentation. The dates below identify development phases, not independently recorded timestamps for every assistant interaction.

| ID | Phase | AI assistance | Candidate activity and available evidence |
|---|---|---|---|
| AI-01 | 22 Dec — Analysis | Interpreted SE-03 brief, identified mandatory scope, roles and acceptance criteria. | Provided brief and discussed requirements. |
| AI-02 | 22 Dec — Technology | Compared technology options and suggested a local Next.js/NestJS/PostgreSQL stack. | Selected stack and configured development tools. |
| AI-03 | 22 Dec — Requirements | Drafted functional/non-functional requirements, business rules and test identifiers. | Reviewed the requirements during step-by-step work. |
| AI-04 | 22 Dec — Architecture | Suggested modular monolith, data flow, constraints, security and lifecycle design. | Discussed and adopted architecture; implementation later demonstrated. |
| AI-05 | 22 Dec — Repository | Suggested project structure, Git initialization and environment/ignore conventions. | Created local repository and executed Git/PowerShell commands. |
| AI-06 | 22 Dec — Requirements documentation | Generated substantial requirements.md content. | Applied document in project. |
| AI-07 | 22 Dec — Architecture documentation | Generated substantial architecture.md content and Mermaid diagrams. | Applied document and reviewed design choices. |
| AI-08 | 22 Dec — Limitations | Drafted assumptions, policies, risks and scope exclusions. | Applied and discussed decisions. |
| AI-09 | 22 Dec — Disclosure | Generated initial AI assistance disclosure and proposed review checklist. | Maintained disclosure in repository. |
| AI-10 | 22–24 Dec — Database | Suggested Prisma models, relationships, enum fields, indexes, reference sequences, migrations, seed script and SQL verification queries; helped debug Docker port, Prisma config, relation syntax and transaction issues. | Created schema/migrations, ran Prisma validation and generation, seed, direct queries and DB connectivity checks. |
| AI-11 | 22–24 Dec — Authentication and customers | Provided implementation guidance and draft code for JWT, role guards, staff lookup, DTOs, normalized contacts, duplicate warnings, customer/location management and ownership checks. | Applied changes and checked authentication, customer registration and location workflows using API/UI and database outputs. |
| AI-12 | 24 Dec — Requests | Generated or suggested implementation for idempotency, request services, lifecycle transitions, SLA utilities, clock, queue, transactions and event history. | Applied code and demonstrated request creation, correction, triage, assignment, reassignment, progress, resolution and closure. |
| AI-13 | 24 Dec — Frontend | Assisted Next.js pages, role-specific workspace layout, session/proxy integration, forms, filters, validation feedback and request history. | Integrated frontend and manually exercised role-specific UI flows. |
| AI-14 | 24–25 Dec — Automated verification | Generated or assisted SLA unit tests, E2E acceptance tests, dedicated test database configuration and Jest/Prisma module-resolution troubleshooting. | Ran unit and E2E suites; 20 unit and 11 E2E tests passed. Queried actual database state for manual verification. |
| AI-15 | 24–25 Dec — Build and security | Assisted lint/type corrections, package recovery after forced audit changes, targeted dependency overrides and verification commands. | Restored compatible dependencies, applied overrides, generated Prisma Client and executed build/lint/type/test/audit commands. |
| AI-16 | 24–25 Dec — Git and setup | Guided staging, commit messages, remote configuration, environment templates, package synchronization and safe local/test DB setup. | Executed local Git commands and pushed commits to the candidate's repository; checked secret-file exclusions. |
| AI-17 | 25 Dec — Documentation | Generated substantial content for README, permission matrix, lifecycle rules, REST API examples, test plan/evidence and traceability matrix. | Applied documentation, recorded and supplied terminal evidence, committed and pushed docs. |
| AI-18 | 25 Dec — Final consistency review | Compared the uploaded documentation archive, Prisma schema, E2E test source and assessment brief; proposed implementation-aligned revisions to six outdated documents and disclosed residual limitations. | Candidate must inspect and accept the final revisions and verify the final submission personally. |

## 3. Development tools

Visual Studio Code, Windows PowerShell, Git/GitHub, Docker Desktop and Docker Compose, PostgreSQL/psql, Node.js/npm, NestJS, Next.js, Prisma, Jest, Supertest, ESLint, TypeScript, Markdown and Mermaid were used for development, verification or documentation. These are listed separately from the AI assistant. Dependency versions and commands are documented in the main README and tracked lockfiles. Mermaid source is included; final rendered diagram inspection is a separate review task.

## 4. Examples of AI-assisted design decisions

- Modular monolith rather than distributed microservices for a locally runnable assessment.
- Composite request/customer-location relationship validation and database constraints.
- Unique client request IDs and canonical creation fingerprints for idempotency.
- Role and ownership checks enforced by backend independently of UI role controls.
- Requests and audit events persisted atomically with optimistic version checks.
- UTC SLA durations and injected clock for deterministic boundary cases.
- Database-backed human-readable references and seeded fictional staff/customers.
- Separate test database to protect the normal demonstration data.
- Reproducible environment templates and security override verification.

The implemented architecture and business policies are documented in [Architecture](architecture.md), [Database Design](database-design.md), [Permission Matrix](permission-matrix.md) and [Lifecycle Rules](lifecycle-rules.md). These were assisted decisions; the candidate remains responsible for explaining their rationale and trade-offs.

## 5. Recorded verification evidence

### Database phase

The candidate provided terminal results showing a healthy PostgreSQL connection, six business/supporting tables, two applied migrations, five custom CHECK constraints, primary contact uniqueness index, reference sequences, generated Prisma Client and successful backend connectivity. On a fresh seed, the database contained:

| Entity | Count |
|---|---:|
| User | 4 |
| Customer | 3 |
| Contact | 7 |
| ServiceLocation | 4 |
| Request | 4 |
| RequestEvent | 11 |

Repeated seed execution preserved the fixture counts under the recorded baseline. Direct SQL checks confirmed the seeded location relationships and SLA boundary results. Expanded local data after exploratory use may have different counts.

### Application and final verification

| Check | Recorded outcome |
|---|---|
| Unit tests | 20 passed, including 19 SLA tests |
| E2E API/database tests | 11 passed; AC-01 to AC-04 passed |
| Manual UI and database | Customer/location, full request lifecycle, role-specific execution, SQL history evidence |
| Backend/frontend build, TypeScript, lint | Recorded successful |
| Production dependency audit | Both reported zero findings after targeted backend overrides |
| Full backend dependency audit | 19 moderate findings remain |
| Fresh clone setup | Candidate-executed installation and browser smoke checks passed |
| Final video | Pending |

AI suggestions were corrected when execution revealed errors: the Prisma/Jest generated-module handling, lint issues and incompatible forced package upgrades were resolved by the candidate with AI guidance and followed by recorded verification. This is an example of why AI output must be checked rather than accepted automatically.

See [Test Evidence](test-evidence.md), [Test Plan](test-plan.md) and [Requirement-to-Test Mapping](requirement-test-mapping.md) for actual actions and results. Do not treat all source code as independently verified merely because the recorded acceptance tests passed.

## 6. Remaining gaps and limitations

The recorded suite does not cover every scenario. Dedicated database failure injection (TC-17) and conflicting lifecycle-update concurrency (TC-21) have not been executed. Customer deletion-attempt evidence (TC-20) is partial. Dedicated token-expiry and inactive-user tests, comprehensive performance/accessibility/security testing and independent evaluator-run setup remain outstanding. E2E execution shows VM Modules and PostgreSQL driver warnings. See [Assumptions and Limitations](assumptions-and-limitations.md).

The final documentation review used the uploaded archive containing the README, twelve documentation files, Prisma schema and E2E test source together with prior shared outputs. The archive did not contain all application source files or a runnable installation; the review was not an independent full code audit.

## 7. Data protection and responsibility

Fictional data is used for seed fixtures. Actual environment secrets, database credentials, JWT secrets or personal details entered in exploratory use must not be committed to Git, copied into AI prompts, or included in final recordings and exports. The candidate should verify repository access and privacy before sharing it with the assessment reviewer.

The candidate is responsible for:

- Reviewing and understanding AI-generated code and documentation rather than presenting them as wholly independently authored.
- Explaining the architecture, database relationships, API, security, lifecycle, SLA and idempotency decisions.
- Running and interpreting verification commands and accurately reporting unexecuted or failed scenarios.
- Reviewing the final files, confirming the disclosure and demonstrating a fresh setup and a small change during the interview.
- Ensuring submission artifacts use fictional data and do not contain actual credentials.

## 8. Final candidate review checklist

The checklist is intentionally left for the candidate to confirm personally before submission.

- [ ] Review AI-assisted code, documentation and the accuracy of the disclosure.
- [ ] Confirm all significant tools and assistance are listed.
- [ ] Confirm recorded verification and unfinished test scenarios.
- [ ] Check secrets and personal data are excluded from Git and demonstration material.
- [ ] Verify repository access, rendered diagrams and fresh setup.
- [ ] Be ready to explain the implementation and make a small change in an interview.

## 9. Declaration

AI assistance, including substantial generated draft code, tests and documentation, was used in this assessment. This document records the nature and extent of the assistance and the verification evidence available at final review. The candidate is responsible for the work submitted, for reviewing and understanding it, and for disclosing remaining limitations.

Candidate: Minothma Sithumini.

Declaration status: awaiting the candidate's personal review and confirmation before submission.

## 10. Revision history

| Version | Date | Description |
|---|---|---|
| 1.0 | 22 December 2026 | Initial design and documentation assistance log, later supplemented with the database implementation log. |
| 1.1 | 25 December 2026 | Consolidated historical assistance and extended the disclosure through application implementation, verification, security fixes, Git and final documentation review. |

Reference: Neirah Tech Solution, *Customer and Service Request Management*, SE-03 / Software Engineering Candidate Task Brief, Section 12.
