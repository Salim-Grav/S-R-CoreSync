-- A proposal leaves the building through a link, never through the panel.
--
-- The token is stored the way a session token is stored: only its SHA-256, so a
-- dump of this table cannot be replayed into a working link. A row is revocable
-- and expiring; the page itself renders the frozen items_json of one approved
-- draft, so moving prices later cannot silently rewrite a quote a client holds.
CREATE TABLE IF NOT EXISTS proforma_shares (
    share_id            TEXT PRIMARY KEY,
    draft_id            TEXT NOT NULL,
    project_id          TEXT NOT NULL,
    token_hash          TEXT NOT NULL UNIQUE,
    created_at          TEXT NOT NULL,
    expires_at          TEXT NOT NULL,
    revoked_at          TEXT,
    views               INTEGER NOT NULL DEFAULT 0,
    last_view_at        TEXT,
    created_by_issuer   TEXT,
    created_by_subject  TEXT
);

CREATE INDEX IF NOT EXISTS idx_proforma_shares_draft
    ON proforma_shares (draft_id, created_at DESC);
