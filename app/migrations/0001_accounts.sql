CREATE TABLE memberships (
 workspace_id TEXT PRIMARY KEY,
 issuer TEXT NOT NULL,
 email TEXT NOT NULL COLLATE NOCASE,
 subject TEXT,
 active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
 UNIQUE (issuer,email), UNIQUE (issuer,subject)
);
