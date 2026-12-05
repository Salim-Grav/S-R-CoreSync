-- S&R CoreSync — voice answers for the intake assistant, transcribed by a person.
-- Applied by the owner with 0003-0006.
--   npx wrangler d1 execute sr-coresync --remote --file=migrations/0007_intake_voice.sql
--
-- Design rules this schema encodes:
--   * No vendor. The audio goes to the private bucket and is transcribed by staff.
--     Sending a client's recording to a transcription API is exactly the external
--     processing the privacy page says does not happen.
--   * The recording is not the answer. The transcript is, and the client reads and
--     corrects it before confirmation — that is the text alternative.
--   * The transcript is attributed: who wrote it down, and when. A transcript is
--     still the client's words, so it is stored as source='client', with the
--     human path recorded here rather than invented in the answer row.

CREATE TABLE IF NOT EXISTS intake_voice (
    voice_id     TEXT PRIMARY KEY,
    draft_id     TEXT NOT NULL REFERENCES intake_drafts(draft_id) ON DELETE CASCADE,
    question_key TEXT NOT NULL,
    object_key   TEXT NOT NULL,
    media_type   TEXT NOT NULL,
    byte_size    INTEGER NOT NULL,
    status       TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'transcribed', 'rejected')),
    created_at   TEXT NOT NULL,
    delete_after TEXT NOT NULL,
    transcribed_at      TEXT,
    transcribed_by_issuer  TEXT,
    transcribed_by_subject TEXT
);

CREATE INDEX IF NOT EXISTS idx_intake_voice_draft  ON intake_voice (draft_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_intake_voice_status ON intake_voice (status, created_at ASC);
