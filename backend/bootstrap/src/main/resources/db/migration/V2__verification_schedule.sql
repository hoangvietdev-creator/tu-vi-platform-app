CREATE TABLE verification_schedule (
    id integer PRIMARY KEY CHECK (id = 1),
    enabled boolean NOT NULL DEFAULT false,
    interval_minutes integer NOT NULL CHECK (interval_minutes BETWEEN 1 AND 10080),
    next_run_at timestamptz,
    CHECK (enabled = (next_run_at IS NOT NULL))
);

INSERT INTO verification_schedule (id, interval_minutes) VALUES (1, 60);

CREATE TABLE verification_run (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    started_at timestamptz NOT NULL,
    trigger text NOT NULL CHECK (trigger IN ('MANUAL', 'SCHEDULED')),
    duration_ms bigint NOT NULL CHECK (duration_ms >= 0),
    checks jsonb NOT NULL CHECK (jsonb_typeof(checks) = 'array')
);
