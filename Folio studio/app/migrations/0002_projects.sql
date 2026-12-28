CREATE TABLE projects (
 workspace_id TEXT NOT NULL REFERENCES memberships(workspace_id),
 id TEXT NOT NULL,
 title TEXT NOT NULL,
 head TEXT NOT NULL,
 updated_at INTEGER NOT NULL,
 PRIMARY KEY(workspace_id,id),
 FOREIGN KEY(workspace_id,id,head) REFERENCES revisions(workspace_id,project_id,id) DEFERRABLE INITIALLY DEFERRED
);
CREATE TABLE revisions (
 workspace_id TEXT NOT NULL,
 project_id TEXT NOT NULL,
 id TEXT NOT NULL,
 parent_id TEXT,
 body_key TEXT NOT NULL UNIQUE,
 digest TEXT NOT NULL,
 bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 2097152),
 created_at INTEGER NOT NULL,
 origin TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 2,
 PRIMARY KEY(workspace_id,project_id,id),
 FOREIGN KEY(workspace_id,project_id) REFERENCES projects(workspace_id,id),
 FOREIGN KEY(workspace_id,project_id,parent_id) REFERENCES revisions(workspace_id,project_id,id)
);
CREATE INDEX revision_history ON revisions(workspace_id,project_id,created_at DESC);
CREATE TABLE receipts (
 workspace_id TEXT NOT NULL,
 actor TEXT NOT NULL,
 operation TEXT NOT NULL,
 target TEXT NOT NULL,
 mutation_id TEXT NOT NULL,
 request_digest TEXT NOT NULL,
 project_id TEXT NOT NULL,
 revision_id TEXT NOT NULL,
 PRIMARY KEY(workspace_id,actor,operation,target,mutation_id),
 FOREIGN KEY(workspace_id,project_id,revision_id) REFERENCES revisions(workspace_id,project_id,id)
);
