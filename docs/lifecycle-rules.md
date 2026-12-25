# Service Request Lifecycle Rules

## 1. Purpose

The service request lifecycle defines how a request progresses from
initial registration to final closure.

The lifecycle ensures that requests follow the required business
process, that only authorized actors can perform transitions, and that
all successful mutations are recorded in chronological event history.

## 2. Lifecycle States

| Status | Description |
|---|---|
| NEW | A service request has been successfully registered |
| TRIAGED | Intake Staff has reviewed the request |
| ASSIGNED | A coordinator has assigned the request to a technician |
| RESOLVED | The assigned technician has completed the work and recorded resolution notes |
| CLOSED | A coordinator has reviewed and closed the resolved request |

CLOSED is the terminal lifecycle state. Reopening a closed request is
outside the current implementation scope.

## 3. Lifecycle State Diagram

```mermaid
stateDiagram-v2
    [*] --> NEW: Create request
    NEW --> TRIAGED: Intake Staff
    TRIAGED --> ASSIGNED: Coordinator
    ASSIGNED --> ASSIGNED: Reassignment
    ASSIGNED --> ASSIGNED: Record progress
    ASSIGNED --> RESOLVED: Assigned Technician
    RESOLVED --> CLOSED: Coordinator
    CLOSED --> [*]
```

Request detail corrections are permitted in NEW and TRIAGED states
without changing the lifecycle status.

## 4. Allowed Operations

| Rule ID | Current status | Operation | Resulting status | Authorized actor |
|---|---|---|---|---|
| LC-01 | None | Create request | NEW | Intake Staff |
| LC-02 | NEW | Correct details | NEW | Intake Staff |
| LC-03 | NEW | Triage request | TRIAGED | Intake Staff |
| LC-04 | TRIAGED | Correct details | TRIAGED | Intake Staff |
| LC-05 | TRIAGED | Assign technician | ASSIGNED | Coordinator |
| LC-06 | ASSIGNED | Reassign technician | ASSIGNED | Coordinator |
| LC-07 | ASSIGNED | Record progress | ASSIGNED | Current assigned technician |
| LC-08 | ASSIGNED | Resolve request | RESOLVED | Current assigned technician |
| LC-09 | RESOLVED | Close request | CLOSED | Coordinator |

Any unsupported operation or direct jump between lifecycle states is
rejected.

## 5. Request Creation Rules

A service request can be created only by Intake Staff.

The request must contain:

- Client request ID
- Customer ID
- Service location ID
- Service category
- Request title
- Description
- Priority

The customer must be active, and the selected service location must
belong to the selected customer.

A successful creation operation:

1. Validates the actor and submitted data.
2. Verifies customer and location ownership.
3. Calculates the SLA deadline.
4. Generates a unique service request reference.
5. Persists the request with status NEW and version 1.
6. Creates the initial CREATED event.
7. Returns confirmation after successful persistence.

The request and its initial event are persisted within a database
transaction.

## 6. Request Correction Rules

Intake Staff can correct permitted request fields while the request is
NEW or TRIAGED.

Editable fields are:

- Category
- Title
- Description
- Priority

The request reference, original creation timestamp, customer ownership,
and service location association are not changed by this operation.

When the priority changes, the SLA deadline is recalculated from the
original creation timestamp.

An UPDATED event records the correction and associated audit details.

Updates that do not change any permitted field are rejected.

Corrections are not permitted after technician assignment.

## 7. Triage Rules

Only Intake Staff can mark a NEW request as TRIAGED.

Triage indicates that the request has been reviewed and is ready for
technician assignment.

A successful triage records a STATUS_CHANGED event containing the
previous and resulting status.

## 8. Assignment and Reassignment Rules

Only a Coordinator can assign or reassign a technician.

### Initial Assignment

- The request must be TRIAGED.
- The selected technician must be eligible.
- The technician must have an active account with the TECHNICIAN role.
- The request becomes ASSIGNED.
- An ASSIGNED event records the assignment.

### Reassignment

- The request must already be ASSIGNED.
- The newly selected technician must be eligible.
- The new technician must be different from the currently assigned
  technician.
- The request remains ASSIGNED.
- A REASSIGNED event records the previous and new technician.

Reassignment changes the current technician ownership.

The previous technician can no longer access or modify the request
through the technician workspace.

## 9. Progress Recording Rules

Progress can be recorded only by the technician currently assigned
to an ASSIGNED request.

Progress notes must be non-empty.

Recording progress does not change the lifecycle status.

The operation creates a PROGRESS_RECORDED event and increments the
request version.

## 10. Resolution Rules

Only the currently assigned technician can resolve an ASSIGNED request.

Resolution requires non-empty resolution notes.

A successful resolution:

- Changes the status from ASSIGNED to RESOLVED.
- Stores the resolution notes.
- Records the resolution timestamp in UTC.
- Creates a RESOLVED event.
- Increments the request version.

A request cannot be resolved by a previous technician or an
unauthorized user.

