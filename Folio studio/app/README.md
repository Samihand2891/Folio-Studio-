# Folio Studio local development

Run from this directory with npm 10+ and Node 24. The lock includes a local Node 24 for npm scripts. Keep this directory separate from the prototype. Never serve the parent directory.

1. Install with `npm ci`. Prefer Node 24 for bootstrap too.
2. Run `npm run typecheck`, `npm test` and `npm run build`.
3. Start `npm run dev` and leave the terminal running. In another terminal run `npm run smoke` against http://127.0.0.1:4321. This checks a dev-only Worker endpoint and the previously built output.
4. Tests read the synthetic v1 fixture directly. They never touch the prototype's browser storage. No fixture reset is needed for the scaffold.

Import through src/document (schema and commands), src/renderer (semantic output), src/studio (React and local state) and src/server (authorized services). Keep handlers in src/pages, SQL and object keys in src/server/storage, policy in src/server/services. Use tests/contracts for pure tests, tests/browser for focused journeys. This configuration is for local development only.

## Local identities

Before dev, add `LOCAL_FIXTURES=on` to the ignored app/.dev.vars for synthetic testing only. Run `npm run migrate` and `npm run seed`. Both commands use local D1. Visit http://127.0.0.1:4321 and choose a test account. For automated tests set the local cookie `folio-local=A` or `folio-local=B` with Path=/ on 127.0.0.1 for a synthetic session. Delete the cookie to end it. A configured STUDIO_ORIGIN disables this mechanism. The integration check `npm run test:session` uses a temporary revocation fixture and a read-only guard on B.

Admit a local fixture by inserting its unique local issuer/email pair and workspace via the seed SQL. To revoke A run `npm run db -- "UPDATE memberships SET active=0 WHERE workspace_id='workspace-A' AND issuer='local'"`. Use 1 to readmit. Seeding preserves existing status. For a future protected deployment use a separately authorized D1, exact HTTPS STUDIO_ORIGIN, ACCESS_ISSUER and ACCESS_AUDIENCE, and preapproved issuer/email pairs. Never seed synthetic rows there. Verify the external Access policy before use.

## Local revision checks

After migrations and seed, start the local Worker. Run `node tests/workers/revisions.mjs` from app/ to exercise a dedicated synthetic design under B. It reuses the creation receipt, adds two saved revisions per run and temporarily installs a transaction failure trigger limited to that design. Run independently from the session suspension test. A separate `npm test` case simulates an R2 write interruption before the transaction. See [the save protocol](../spec/08-data-and-sync.md#t05--local-revision-contract).

## Local image checks

Apply migrations. With the local Worker running, use `node tests/workers/assets.mjs` for the synthetic B media fixture. This creates fresh local image bytes on rerun and uses the offline Images simulator. Run `node tests/workers/assets-quota.mjs` separately from the session checks. It creates a disposable C workspace, races the remaining capacity and removes only that fixture in a finally block. Never enable remote Images in these tests. See [the upload protocol](../spec/08-data-and-sync.md#t08--local-private-image-contract).

## Local checkpoint and restore checks

Run `node tests/workers/restore.mjs` against the local Worker after applying migrations. It creates or reuses a third dedicated B project and verifies the [checkpoint and restore contract](../spec/08-data-and-sync.md#t25--checkpoint-and-restore-protocol). Retest `node tests/workers/revisions.mjs` and `npm test` after persistence changes.

Use `PATH="$PWD/node_modules/.bin:$PATH" tsx tests/workers/retention.ts` for an isolated, nonpersistent D1 and R2 simulation. No account data is required. The maintenance helpers in src/server/storage/retention.ts accept a verified scope. Register revision dependencies in resource_pins and asset-only holds in asset_pins before relying on this cleanup in any hosted environment. T30 owns the operational integration. Do not expose clock overrides to a browser.

## Local website export checks

Apply migrations through `0008_export_metadata.sql` and keep the local Worker running. Run `npm test` for the portable renderer and ZIP contract tests (`tests/contracts/portable.test.ts`), then `node tests/workers/exports.mjs` for the authorized export job/API fixture. The Worker check temporarily toggles the workspace A invitation and restores it in a `finally` block, so run it sequentially rather than beside another test that uses A or B. It creates or reuses the synthetic two-page Review fixture and writes local D1/R2 test rows. Then run `node tests/browser/exports.mjs` to download, unpack and open a fresh ZIP offline and under root/nested HTTP paths at desktop and phone widths. Its Chromium screenshots are written to `app/evidence/t13-*.png`. If workspace A has reached five fixture designs, the browser script falls back to workspace B and reports which account it used. These are local synthetic checks; real Cloudflare bindings, staging downloads and scheduled cleanup remain T15/T30 work.

## Local competing edits

Run `node tests/browser/conflict.mjs` on its own. The local Worker must be running and the synthetic C identity must be uninvited. The test gives C a fresh workspace, uses two independent Chromium contexts and disables that temporary membership on exit. Prior synthetic designs stay intact. Do not run at the same time as assets-quota.mjs. Compare app/evidence/t26-desktop.png and app/evidence/t26-phone.png. The [resolution controls](../spec/06-ui-design.md#t26--resolve-competing-edits) keep emergency recovery separate from website files.

If synthetic A is full, workspace and sync checks can reuse the original Pencil studies creation receipt after verifying the unique project. This checks reopening. To exercise creation through the UI use an isolated test installation with space for a new design.

## Private v2 recovery

See [BACKUP-API.md](BACKUP-API.md). Apply migrations through 0011. Run `PATH="$PWD/node_modules/.bin:$PATH" tsx tests/workers/backups.ts` for nonpersistent local D1/R2/Images checks. The script creates and removes its own runtime config and touches no shared fixtures.

## Workspace storage and closure

Apply migrations through 0012. Older staged manifests reserve their maximum 2 MiB until cleanup. The recovery Worker check now also covers quota races, export reservation release, stale review digest, A/B closure protection, immediate revocation, delayed anonymized removal and retry after injected R2 failure. Run `tsx tests/workers/retention.ts` for controlled-clock retention checks with all migrations. See BACKUP-API.md for T30 routes and the explicit hosted fresh-authentication gate. Internal removal is callable by an operator job; no production cron or remote job is configured.

## Local website candidates

See [WEBSITE-API.md](WEBSITE-API.md) for the W02 service, test commands and examples. Keep a plan, choose **Try website**, inspect Phone and choose **Apply with checkpoint**. Save and Review before downloading. See the [synthetic ZIP](evidence/w03-accepted.zip).

## Local MCP client

Run `npm run mcp:demo` for an isolated read of a synthetic design. See [the client guide](MCP-LOCAL.md) for interactive commands, fixture isolation, limits and tests.

To submit and reopen a private synthetic proposal, run `npm run mcp:demo -- --proposals roundtrip transit`. See [the proposal client](MCP-CLIENT.md) for preparation, exact retries and access limits. This process is isolated from the editor.

## Folio sign-in

See [LOGIN.md](LOGIN.md) for the isolated password demo, Chromium verification and the authorized Google setup. The existing workspace picker and Access path remain the default outside this opt-in mode.
