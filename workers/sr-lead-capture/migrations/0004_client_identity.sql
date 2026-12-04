-- S&R CoreSync — client identity for the private project portal.
-- Draft only: apply after 0003 and before setting PROJECTS_ENABLED=1.
--   npx wrangler d1 execute sr-coresync --remote --file=migrations/0004_client_identity.sql
--
-- Identity rules:
--   clients -> issuer 'sr-otp', subject = lowercased verified email
--   staff   -> issuer 'cf-access', subject = email verified by Cloudflare Access
-- A membership row is the only thing that grants project access.

CREATE TABLE IF NOT EXISTS principals (
    principal_id   TEXT PRIMARY KEY,
    issuer         TEXT NOT NULL,
    subject        TEXT NOT NULL,
    email          TEXT,
    email_verified INTEGER NOT NULL DEFAULT 0 CHECK (email_verified IN (0, 1)),
    created_at     TEXT NOT NULL,
    last_seen_at   TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_principals_issuer_subject
    ON principals (issuer, subject);
CREATE UNIQUE INDEX IF NOT EXISTS idx_principals_email
    ON principals (email) WHERE email IS NOT NULL;

-- One row per requested code. Only the HMAC of the code is stored, never the
-- code itself. Attempts are counted so a six-digit space cannot be walked.
CREATE TABLE IF NOT EXISTS login_codes (
    code_id     TEXT PRIMARY KEY,
    email       TEXT NOT NULL,
    code_hash   TEXT NOT NULL,
    attempts    INTEGER NOT NULL DEFAULT 0,
    expires_at  TEXT NOT NULL,
    consumed_at TEXT,
    created_at  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_login_codes_email
    ON login_codes (email, created_at DESC);

-- Sessions store a SHA-256 of the cookie value, never the value itself.
CREATE TABLE IF NOT EXISTS sessions (
    session_hash TEXT PRIMARY KEY,
    principal_id TEXT NOT NULL REFERENCES principals(principal_id) ON DELETE CASCADE,
    created_at   TEXT NOT NULL,
    expires_at   TEXT NOT NULL,
    revoked_at   TEXT
);

CREATE INDEX IF NOT EXISTS idx_sessions_principal
    ON sessions (principal_id, expires_at);
