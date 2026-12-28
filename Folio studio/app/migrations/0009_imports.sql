CREATE TABLE import_sessions (
 workspace_id TEXT NOT NULL REFERENCES memberships(workspace_id),
 actor TEXT NOT NULL,
 id TEXT NOT NULL,
 mutation_id TEXT NOT NULL,
 body_key TEXT NOT NULL UNIQUE,
 digest TEXT NOT NULL,
 expires_at INTEGER NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('staged','cancelled','done')),
 PRIMARY KEY(workspace_id,id),
 UNIQUE(workspace_id,actor,mutation_id)
);
CREATE TABLE import_files (
 workspace_id TEXT NOT NULL,
 import_id TEXT NOT NULL,
 file_id TEXT NOT NULL,
 asset_id TEXT NOT NULL,
 PRIMARY KEY(workspace_id,import_id,file_id),
 FOREIGN KEY(workspace_id,import_id) REFERENCES import_sessions(workspace_id,id) ON DELETE CASCADE,
 FOREIGN KEY(workspace_id,asset_id) REFERENCES assets(workspace_id,id)
);
CREATE INDEX import_expiry ON import_sessions(workspace_id,expires_at);
