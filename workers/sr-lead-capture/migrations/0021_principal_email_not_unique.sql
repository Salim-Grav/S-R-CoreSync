-- One email, two identities.
--
-- idx_principals_email was unique across every row, which made it impossible for
-- the same person to be both a client and a staff member: the staff session's
-- principal insert hit the index and the sign-in failed with a store error. The
-- identity of a principal is (issuer, subject) — already unique below — and the
-- email is an attribute, not a key. It stays indexed for lookups, not unique.
DROP INDEX IF EXISTS idx_principals_email;
CREATE INDEX IF NOT EXISTS idx_principals_email_lookup
    ON principals (email);
