-- S&R CoreSync — intake drafts for the hero assistant.
-- Draft only. Applied by the owner together with 0003-0005.
--   npx wrangler d1 execute sr-coresync --remote --file=migrations/0006_intake_drafts.sql
--
-- Design rules this schema encodes:
--   * One question at a time: a draft is a sequence of answered questions, not a form.
--   * The client's own words are 'client'. Anything the system derives is
--     'inferred' and is shown as such; the two are never merged.
--   * A draft cannot be priced until the client confirms it. status='confirmed'
--     is the client's act, not an internal flag.

CREATE TABLE IF NOT EXISTS intake_drafts (
    draft_id     TEXT PRIMARY KEY,
    token_hash   TEXT NOT NULL,
    language     TEXT NOT NULL,
    service_key  TEXT,
    status       TEXT NOT NULL DEFAULT 'open'
                 CHECK (status IN ('open', 'confirmed', 'converted', 'abandoned')),
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL,
    confirmed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_intake_drafts_token ON intake_drafts (token_hash);
CREATE INDEX IF NOT EXISTS idx_intake_drafts_status ON intake_drafts (status, updated_at DESC);

CREATE TABLE IF NOT EXISTS intake_answers (
    answer_id    TEXT PRIMARY KEY,
    draft_id     TEXT NOT NULL REFERENCES intake_drafts(draft_id) ON DELETE CASCADE,
    question_key TEXT NOT NULL,
    source       TEXT NOT NULL CHECK (source IN ('client', 'inferred')),
    value        TEXT NOT NULL,
    created_at   TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_intake_answers_unique
    ON intake_answers (draft_id, question_key, source);
