ALTER TABLE revisions ADD COLUMN snapshot_state TEXT NOT NULL DEFAULT 'retained'
 CHECK(snapshot_state IN ('retained','retiring','expired'));
ALTER TABLE revisions ADD COLUMN remove_after INTEGER;
ALTER TABLE assets ADD COLUMN remove_after INTEGER;

CREATE TABLE resource_pins (
 workspace_id TEXT NOT NULL,
 project_id TEXT NOT NULL,
 revision_id TEXT NOT NULL,
 kind TEXT NOT NULL,
 owner_id TEXT NOT NULL,
 expires_at INTEGER,
 PRIMARY KEY(workspace_id,project_id,revision_id,kind,owner_id),
 FOREIGN KEY(workspace_id,project_id,revision_id) REFERENCES revisions(workspace_id,project_id,id)
);
CREATE TABLE asset_pins (
 workspace_id TEXT NOT NULL,
 asset_id TEXT NOT NULL,
 kind TEXT NOT NULL,
 owner_id TEXT NOT NULL,
 expires_at INTEGER,
 PRIMARY KEY(workspace_id,asset_id,kind,owner_id),
 FOREIGN KEY(workspace_id,asset_id) REFERENCES assets(workspace_id,id)
);
CREATE TABLE checkpoints (
 workspace_id TEXT NOT NULL,
 project_id TEXT NOT NULL,
 revision_id TEXT NOT NULL,
 id TEXT NOT NULL,
 name TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 actor TEXT NOT NULL,
 mutation_id TEXT NOT NULL,
 request_digest TEXT NOT NULL,
 automatic INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(workspace_id,project_id,id),
 UNIQUE(workspace_id,project_id,actor,mutation_id,automatic),
 FOREIGN KEY(workspace_id,project_id,revision_id) REFERENCES revisions(workspace_id,project_id,id)
);
CREATE TRIGGER pin_retained_revision BEFORE INSERT ON resource_pins BEGIN
 SELECT RAISE(ABORT,'Snapshot unavailable') WHERE NOT EXISTS(
  SELECT 1 FROM revisions WHERE workspace_id=NEW.workspace_id
  AND project_id=NEW.project_id AND id=NEW.revision_id AND snapshot_state='retained');
 UPDATE revisions SET remove_after=NULL WHERE workspace_id=NEW.workspace_id
  AND project_id=NEW.project_id AND id=NEW.revision_id;
END;
CREATE TRIGGER pin_ready_asset BEFORE INSERT ON asset_pins BEGIN
 SELECT RAISE(ABORT,'Asset unavailable') WHERE NOT EXISTS(
  SELECT 1 FROM assets WHERE workspace_id=NEW.workspace_id AND id=NEW.asset_id AND state='ready');
 UPDATE assets SET remove_after=NULL WHERE workspace_id=NEW.workspace_id AND id=NEW.asset_id;
END;
CREATE TRIGGER retain_linked_asset BEFORE INSERT ON revision_assets BEGIN
 SELECT RAISE(ABORT,'Asset unavailable') WHERE NOT EXISTS(
  SELECT 1 FROM assets WHERE workspace_id=NEW.workspace_id AND id=NEW.asset_id AND state='ready');
 UPDATE assets SET remove_after=NULL WHERE workspace_id=NEW.workspace_id AND id=NEW.asset_id;
END;
CREATE TRIGGER checkpoint_pin AFTER INSERT ON checkpoints BEGIN
 INSERT INTO resource_pins VALUES(NEW.workspace_id,NEW.project_id,NEW.revision_id,'checkpoint',NEW.id,NULL);
END;
CREATE TRIGGER restore_guard AFTER INSERT ON receipts WHEN NEW.operation='restore' BEGIN
 INSERT INTO checkpoints
 SELECT workspace_id,project_id,parent_id,id,'Before restore',created_at,NEW.actor,NEW.mutation_id,NEW.request_digest,1
 FROM revisions WHERE workspace_id=NEW.workspace_id AND project_id=NEW.project_id AND id=NEW.revision_id;
END;