Missing or invalid resolution notes prevent the status transition.

## 11. Closure Rules

Only a Coordinator can close a RESOLVED request.

Closure requires a non-empty closure note.

A successful closure:

- Changes the request status to CLOSED.
- Records the closure timestamp in UTC.
- Creates a CLOSED event.
- Increments the request version.

The following operations are prohibited:

- Closing a NEW request.
- Closing a TRIAGED request.
- Closing an ASSIGNED request directly.
- Closing without the required resolution process.
- Closing by Intake Staff or a technician.
- Closing without the required closure note.

Closed requests remain available in authorized request history.

## 12. SLA Calculation

The SLA policy defines a deadline based on request priority.

| Priority | Duration | Calculation |
|---|---:|---|
| URGENT | 4 hours | createdAt + 4 hours |
| NORMAL | 24 hours | createdAt + 24 hours |
| LOW | 72 hours | createdAt + 72 hours |

The SLA starts at the original request creation time.

All stored timestamps and deadline calculations use UTC.

Correcting the priority before assignment recalculates the deadline
using the original creation time rather than the correction time.

Assignment, reassignment, progress recording, and status changes do
not restart the SLA.

## 13. Overdue Calculation

An open request is overdue when the current time is strictly greater
than its SLA deadline.

The calculation can be expressed as:

```text
IF status is RESOLVED or CLOSED:
    overdue = false
ELSE:
    overdue = currentTime > dueAt
```

### Boundary Conditions

| Current time | Expected overdue result for an open request |
|---|---|
| One millisecond before due time | False |
| Exactly at due time | False |
| One millisecond after due time | True |

A resolved or closed request is never presented as overdue open work,
even if its recorded due time has passed.

### Controllable Clock

The application uses an injected ClockService.

A fixed UTC timestamp can be supplied through DEMO_CLOCK_ISO during
local demonstrations.

Automated tests use a controllable clock to verify conditions before,
exactly at, and after the deadline.

The demonstration clock is prohibited in production mode.

## 14. Idempotent Request Creation

Each request creation operation includes a unique client request ID.

The backend stores a fingerprint of the normalized creation payload.

When the same client request ID is submitted:

| Condition | Result |
|---|---|
| First valid submission | New request created |
| Same actor and identical creation payload | Existing request returned |
| Changed creation payload | Conflict returned |
| Client request ID belongs to another actor | Conflict returned |

The initial successful submission returns HTTP 201 Created.
An identical replay returns HTTP 200 OK with the original request.

Database uniqueness constraints and conflict handling ensure that
concurrent duplicate submissions cannot create multiple requests
for the same client request ID.

The creation fingerprint is retained internally and is not exposed
as part of the normal request response.

## 15. Optimistic Concurrency Control

Every request contains a version number.

Mutation operations submit the expected current version.

When a successful mutation occurs:

1. The request version is checked.
2. The business operation is validated.
3. The request is updated.
4. The corresponding event is recorded.
5. The request version is incremented.

A stale version is rejected with HTTP 409 Conflict.

Request changes and their corresponding history events are persisted
transactionally to prevent partial changes.

## 16. Request Event History

The system maintains chronological event records.

| Event type | Description |
|---|---|
| CREATED | Initial request registration |
| UPDATED | Correction of permitted request details |
| STATUS_CHANGED | Request lifecycle status changed |
| ASSIGNED | Initial technician assignment |
| REASSIGNED | Change of assigned technician |
| PROGRESS_RECORDED | Technician progress note recorded |
| RESOLVED | Request resolved |
| CLOSED | Request closed |

Events record applicable information, including:

- Request identity
- Event sequence number
- Event type
- Actor identity
- Previous and resulting status
- Previous and new technician
- Notes
- Audit metadata
- UTC occurrence timestamp

The chronological sequence preserves the complete history of request
operations, including reassignment and status-preserving updates.

## 17. Failure Handling

| Invalid operation | Expected result |
|---|---|
| Cross-customer service location | Rejected |
| Request creation for an inactive customer | Rejected |
| Unsupported lifecycle transition | Rejected |
| Unauthorized actor | Rejected |
| Progress by an unassigned technician | Rejected |
| Resolution without notes | Rejected |
| Closure before resolution | Rejected |
| Closure without a required note | Rejected |
| Stale request version | Conflict |
| Repeated client ID with changed payload | Conflict |

Rejected operations must not leave partial request updates or
incorrectly create successful history events.

## 18. Verification

Lifecycle and SLA rules were verified through manual demonstrations,
database inspections, unit tests, and automated acceptance tests.

The automated test suite verifies:

- Customer and location ownership
- Role-based lifecycle transitions
- Mandatory resolution and closure notes
- Technician reassignment and ownership
- Chronological event recording
- SLA calculations for all priorities
- Exact deadline boundary conditions
- Exclusion of resolved and closed work from overdue results
- Idempotent and concurrent request creation

See [Test Evidence](test-evidence.md) and
[Requirement-to-Test Mapping](requirement-test-mapping.md).