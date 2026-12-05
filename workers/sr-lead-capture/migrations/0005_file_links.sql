-- S&R CoreSync — one-time download links for project files.
-- Apply with:
--   npx wrangler d1 execute sr-coresync --remote --file=migrations/0005_file_links.sql
--
-- Why a link row instead of a signed object URL: R2 presigning needs an S3 key
-- pair kept in the worker, and a presigned URL cannot be revoked once handed
-- out. A row can be revoked, expires in minutes, and is single-use, which is
-- what "send this file to this client" actually needs.
--
-- The token itself is never stored: only its SHA-256. A stolen database dump
-- therefore yields no working link.

CREATE TABLE IF NOT EXISTS file_links (
    link_hash        TEXT PRIMARY KEY,
    file_id          TEXT NOT NULL REFERENCES project_files(file_id) ON DELETE CASCADE,
    project_id       TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    issued_to_issuer TEXT NOT NULL,
    issued_to_subject TEXT NOT NULL,
    created_at       TEXT NOT NULL,
    expires_at       TEXT NOT NULL,
    used_at          TEXT,
    revoked_at       TEXT
);

CREATE INDEX IF NOT EXISTS idx_file_links_file ON file_links (file_id, expires_at);
CREATE INDEX IF NOT EXISTS idx_file_links_expiry ON file_links (expires_at);
