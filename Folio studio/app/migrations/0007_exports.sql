CREATE TABLE website_exports (
 workspace_id TEXT NOT NULL,
 project_id TEXT NOT NULL,
 review_id TEXT NOT NULL,
 revision_id TEXT NOT NULL,
 id TEXT NOT NULL,
 actor TEXT NOT NULL,
 mutation_id TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('preparing','ready','failed','cancelled','expired')),
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 prepared_at INTEGER,
 body_key TEXT,
 digest TEXT,
 bytes INTEGER,
 PRIMARY KEY(workspace_id,project_id,id),
 UNIQUE(workspace_id,project_id,actor,mutation_id),
 FOREIGN KEY(workspace_id,project_id,review_id) REFERENCES reviews(workspace_id,project_id,id)
);
