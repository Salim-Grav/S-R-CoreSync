-- The login address is the owner's to choose. Cloudflare proves identity once,
-- but the address he types every day should be his company one. access_email
-- remembers which Access identity owns the account so /admin/account can find it
-- again even after the login address changes.
ALTER TABLE staff_accounts ADD COLUMN access_email TEXT;
CREATE INDEX IF NOT EXISTS idx_staff_accounts_access_email ON staff_accounts (access_email);
UPDATE staff_accounts SET access_email = email WHERE access_email IS NULL;
