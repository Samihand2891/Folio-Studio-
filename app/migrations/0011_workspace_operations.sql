ALTER TABLE import_sessions ADD COLUMN body_bytes INTEGER NOT NULL DEFAULT 0;
CREATE TABLE workspace_challenges (
 workspace_id TEXT NOT NULL REFERENCES memberships(workspace_id),
 id TEXT NOT NULL, actor TEXT NOT NULL, proof_digest TEXT NOT NULL,
 created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
 PRIMARY KEY(workspace_id,id)
);
CREATE TABLE workspace_closures (
 workspace_id TEXT PRIMARY KEY REFERENCES memberships(workspace_id),
 id TEXT NOT NULL, actor TEXT NOT NULL, requested_at INTEGER NOT NULL,
 remove_after INTEGER NOT NULL, state TEXT NOT NULL CHECK(state IN ('pending','removed'))
);
CREATE TABLE workspace_audit (
 workspace_id TEXT NOT NULL, id TEXT PRIMARY KEY, operation TEXT NOT NULL,
 created_at INTEGER NOT NULL
);
