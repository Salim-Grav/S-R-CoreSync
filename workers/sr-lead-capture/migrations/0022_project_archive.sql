-- A client folder can be put away without destroying it: an archived dossier
-- disappears from the workspace and the totals, and comes back untouched.
ALTER TABLE projects ADD COLUMN archived_at TEXT;
