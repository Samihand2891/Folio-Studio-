-- Earlier staged manifests did not record length. Conservatively reserve the
-- maximum document size until their terminal cleanup; never read private bodies
-- into migration output or silently undercount existing staging data.
UPDATE import_sessions SET body_bytes=2097152 WHERE cleaned=0 AND body_bytes=0;
