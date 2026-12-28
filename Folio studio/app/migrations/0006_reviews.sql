CREATE TABLE reviews (
 workspace_id TEXT NOT NULL,
 project_id TEXT NOT NULL,
 revision_id TEXT NOT NULL,
 id TEXT NOT NULL,
 actor TEXT NOT NULL,
 mutation_id TEXT NOT NULL,
 digest TEXT NOT NULL,
 expires_at INTEGER NOT NULL,
 desktop TEXT CHECK(desktop IN ('pass','fail')),
 phone TEXT CHECK(phone IN ('pass','fail')),
 PRIMARY KEY(workspace_id,project_id,id),
 UNIQUE(workspace_id,project_id,actor,mutation_id),
 FOREIGN KEY(workspace_id,project_id,revision_id) REFERENCES revisions(workspace_id,project_id,id)
);
