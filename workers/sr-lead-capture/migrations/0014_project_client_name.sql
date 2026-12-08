-- A client is a folder before it is a project.
--
-- The owner drops whatever the client sent — a Word plan, a PDF, an Excel sheet,
-- a phone photo — for the same company, on different days. Those files have to
-- land in one place and add up to one plan, so the company needs to be a fact on
-- the project rather than something only a session title happens to remember.
ALTER TABLE projects ADD COLUMN client_name TEXT;

CREATE INDEX IF NOT EXISTS idx_projects_client ON projects (client_name);
