ALTER TABLE website_exports ADD COLUMN kind TEXT NOT NULL DEFAULT 'website';
ALTER TABLE website_exports ADD COLUMN filename TEXT NOT NULL DEFAULT 'website.zip';
ALTER TABLE website_exports ADD COLUMN files_total INTEGER NOT NULL DEFAULT 0;
ALTER TABLE website_exports ADD COLUMN files_done INTEGER NOT NULL DEFAULT 0;

CREATE INDEX website_exports_expiry ON website_exports(workspace_id, expires_at);
