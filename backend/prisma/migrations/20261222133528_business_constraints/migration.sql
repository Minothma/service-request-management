-- ============================================================
-- ServiceDesk - SE-03 Assessment
-- Database Business Constraints
-- ============================================================

BEGIN;

-- 01. Allow at most one primary contact per customer

CREATE UNIQUE INDEX contact_one_primary_per_customer
ON "Contact" ("customerId")
WHERE "isPrimary" = true;


-- 02. Validate contact details

ALTER TABLE "Contact"
ADD CONSTRAINT contact_valid_details
CHECK (
    (
        COALESCE("phone", '') ~ '[^[:space:]]'
        OR
        COALESCE("email", '') ~ '[^[:space:]]'
    )
    AND
    (
        NOT "isPrimary"
        OR
        (
            "serviceLocationId" IS NULL
            AND COALESCE("phone", '') ~ '[^[:space:]]'
            AND COALESCE("email", '') ~ '[^[:space:]]'
        )
    )
);


-- 03. Require resolution details for resolved and closed requests

ALTER TABLE "Request"
ADD CONSTRAINT request_valid_resolution
CHECK (
    "status" NOT IN ('RESOLVED', 'CLOSED')
    OR
    (
        "resolutionNotes" IS NOT NULL
        AND "resolutionNotes" ~ '[^[:space:]]'
        AND "resolvedAt" IS NOT NULL
    )
);


-- 04. Ensure assignment is consistent with request status

ALTER TABLE "Request"
ADD CONSTRAINT request_valid_assignment
CHECK (
    (
        "status" IN ('NEW', 'TRIAGED')
        AND "assignedTechnicianId" IS NULL
    )
    OR
    (
        "status" IN ('ASSIGNED', 'RESOLVED', 'CLOSED')
        AND "assignedTechnicianId" IS NOT NULL
    )
);


-- 05. Validate request timestamps and version

ALTER TABLE "Request"
ADD CONSTRAINT request_valid_timing
CHECK (
    "dueAt" > "createdAt"
    AND "version" >= 1
    AND
    (
        "resolvedAt" IS NULL
        OR "resolvedAt" >= "createdAt"
    )
    AND
    (
        "status" <> 'CLOSED'
        OR
        (
            "closedAt" IS NOT NULL
            AND "resolvedAt" IS NOT NULL
            AND "closedAt" >= "resolvedAt"
        )
    )
);


-- 06. Require positive event sequence numbers

ALTER TABLE "RequestEvent"
ADD CONSTRAINT event_positive_sequence
CHECK ("sequence" >= 1);


-- 07. Customer reference number sequence

CREATE SEQUENCE customer_reference_seq
START WITH 1
INCREMENT BY 1;


-- 08. Service request reference number sequence

CREATE SEQUENCE request_reference_seq
START WITH 1
INCREMENT BY 1;


COMMIT;