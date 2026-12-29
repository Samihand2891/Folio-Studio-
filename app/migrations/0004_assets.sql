CREATE TABLE assets (
 workspace_id TEXT NOT NULL REFERENCES memberships(workspace_id),
 id TEXT NOT NULL,
 purpose TEXT NOT NULL CHECK(purpose IN ('display','reference')),
 type TEXT NOT NULL CHECK(type IN ('image/jpeg','image/png','image/webp')),
 bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 10485760),
 digest TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('pending','ready','expired','retiring')),
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 width INTEGER,
 height INTEGER,
 source_key TEXT UNIQUE,
 display_key TEXT UNIQUE,
 display_bytes INTEGER NOT NULL DEFAULT 0,
 display_digest TEXT,
 PRIMARY KEY(workspace_id,id),
 CHECK(state!='ready' OR (source_key IS NOT NULL AND width>0 AND height>0 AND
   (purpose='reference' OR (display_key IS NOT NULL AND display_digest IS NOT NULL AND display_bytes>0))))
);
CREATE UNIQUE INDEX asset_scope_digest ON assets(workspace_id,purpose,digest)
 WHERE state IN ('pending','ready');
CREATE INDEX asset_expiry ON assets(workspace_id,state,expires_at);
CREATE TABLE upload_receipts (
 workspace_id TEXT NOT NULL,
 actor TEXT NOT NULL,
 mutation_id TEXT NOT NULL,
 request_digest TEXT NOT NULL,
 asset_id TEXT NOT NULL,
 PRIMARY KEY(workspace_id,actor,mutation_id),
 FOREIGN KEY(workspace_id,asset_id) REFERENCES assets(workspace_id,id)
);
CREATE TABLE upload_parts (
 workspace_id TEXT NOT NULL,
 asset_id TEXT NOT NULL,
 part INTEGER NOT NULL,
 digest TEXT NOT NULL,
 object_key TEXT NOT NULL UNIQUE,
 PRIMARY KEY(workspace_id,asset_id,part),
 FOREIGN KEY(workspace_id,asset_id) REFERENCES assets(workspace_id,id)
);
CREATE TABLE upload_leases (
 workspace_id TEXT NOT NULL REFERENCES memberships(workspace_id),
 id TEXT NOT NULL,
 expires_at INTEGER NOT NULL,
 PRIMARY KEY(workspace_id,id)
);
CREATE TABLE revision_assets (
 workspace_id TEXT NOT NULL,
 project_id TEXT NOT NULL,
 revision_id TEXT NOT NULL,
 asset_id TEXT NOT NULL,
 PRIMARY KEY(workspace_id,project_id,revision_id,asset_id),
 FOREIGN KEY(workspace_id,project_id,revision_id) REFERENCES revisions(workspace_id,project_id,id),
 FOREIGN KEY(workspace_id,asset_id) REFERENCES assets(workspace_id,id)
);
CREATE INDEX reverse_assets ON revision_assets(workspace_id,asset_id);
