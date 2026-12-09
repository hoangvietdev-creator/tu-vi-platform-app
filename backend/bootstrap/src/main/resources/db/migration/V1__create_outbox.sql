CREATE TABLE outbox_event (
    id uuid PRIMARY KEY,
    event_type text NOT NULL CHECK (length(event_type) BETWEEN 1 AND 100),
    aggregate_id uuid NOT NULL,
    payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    published_at timestamptz,
    CHECK (published_at IS NULL OR published_at >= created_at)
);

CREATE INDEX outbox_event_unpublished_idx
    ON outbox_event (created_at, id) WHERE published_at IS NULL;
