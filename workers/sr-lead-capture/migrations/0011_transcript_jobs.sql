-- S&R CoreSync — transcription that survives an hour-long recording.
--
-- Design rules this schema encodes:
--   * A long transcript is a state machine, not a single HTTP call. A two-hour
--     interview cannot be cut and sent inside one Worker request: the pieces would
--     have to exist in memory at once, and a network drop at minute three would
--     throw away everything.
--   * Progress is stored where it can be resumed, not in the browser tab. The
--     cursor is a byte offset into the original file plus the number of pieces
--     already transcribed, so a job continued tomorrow starts at the same place.
--   * The text already produced is kept with the job, because it is the only copy
--     until the job finishes and the session record takes it over.
--   * Nothing here is visible to a client. These rows are staff working notes, and
--     the routes that touch them check membership on every request.

CREATE TABLE IF NOT EXISTS transcript_jobs (
    job_id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    file_id TEXT NOT NULL,
    media_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'done', 'failed')),
    -- Pieces already transcribed, and where the next one starts in the source.
    cursor_pieces INTEGER NOT NULL DEFAULT 0,
    next_offset INTEGER NOT NULL DEFAULT 0,
    chars INTEGER NOT NULL DEFAULT 0,
    text_so_far TEXT NOT NULL DEFAULT '',
    created_by_issuer TEXT,
    created_by_subject TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    finished_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_transcript_jobs_session
    ON transcript_jobs (session_id, status);

CREATE INDEX IF NOT EXISTS idx_transcript_jobs_file
    ON transcript_jobs (file_id, status);
