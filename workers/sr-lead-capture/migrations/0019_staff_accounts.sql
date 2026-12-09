-- The owner asked for what every serious shop has: his own email and password,
-- his partner's, and later employees — each with a role, not one shared door.
--
-- Passwords are never stored: PBKDF2-SHA256 with a per-account salt, and the
-- iteration count kept on the row so it can be raised later without locking
-- anyone out. An invite is a one-time token, hashed at rest, with an expiry.
CREATE TABLE IF NOT EXISTS staff_accounts (
    account_id          TEXT PRIMARY KEY,
    email               TEXT NOT NULL,
    name                TEXT NOT NULL,
    role                TEXT NOT NULL,           -- owner | manager | member
    password_hash       TEXT NOT NULL,
    password_salt       TEXT NOT NULL,
    password_iterations INTEGER NOT NULL,
    disabled_at         TEXT,
    invited_by          TEXT,
    created_at          TEXT NOT NULL,
    updated_at          TEXT NOT NULL,
    last_login_at       TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_accounts_email
    ON staff_accounts (email);

CREATE TABLE IF NOT EXISTS staff_invites (
    invite_id    TEXT PRIMARY KEY,
    email        TEXT NOT NULL,
    name         TEXT NOT NULL,
    role         TEXT NOT NULL,
    token_hash   TEXT NOT NULL,
    expires_at   TEXT NOT NULL,
    accepted_at  TEXT,
    created_by   TEXT,
    created_at   TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_invites_token
    ON staff_invites (token_hash);
CREATE INDEX IF NOT EXISTS idx_staff_invites_email
    ON staff_invites (email, accepted_at);
