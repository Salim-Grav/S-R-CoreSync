-- S&R CoreSync — safe destructive actions for the staff console.
--
-- A client folder is no longer erased by a single click: it is marked deleted,
-- hidden from normal work, and can be restored. The purge itself stays a later,
-- audited operation. Merge records its request and the objects it moved, so a
-- retry cannot merge twice and an operator can see what happened.
ALTER TABLE projects ADD COLUMN deleted_at TEXT;
ALTER TABLE projects ADD COLUMN delete_reason TEXT;
ALTER TABLE projects ADD COLUMN deleted_by TEXT;

CREATE TABLE IF NOT EXISTS project_merges (
    merge_id      TEXT PRIMARY KEY,
    request_id    TEXT UNIQUE,
    from_id       TEXT NOT NULL,
    to_id         TEXT NOT NULL,
    actor_email   TEXT,
    actor_role    TEXT,
    created_at    TEXT NOT NULL,
    counts_json   TEXT,
    result_json   TEXT
);

CREATE INDEX IF NOT EXISTS idx_project_merges_created
    ON project_merges (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_merges_from
    ON project_merges (from_id);