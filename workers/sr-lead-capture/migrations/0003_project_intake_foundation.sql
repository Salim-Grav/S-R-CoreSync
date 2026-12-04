-- S&R CoreSync — private project intake foundation.
-- Local schema draft only. Do not apply remotely until authentication,
-- authorization checks, retention policy, and private R2 access are in place.

CREATE TABLE IF NOT EXISTS projects (
    project_id    TEXT PRIMARY KEY,
    lead_id       TEXT REFERENCES leads(lead_id) ON DELETE SET NULL,
    service_key   TEXT NOT NULL CHECK (service_key IN (
        'cloud-software', 'mobile-web', 'enterprise', 'automation-ai',
        'finance-governance', 'cloud-security', 'identity', 'web-design',
        'ecommerce'
    )),
    status        TEXT NOT NULL DEFAULT 'intake'
                  CHECK (status IN ('intake', 'review', 'proposal', 'active', 'paused', 'closed', 'deletion-pending')),
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL,
    retention_until TEXT
);

CREATE INDEX IF NOT EXISTS idx_projects_lead ON projects (lead_id);
CREATE INDEX IF NOT EXISTS idx_projects_status_updated ON projects (status, updated_at DESC);

-- Identity values must come from a verified authentication provider, never
-- from a client-supplied user id. Keep issuer + subject to avoid collisions.
CREATE TABLE IF NOT EXISTS project_memberships (
    membership_id       TEXT PRIMARY KEY,
    project_id          TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    principal_issuer    TEXT NOT NULL,
    principal_subject   TEXT NOT NULL,
    role                TEXT NOT NULL CHECK (role IN ('owner', 'staff', 'client')),
    assigned_by_issuer  TEXT NOT NULL,
    assigned_by_subject TEXT NOT NULL,
    created_at          TEXT NOT NULL,
    revoked_at          TEXT
);

CREATE INDEX IF NOT EXISTS idx_memberships_principal
    ON project_memberships (principal_issuer, principal_subject, revoked_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_memberships_active_project_principal
    ON project_memberships (project_id, principal_issuer, principal_subject)
    WHERE revoked_at IS NULL;

-- Store metadata only. File bytes belong in a private bucket; never put a
-- public URL or a customer-provided filename in the object key.
CREATE TABLE IF NOT EXISTS project_files (
    file_id          TEXT PRIMARY KEY,
    project_id       TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    object_key       TEXT NOT NULL UNIQUE,
    original_name    TEXT,
    media_type       TEXT NOT NULL,
    byte_size        INTEGER NOT NULL CHECK (byte_size > 0),
    sha256           TEXT,
    scan_status      TEXT NOT NULL DEFAULT 'quarantined'
                     CHECK (scan_status IN ('quarantined', 'clean', 'rejected', 'delete-pending', 'deleted')),
    uploaded_by_issuer TEXT NOT NULL,
    uploaded_by_subject TEXT NOT NULL,
    created_at       TEXT NOT NULL,
    delete_after     TEXT,
    deleted_at       TEXT
);

CREATE INDEX IF NOT EXISTS idx_project_files_project_status
    ON project_files (project_id, scan_status, created_at DESC);

CREATE TABLE IF NOT EXISTS project_consents (
    consent_id       TEXT PRIMARY KEY,
    project_id       TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    purpose          TEXT NOT NULL CHECK (purpose IN ('store-intake', 'ai-transcription', 'ai-translation', 'ai-summary')),
    granted          INTEGER NOT NULL CHECK (granted IN (0, 1)),
    policy_version   TEXT NOT NULL,
    processor_label  TEXT,
    -- Who gave or refused this consent. Evidence without a subject cannot be
    -- shown to that client later, and cannot be withdrawn by the right person.
    consented_by_issuer  TEXT NOT NULL,
    consented_by_subject TEXT NOT NULL,
    captured_at      TEXT NOT NULL,
    withdrawn_at     TEXT
);

CREATE INDEX IF NOT EXISTS idx_project_consents_project_purpose
    ON project_consents (project_id, purpose, captured_at DESC);

-- Audit metadata only: do not record file contents, transcript text, signed
-- URLs, access tokens, or request bodies in this table.
CREATE TABLE IF NOT EXISTS project_access_events (
    event_id          TEXT PRIMARY KEY,
    project_id        TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    actor_issuer      TEXT NOT NULL,
    actor_subject     TEXT NOT NULL,
    action            TEXT NOT NULL CHECK (action IN ('view', 'upload', 'download', 'assign', 'revoke', 'delete', 'consent', 'scan')),
    target_file_id    TEXT REFERENCES project_files(file_id) ON DELETE SET NULL,
    created_at        TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_project_access_events_project_created
    ON project_access_events (project_id, created_at DESC);
