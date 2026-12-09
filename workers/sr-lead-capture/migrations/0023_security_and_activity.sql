-- Three things the owner asked for in one go: a record of who did what, a second
-- factor for the door that holds the money, and a way to see the sessions that
-- are open right now.
CREATE TABLE IF NOT EXISTS staff_events (
    event_id    TEXT PRIMARY KEY,
    actor_email TEXT,
    actor_role  TEXT,
    action      TEXT NOT NULL,
    target      TEXT,
    detail      TEXT,
    created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_staff_events_created
    ON staff_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_events_actor
    ON staff_events (actor_email, created_at DESC);

-- TOTP (RFC 6238): the secret is generated here, shown once as a QR code, and
-- stored only so codes can be checked. Backup codes are stored hashed and spent
-- one by one.
ALTER TABLE staff_accounts ADD COLUMN totp_secret TEXT;
ALTER TABLE staff_accounts ADD COLUMN totp_enabled_at TEXT;
ALTER TABLE staff_accounts ADD COLUMN totp_last_step INTEGER;
ALTER TABLE staff_accounts ADD COLUMN totp_backup TEXT;
