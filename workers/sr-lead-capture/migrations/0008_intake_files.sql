-- Documents a client attaches while answering an intake question.
--
-- Nothing is trusted on arrival: a file lands as `pending`, keeps a random object
-- key, and no route outside the staff queue can read it. `status` is the difference
-- between "we hold this" and "a person looked at it", which is the distinction the
-- privacy page promises.

CREATE TABLE IF NOT EXISTS intake_files (
    file_id            TEXT PRIMARY KEY,
    draft_id           TEXT NOT NULL,
    question_key       TEXT NOT NULL,
    object_key         TEXT NOT NULL,
    media_type         TEXT NOT NULL,
    byte_size          INTEGER NOT NULL,
    status             TEXT NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at         TEXT NOT NULL,
    delete_after       TEXT,
    reviewed_at        TEXT,
    reviewed_by_issuer TEXT,
    reviewed_by_subject TEXT,
    review_note        TEXT
);

CREATE INDEX IF NOT EXISTS idx_intake_files_draft ON intake_files (draft_id);
CREATE INDEX IF NOT EXISTS idx_intake_files_status ON intake_files (status, created_at);
CREATE INDEX IF NOT EXISTS idx_intake_files_expiry ON intake_files (delete_after);
