-- VirusTotal verdicts, recorded next to the file they describe.
--
-- project_files already had scan_status ('quarantined' / 'clean' / 'deleted');
-- what it could not say is *why*, so a staff member approving by hand left no
-- trace of what was checked. scan_note carries the provider's answer in words.
--
-- intake_files had no scan state at all: a public attachment was reviewed by a
-- human and approved 'pending' -> 'approved' with nothing having looked at the
-- bytes beyond their first 64. These three columns give it the same footing as
-- a project file: the hash, the verdict, and the reason.
ALTER TABLE project_files ADD COLUMN scan_note TEXT;
-- The verdict is not the status. scan_status is the delivery gate and its CHECK
-- constraint belongs to migration 0003 ('quarantined' / 'clean' / 'rejected' / ...),
-- so a provider verdict lives beside it rather than inside it: rebuilding a table
-- that other tables point at is not worth doing on a live D1 to add one word.
ALTER TABLE project_files ADD COLUMN scan_verdict TEXT;
ALTER TABLE intake_files ADD COLUMN sha256 TEXT;
ALTER TABLE intake_files ADD COLUMN scan_status TEXT NOT NULL DEFAULT 'unscanned';
ALTER TABLE intake_files ADD COLUMN scan_verdict TEXT;
ALTER TABLE intake_files ADD COLUMN scan_note TEXT;
