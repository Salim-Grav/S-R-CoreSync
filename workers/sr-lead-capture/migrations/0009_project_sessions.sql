-- S&R CoreSync — project sessions: a meeting, its consent, its recording, its transcript.
--
-- Design rules this schema encodes:
--   * A session is not a file. The meeting (link, time, who joined) is recorded,
--     and the recording is attached to it, so "what was said on the 12th" has an
--     answer months later without keeping the audio forever.
--   * No recording without a consent row. The worker refuses the upload unless a
--     granted `ai-transcription` consent exists for the project; the session
--     points at the consent it relied on, so the evidence is one join away.
--   * A transcript is not the recording. It is stored separately, attributed to
--     who produced it (machine or staff), and the audio keeps its own 90-day clock.
--   * session_id is random and carries no client name, like every other id here.

-- The same table holds documents and recordings; the kind tells them apart so the
-- document queue in /admin does not fill with audio.
ALTER TABLE project_files ADD COLUMN kind TEXT NOT NULL DEFAULT 'document';

CREATE TABLE IF NOT EXISTS project_sessions (
    session_id    TEXT PRIMARY KEY,
    project_id    TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    title         TEXT NOT NULL,
    provider      TEXT NOT NULL CHECK (provider IN ('zoom', 'jitsi', 'teams', 'meet', 'phone', 'in-person')),
    join_url      TEXT,
    scheduled_at  TEXT NOT NULL,
    duration_min  INTEGER,
    status        TEXT NOT NULL DEFAULT 'scheduled'
                  CHECK (status IN ('scheduled', 'held', 'cancelled')),
    consent_id    TEXT REFERENCES project_consents(consent_id) ON DELETE SET NULL,
    recording_file_id TEXT REFERENCES project_files(file_id) ON DELETE SET NULL,
    transcript_text    TEXT,
    transcript_source  TEXT CHECK (transcript_source IN ('whisper', 'staff', 'client', 'external')),
    transcript_by_issuer  TEXT,
    transcript_by_subject TEXT,
    transcript_at         TEXT,
    created_by_issuer  TEXT NOT NULL,
    created_by_subject TEXT NOT NULL,
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_project_sessions_project
    ON project_sessions (project_id, scheduled_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_sessions_status
    ON project_sessions (status, scheduled_at ASC);
