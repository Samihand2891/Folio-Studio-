# Folio Studio · Read this file first

**Phase** — M1 implementation before evaluation. **Ready** — none. **Active claims** — W02. **Last update** — 2026-12-29.

The [implementation plan](implementation-plan.md) defines acceptance. Work under app/ only for software. Preserve the [local prototype](index.html) and separate browser drafts. No deployment, real migration or participant session authorized. Use file paths and test evidence in this workspace.

## Core direction · D18

Read [the website builder](spec/15-website-builder.md) before extending the editor. The canvas captures structure. A feature brief guides the design and development of a functioning site. [W01–W05](implementation-plan.md#website-builder) are proposed implementation work, with B15 as the quality check. W01 delivers session-only planning. W02 is the next proposed slice for candidate generation. Track this work separately from the manual beta and staging gates.

## Catalog and builder work

| Ticket | Lane | Needs | Status | Session / date | Evidence or blocker |
| --- | --- | --- | --- | --- | --- |
| [T41 · Catalog contract](implementation-plan.md#t41) | Document | T23 | Done | catalog-root / 2026-12-29 | All ten integrated starters passed isolated project creation, replay, reopening and sample exclusion. |
| [T42 · Original portfolio collection](implementation-plan.md#t42) | Document | T23 | Done | portfolio-collection / 2026-12-29 | Nine original factories; public research in app/TEMPLATE-RESEARCH.md; 32 contracts, clean typecheck and 189 offline Chromium page/width checks; 18 t42 screenshots. |
| [T43 · Browse and use templates](implementation-plan.md#t43) | Frontend | T23 T40 | Done | catalog-ui / 2026-12-29 | Ten integrated starters passed Chromium/local Worker browse, preview, create/edit/save/reopen. Existing Writing journey, 32 contracts, typecheck, build and smoke passed. |
| [W01 · Describe a site](implementation-plan.md#w01) | Frontend | T16 T22 T40 | Done | brief-sol / 2026-12-29 | Local Worker Chromium brief.mjs passed; scoped session-only plan, corrected routes, cancel/focus, backup exclusion and unchanged heads. |
| [W02 · Build an editorial candidate](implementation-plan.md#w02) | Backend | W01 T12 T28 | Active | candidate-root / 2026-12-29 | Authorized local candidate API, typed operations, outcomes, validation and integration evidence. |

## Start or resume

1. Read this ledger through the latest handoff. Then read [AGENTS.md](AGENTS.md), [context.md](context.md), every [spec chapter](spec/00-overview.md) in order, the three historical files listed in AGENTS.md and the [implementation plan](implementation-plan.md). Open the ticket's references and inspect current files before editing.
2. Confirm that all IDs in **Needs** are Done, their outputs exist and the prerequisites in the ticket are satisfied. Pick an unclaimed Ready ticket in the main queue. A Paused ticket with a clear handoff can be resumed. The founder path requires explicit scope. Never assume a claim expired just because the chat went quiet.
3. Re-read the ledger immediately before claiming. Set the row to Active, record a unique session label and date, list intended files in the handoff log and refresh the top summary. Re-read to confirm ownership. Coordinate overlapping paths before starting. If two sessions claim the same work, stop and reconcile rather than overwriting either change. This Markdown ledger cannot lock concurrent writes.
4. Update the row and append a dated entry at a checkpoint, blocker, pause or completion. Preserve other sessions' rows and history. Link evidence, mention gaps and leave one concrete next action. Never record credentials, participant data or draft content.
5. Mark Done only after the ticket's implementation and focused checks pass, with evidence and documentation updated. Promote newly unblocked rows to Ready, update the summary and release your claim. If proof becomes invalid, reopen the row and recheck downstream work. For a lost session, inspect changes and evidence, confirm the previous worker is inactive and log the takeover before resuming.

**Status key** — Waiting depends on unfinished work. Ready is available. Active has a named owner. Paused has a resumable handoff. Blocked has an unmet external requirement or defect and a stated unblock action. Done has verified ticket evidence. Held is outside the current queue. Keep the session label on completed rows for provenance.

## Main queue

| Ticket | Lane | Needs | Status | Session / date | Evidence or blocker |
| --- | --- | --- | --- | --- | --- |
| [T01 · Boot a clean studio project](implementation-plan.md#t01) | Build | None | Done | forge / 2026-12-27 | app/ clean npm ci, typecheck, 2 contract tests, build and smoke passed using commands above. npm audit flags 7 transitive SVGO findings, review before staging. Next T02. |
| [T02 · Admit one invited creator](implementation-plan.md#t02) | Backend | T01 | Done | forge / 2026-12-27 | app/ npm run migrate, seed, test:session, typecheck, test and build passed. Local D1 revocation trigger tested. Real Access awaits staging. Next T03. |
| [T03 · Create and reopen an empty design](implementation-plan.md#t03) | Backend | T02 | Done | forge / 2026-12-27 | app/ npm run migrate, typecheck, build, test (5) and node tests/workers/projects.mjs passed before and after dev restart. Failed storage simulated in unit test. Next T04 and T05. |
| [T04 · Open Blank from a private workspace](implementation-plan.md#t04) | Frontend | T03 | Done | canvas / 2026-12-27 | app/ npm test, npm run typecheck, npm run build and node tests/browser/workspace.mjs passed. Chromium A/B, Tab focus, failure/retry. evidence/t04-{desktop,phone}.png. Editor, PPT and Work referenced. One blank page and native dialog. Next T06. |
| [T05 · Commit a draft exactly once](implementation-plan.md#t05) | Backend | T03 | Done | vault / 2026-12-27 | app/ npm run migrate, typecheck, build, npm test (6) and node tests/workers/revisions.mjs passed. Local D1 abort and race verified. R2 interruption simulated. Next T08. |
| [T06 · Type a heading and recover it locally](implementation-plan.md#t06) | Frontend | T04 | Done | canvas / 2026-12-27 | app/ npm test, npm run typecheck, npm run build and node tests/browser/recovery.mjs passed. Chromium A/B native undo, Escape, Layers and quota. evidence/t06-{desktop,phone}.png. Editor/PPT/Work consulted. Flow text with compact panel toggles. Next T07. |
| [T07 · Sync the newest edit to another browser](implementation-plan.md#t07) | Frontend | T05 T06 | Done | canvas / 2026-12-27 | app/ npm test, npm run typecheck, npm run build and node tests/browser/{workspace,recovery,sync}.mjs individually passed. Chromium Ctrl+S, offline, lost receipt, delayed ACK, peer and sign-in. Editor/PPT/Work referenced, separate statuses and inline alert in evidence/t07-{desktop,phone}.png. Next T09 and T10. |
| [T08 · Store and retrieve a private image](implementation-plan.md#t08) | Backend | T05 | Done | vault / 2026-12-27 | app/ npm run migrate, typecheck, build, npm test and node tests/workers/{assets,assets-quota,projects,revisions}.mjs individually passed. Local IMAGES, D1, R2. Check remote service at T15. Next T25. |
| [T09 · Add and replace a portrait safely](implementation-plan.md#t09) | Frontend | T07 T08 | Done | iris / 2026-12-27 | app/ npm test, npm run typecheck, npm run build, node tests/browser/photos.mjs passed. Editor and PPT selection, Demo1 pp 1–2 photo proportions, modal and keyboard Enter, evidence/t09-{desktop,phone}.png. Next T11. |
| [T10 · Build a two-page site with a return link](implementation-plan.md#t10) | Frontend | T07 | Done | forge / 2026-12-27 | app/ node tests/browser/pages.mjs passed after reopen, focus and stable return links. Editor, PPT, Work consulted. See app/evidence/t10-{desktop,phone}.png. Next T12. |
| [T11 · Inspect a working draft on desktop and phone](implementation-plan.md#t11) | Frontend | T09 T10 | Done | iris / 2026-12-27 | app/ npm test, npm run typecheck, npm run build and node tests/browser/{pages,preview}.mjs individually passed. Editor, PPT and Work consulted. Device controls outside sheet. Escape, Back, offline and focus verified. evidence/t11-{desktop,phone}.png. Next T13. |
| [T12 · Freeze the visitor version for review](implementation-plan.md#t12) | Backend | T08 T10 | Done | forge / 2026-12-27 | app/ migrate, typecheck, test, build and node tests/workers/reviews.mjs passed. Warning permits download eligibility, stale and foreign reviews denied, private markers absent. Next T13 after T11. |
| [T13 · Produce a portable two-page ZIP](implementation-plan.md#t13) | Backend | T11 T12 | Done | flash / 2026-12-28 | app/ npm run migrate (0008), typecheck, test (14), build, smoke, node tests/workers/{exports,reviews}.mjs and node tests/browser/exports.mjs passed. ZIP verified in memory and from extracted files via file://, HTTP root and /examples/asha/ desktop/phone; evidence/t13-{file-desktop,root-desktop,nested-desktop,nested-phone}.png. Next T14. |
| [T14 · Review and take the website home](implementation-plan.md#t14) | Frontend | T11 T13 | Done | sol / 2026-12-28 | Typecheck, 14 contracts, build, smoke, node tests/browser/review.mjs and exports.mjs passed. Two accounts, new draft with heading/image/second page, offline files and nested HTTP. Editor PPT Work inspected. app/evidence/t14-{desktop,phone}.png. |
| [T15 · Run the two-account path on private staging](implementation-plan.md#t15) | Ops | T14 | Blocked | sol / 2026-12-28 | Private runbook app/STAGING.md written. Wrangler built Worker local port 8800 returned 403 for fixture session and 404 for picker. Needs an authorized Cloudflare account, private Access origin, isolated D1/R2/Images and approved synthetic identities. No remote calls or deployment. |
| [T16 · Restructure pages without breaking links](implementation-plan.md#t16) | Frontend | T14 | Done | pages / 2026-12-28 | app/ npm test 22, npm run typecheck, node tests/browser/structure.mjs, pages.mjs and preview.mjs passed individually in local Worker and Chromium. Editor PPT Work informed section list and impact dialog. evidence/t16-{desktop,phone}.png. Next T23. |
| [T17 · Style text without losing structure](implementation-plan.md#t17) | Frontend | T14 | Done | resume / 2026-12-28 | app/src/document/typography, renderer/Text, studio/TypedText and TextSettings. Fixed browser selectors, range and ZIP path. npm test 22 passed, typecheck clean, node tests/browser/typography.mjs passed with local Worker and offline ZIP. evidence/t17-{desktop,phone}.png. Next T23 after T16. |
| [T18 · Drop a photo next to or above text](implementation-plan.md#t18) | Frontend | T14 | Done | flow / 2026-12-28 | app/ npm test 22, npm run typecheck clean, node tests/browser/flow.mjs passed on local Worker in Chromium. Four placements via keyboard and pointer at 50%, undo and phone. evidence/t18-{guide,desktop,phone}.png. T19 and T20 now ready. |
| [T19 · Arrange a responsive photo gallery](implementation-plan.md#t19) | Frontend | T18 | Done | flow / 2026-12-28 | app/ npm test 22, typecheck and node tests/browser/gallery.mjs passed. Verified exact 584/583 inner width, delayed media, frame undo and offline ZIP parity at 390. evidence/t19-{desktop,phone}.png. T22 ready. |
| [T20 · Compose a layered portrait](implementation-plan.md#t20) | Frontend | T18 | Done | resume / 2026-12-28 | Implemented document/freeform, renderer/Freeform, studio/Layers, integration and tests. 24 contracts, typecheck, node tests/browser/layers.mjs passed. Four labels, circles, synthetic portrait, locks, order, cancellation and undo in app/evidence/t20-{desktop,preview}.png. |
| [T21 · Preserve or repair a phone composition](implementation-plan.md#t21) | Frontend | T19 T20 | Done | resume / 2026-12-28 | app/src/studio/Phone, renderer/fit, Freeform and static script. npm test 25, typecheck and browser/phone.mjs + layers.mjs passed, gallery delayed media via T19. Seven widths, offline ZIP, 200 percent CSS zoom, custom positions and reset. app/evidence/t21-stack.png. Next T24 when T22 T23 done. |
| [T22 · Copy work independently and link on demand](implementation-plan.md#t22) | Frontend | T16 T19 | Done | flow / 2026-12-28 | app/src/document/work, WorkSettings, WorkCard and filtered visitor projection. npm test 27, npm run typecheck and node tests/browser/work.mjs passed locally. Verified independent and linked placements, image crop, unlink, undo, delete impact, reopen and ZIP. evidence/t22-{linked,compare}.png. T24, T27, T28 ready. |
| [T23 · Start a writing site and add an entry](implementation-plan.md#t23) | Frontend | T16 T17 | Done | pages / 2026-12-28 | Writing starter, nested entries, explicit sample inclusion and keyboard skip. app/ npm test 27, npm run typecheck, node tests/browser/writing.mjs, workspace.mjs and thumbnails.mjs passed individually. Chromium and local Worker, offline no-script ZIP with media, both entry links and return, 390 and 930 toolbar bounds. evidence/t23-{desktop,phone}.png. Next T27 after T22. |
| [T24 · Repair confirmed breakage in Review](implementation-plan.md#t24) | Frontend | T14 T21 T22 T23 | Done | repair-sol / 2026-12-29 | npm run typecheck, npm test (27), npm run build and node tests/browser/repair.mjs passed. Seven-width scan, hidden-node mapping, exact Fix focus, Return to Review and warning-only ZIP; offline ZIP seven widths. evidence/t24-{issues,repaired,phone}.png. T29 waits on T28. |
| [T25 · Checkpoint and restore a design or one page](implementation-plan.md#t25) | Backend | T05 T08 | Done | vault / 2026-12-27 | app/ npm run migrate, typecheck, build, npm test (10), node tests/workers/restore.mjs and revisions.mjs plus tsx tests/workers/retention.ts passed. Internal cleanup, no hosted schedule. Next T26. |
| [T26 · Resolve competing edits without losing either copy](implementation-plan.md#t26) | Frontend | T07 T25 | Done | vault / 2026-12-27 | app/ npm run typecheck, build, npm test (10), node tests/browser/{conflict,sync,workspace}.mjs individually passed. At capacity reran shared checks by verified fixture reopen. Editor PPT Work informed keyboard dialog, two comparison cards in evidence/t26-{desktop,phone}.png. Next T29 after T24 and T28. |
| [T27 · Return to a previous page safely](implementation-plan.md#t27) | Frontend | T22 T25 | Done | history-resume / 2026-12-29 | Local Worker/Chromium history.mjs passed: checkpoint, pending guard, preview/cancel, linked Home restore, exact retry, Work isolation, undo/reload and unchanged ZIP. Integration seven-width offline check passed. |
| [T28 · Round-trip a private v2 backup](implementation-plan.md#t28) | Backend | T08 T22 T23 | Done | backup-resume / 2026-12-29 | Isolated backups.ts D1/R2/Images tests passed: consent, binary retry, confirmation receipt, backup, cancellation, expiry and injected R2 deletion retry. Root independently verified HTTP inline/segmented 3 MiB PNG cross-account round trip. API app/BACKUP-API.md. |
| [T29 · Back up a broken or offline draft and reopen it](implementation-plan.md#t29) | Frontend | T24 T26 T28 | Done | repair-sol / 2026-12-29 | typecheck, 27 contracts and browser/backup.mjs passed. Offline failed-upload originals, private consent, partial/missing copies, cloud backup, segmented R→C round trip, exact confirmation retry, cancellation escape and narrow dialog. evidence/t29-{offline,restored,narrow}.png. |
| [T30 · Keep a workspace usable at its storage limit](implementation-plan.md#t30) | Backend | T13 T25 T28 | Done | backup-resume / 2026-12-29 | Isolated D1/R2/Images backups.ts quota race, backup at capacity, export reservation/release, stale review, closure denial/revocation, deletion retry, delayed anonymization and foreign asset protection passed. Typecheck, 27 contracts, build and retention.ts passed. API app/BACKUP-API.md; migrations through 0012. |
| [T31 · Recover from quota and report a failed save](implementation-plan.md#t31) | Frontend | T29 T30 | Done | finish-local / 2026-12-29 | Chromium quota.mjs passed simulated 429, clipboard, private backup, cleanup, cancellation and scoped R closure. |
| [T32 · Hand off a reproducible private beta build](implementation-plan.md#t32) | Ops | T15 T27 T31 T40 | Waiting | — | Authorized staging access for the integrated build. |
| [T33 · Enter a synthetic workspace locally](implementation-plan.md#t33) | Backend | T02 | Done | forge / 2026-12-27 | node tests/workers/access.mjs, npm test and typecheck passed. Unauthenticated API still denied. Next T34. |
| [T34 · Choose a local fixture without editing cookies](implementation-plan.md#t34) | Frontend | T33 | Done | forge / 2026-12-27 | app/ node tests/browser/local.mjs passed with keyboard A then B, test-results/local-{A,B}.png. Editor/PPT palette, standalone panel instead of Work modal. Typecheck only flagged concurrent T04 api.ts. Next integrate T04. |
| [T35 · Reopen a verified invitation safely](implementation-plan.md#t35) | Backend | T02 | Done | forge / 2026-12-27 | app/ npm test (7), typecheck and node tests/workers/session.mjs passed. Real issuer awaits T15. Next T36. |
| [T36 · Recognize a saved design on return](implementation-plan.md#t36) | Frontend | T04 | Done | forge / 2026-12-27 | app/ node tests/browser/thumbnails.mjs and typecheck passed. evidence/t36-desktop.png and t36-phone.png. Simplified Editor/PPT sheets, no dialog. Next T07 after T06. |
| [T37 · Protect the authenticated editor response](implementation-plan.md#t37) | Backend | T04 | Done | forge / 2026-12-27 | app/ npm run typecheck, build, node tests/browser/{policy,local}.mjs passed. wrangler dev --local --config dist/server/wrangler.json --port 8800 rejected synthetic session (403), /local (404). Next T38. |
| [T38 · Keep a private note with a selected item](implementation-plan.md#t38) | Frontend | T06 | Done | forge / 2026-12-27 | app/ node tests/browser/notes.mjs and npm run typecheck passed. evidence/t38-{desktop,phone}.png. Editor/PPT tabs with narrow overlay, Work context maintained. Next T10 after T07. |
| [T39 · Recover a ZIP that finishes during cancellation](implementation-plan.md#t39) | Frontend | T14 | Done | sol / 2026-12-28 | Typed API error code distinguishes completed cancellation race. app/ npm run typecheck (0 errors) and node tests/browser/review.mjs passed. Browser held real ready response, cancelled, refreshed, and downloaded same archive. |
| [T40 · Studio appearance](implementation-plan.md#t40) | Frontend | T04 T11 T14 | Done | finish-local / 2026-12-29 | appearance.mjs passed System, Light, Dark, reload, narrow dialog, canvas and preview isolation. |

## Founder compatibility · Held separately

These tickets protect the original portfolio. They do not block the main queue. Do not offer legacy import or touch real browser data before B14 and the creator's explicit choice.

| Ticket | Lane | Needs | Status | Session / date | Evidence or blocker |
| --- | --- | --- | --- | --- | --- |
| [L01 · Preview a legacy file without altering it](implementation-plan.md#l01) | Backend | T28 | Held | — | Founder compatibility work explicitly in scope. Use synthetic data. |
| [L02 · Render the founder's reading and work layouts](implementation-plan.md#l02) | Frontend | T23 T22 | Held | — | Founder compatibility work explicitly in scope. Use synthetic data. |
| [L03 · Preserve the founder's activity, roles and mascot](implementation-plan.md#l03) | Frontend | T21 L02 | Held | — | Founder compatibility work explicitly in scope. Use synthetic data. |
| [L04 · Compare an original local portfolio with its conversion](implementation-plan.md#l04) | Frontend | L01 L03 T29 | Held | — | Founder compatibility work explicitly in scope. Use synthetic data. |

## Environment and gates

- **Baseline** — Original root HTML SHA-256 at intake is `b57e59ca446ed4b69f57823698e9703ca32e0428647c3791e63a18dfa736e7ca`. Preserve owner edits if it changes. Never restore this hash over newer work.
- **Local commands** — From app/ with npm 10.9.4 and local Node 24.24.0 run `npm ci --prefer-offline --no-audit`, `npm run typecheck`, `npm test`, `npm run build`, `npm run dev`, then `npm run smoke` when ready. Stop via `npm run dev -- stop`. T01 fixtures read-only. Track [implementation choices](design-decisions.md).
- **Private staging** — Unverified. T15 needs a designated origin, separate D1/R2 bindings, identity policy and authorization. Record aliases and build evidence only. No public deployment, paid provisioning or invitations are authorized by this ledger.
- **Evaluation** — Not started. T32 hands off a candidate. [B01–B13](spec/12-testing-and-acceptance.md) remain unscored until separately exercised. B14 is a separate legacy gate. Guided sessions and M2 are later.

## Lightweight model task record · 2026-12-28

This session finished T13 as a lightweight-model pass. Keep this record for tomorrow's higher-end model to re-evaluate rather than treating every implementation choice as final. No deployment, handle, live site or real account was used.

- **Main session completed** — inspected the interrupted forge partial files; added `migrations/0008_export_metadata.sql` (`kind`, `filename`, progress, expiry index); completed `storage/exports.ts`, `services/exports.ts`, `storage/zip.ts`, `storage/assets.ts` scoped display helper, export API routes, service exports and `App.Locals.cfContext`; wired `waitUntil`; fixed `projectVisitor` to carry only used display descriptors and bumped the renderer to `folio-static-3`; added cancellation race guards, lazy expiry cleanup, pinned staged packaging failure cleanup, rate-limit/busy handling; ran migration, checks and screenshots; updated docs/ledger.
- **Subagent 1 completed** — authored `app/tests/contracts/portable.test.ts` (4 contract tests): relative two-page static output and media URLs, private/draft/sample marker exclusion, escaping/no root-absolute or remote local references, and deterministic `zipLength` path/duplicate/device/size/count limits. Passed; main added negative/NaN entry-size assertions.
- **Subagent 2 completed** — authored `app/tests/workers/exports.mjs` and ran it; it first exposed that `projectVisitor` left `document.assets` empty, which the main session fixed. It now covers missing/failed checks, ZIP download and contents, replay, private markers, isolation, cancellation, expiry, bad asset failure, stale review. Main added invalid payload, replay mismatch, busy limit and revoked-membership checks; passed.
- **Subagent 3 completed** — authored and ran `app/tests/browser/exports.mjs`: exported the two-page fixture, unpacked the ZIP, verified absence of private/draft markers and ran Chromium in offline `file://`, HTTP root and nested `/examples/asha/` modes at desktop and phone. Produced `app/evidence/t13-file-desktop.png`, `t13-root-desktop.png`, `t13-nested-desktop.png`, `t13-nested-phone.png`. Passed on rerun; it fell back to workspace B because workspace A was at its five-design fixture limit.
- **Points to re-evaluate before T14/T15** — confirm including used display descriptors in the projected visitor document (renderer `folio-static-3`) is the desired contract and privacy boundary; confirm lazy expiry should change failed/cancelled rows to `expired` after 24h or retain their terminal status; review `waitUntil` failure duration and archive memory/limits against real Workers staging; decide whether the cancellation-race guard that preserves a concurrently finished archive needs an explicit regression test in addition to the code change; `tests/workers/exports.mjs` temporarily makes workspace A inactive near the end (restored in `finally`), so run worker tests sequentially.
- **Not verified** — production Cloudflare Access, R2/D1 bindings, Images billing, hosted download behavior, T30 scheduled sweep and any migration on remote D1. These belong to T15/T30 and need authorized staging. T14 UI is unstarted.

## Handoff log

Append one entry per transition. Keep this history even after updating the queue. Copy the format below, including negative results and the exact next action.

```text
YYYY-MM-DD HH:MM UTC · session label · ticket · old status → new status
Scope and paths claimed or changed
Outcome and interface changes
Evidence with exact commands, environment, outcome and artifact paths
Remaining work, blockers and who or what can resolve them
Next action and any newly available tickets
```

### 2026-12-26 · Planning handoff

Implementation plan and ledger initialized from D01–D16. No application files changed. The first implementing session should claim T01, confirm the local toolchain and preserve the prototype before creating the isolated app. T02 becomes eligible after T01 is verified.

- 2026-12-27 · forge · T01 Active — Scaffold app/, fixtures, checks and root notes. Next run local Worker smoke.

- 2026-12-27 · forge · T01 Done — app/ clean npm ci, typecheck, 2 contract tests, build and smoke passed using commands above. npm audit flags 7 transitive SVGO findings, review before staging. Next T02.

- 2026-12-27 · forge · T02 Active — app/src/server, middleware, session API, D1 migrations, fixtures, tests and docs. Next validate identity in Workers.

- 2026-12-27 · forge · T02 Done — app/ npm run migrate, seed, test:session, typecheck, test and build passed. Local D1 revocation trigger tested. Real Access awaits staging. Next T03.

- 2026-12-27 · forge · T03 Active — app/src/document, server project services/storage, API, migrations, tests and notes. Next verify durable reopen.

- 2026-12-27 · forge · T03 Done — app/ npm run migrate, typecheck, build, test (5) and node tests/workers/projects.mjs passed before and after dev restart. Failed storage simulated in unit test. Next T04 and T05.

- 2026-12-27 · canvas · T04 Active — app/src/pages/index.astro, studio and tests/browser. Next verify workspace isolation in Chromium.

- 2026-12-27 · vault · T05 Active — app/src/server, projects API, migrations and tests. Next verify race and replay in local Workers.

- 2026-12-27 · forge · T33 Active — src/middleware.ts, tests/workers/access.mjs and documentation. Check local guard.

- 2026-12-27 · forge · T33 Done — node tests/workers/access.mjs, npm test and typecheck passed. Unauthenticated API still denied. Next T34.

- 2026-12-27 · forge · T34 Active — app/src/pages/local.astro and tests/browser/local.mjs. Refs Editor, PPT, Work. Next Chromium checks.

- 2026-12-27 · forge · T34 Done — app/ node tests/browser/local.mjs passed with keyboard A then B, test-results/local-{A,B}.png. Editor/PPT palette, standalone panel instead of Work modal. Typecheck only flagged concurrent T04 api.ts. Next integrate T04.

- 2026-12-27 · vault · T05 Done — app/ npm run migrate, typecheck, build, npm test (6) and node tests/workers/revisions.mjs passed. Local D1 abort and race verified. R2 interruption simulated. Next T08.

- 2026-12-27 · vault · T08 Active — app/src/server, API assets, migrations, tests and docs. Next verify resumable private images in local Workers.

- 2026-12-27 · forge · T35 Active — app/src/server/services/session, storage/accounts, session tests and docs. Next check signed fixtures and repeat reads.

- 2026-12-27 · canvas · T04 Done — app/ npm test, npm run typecheck, npm run build and node tests/browser/workspace.mjs passed. Chromium A/B, Tab focus, failure/retry. evidence/t04-{desktop,phone}.png. Editor, PPT and Work referenced. One blank page and native dialog. Next T06.

- 2026-12-27 · canvas · T06 Active — app/src/studio, renderer, document/commands, tests/browser. Next verify keyboard editing and local recovery.

- 2026-12-27 · forge · T35 Done — app/ npm test (7), typecheck and node tests/workers/session.mjs passed. Real issuer awaits T15. Next T36.

- 2026-12-27 · forge · T36 Active — app/src/studio/Studio Workspace, Thumbnail, CSS and tests/browser. Editor, PPT and Work reviewed. Next browser checks.

- 2026-12-27 · forge · T36 Done — app/ node tests/browser/thumbnails.mjs and typecheck passed. evidence/t36-desktop.png and t36-phone.png. Simplified Editor/PPT sheets, no dialog. Next T07 after T06.

- 2026-12-27 · forge · T37 Active — app/src/middleware.ts and policy tests. Next inspect actual bootstrap requirements.

- 2026-12-27 · canvas · T06 Done — app/ npm test, npm run typecheck, npm run build and node tests/browser/recovery.mjs passed. Chromium A/B native undo, Escape, Layers and quota. evidence/t06-{desktop,phone}.png. Editor/PPT/Work consulted. Flow text with compact panel toggles. Next T07.

- 2026-12-27 · canvas · T07 Active — app/src/studio and tests/browser. Next verify lost response, offline retry, expired identity and second browser.

- 2026-12-27 · forge · T37 Done — app/ npm run typecheck, build, node tests/browser/{policy,local}.mjs passed. wrangler dev --local --config dist/server/wrangler.json --port 8800 rejected synthetic session (403), /local (404). Next T38.

- 2026-12-27 · forge · T38 Active — app/src/studio inspector, document notes, tests/browser. Editor PPT Work reviewed. Next verify privacy and recovery.

- 2026-12-27 · vault · T08 Done — app/ npm run migrate, typecheck, build, npm test and node tests/workers/{assets,assets-quota,projects,revisions}.mjs individually passed. Local IMAGES, D1, R2. Check remote service at T15. Next T25.

- 2026-12-27 · vault · T25 Active — app/src/server, checkpoints and restore API, migration 0005, retention, tests. Next verify rollback-safe restore.

- 2026-12-27 · canvas · T07 Done — app/ npm test, npm run typecheck, npm run build and node tests/browser/{workspace,recovery,sync}.mjs individually passed. Chromium Ctrl+S, offline, lost receipt, delayed ACK, peer and sign-in. Editor/PPT/Work referenced, separate statuses and inline alert in evidence/t07-{desktop,phone}.png. Next T09 and T10.

- 2026-12-27 · forge · T38 Done — app/ node tests/browser/notes.mjs and npm run typecheck passed. evidence/t38-{desktop,phone}.png. Editor/PPT tabs with narrow overlay, Work context maintained. Next T10 after T07.

- 2026-12-27 · forge · T10 Active — app/src/document/pages, renderer/site, studio/Pages, targeted Editor and useEditor, tests. Editor PPT Work reviewed. Next test stable two-way links.

- 2026-12-27 · iris · T09 Active — app/src/studio media and outbox, Editor targeted hooks, document and renderer, browser tests and docs. Next verify recovery and retries.

- 2026-12-27 17:56 UTC · forge · T10 Active → Done — app/ node tests/browser/pages.mjs passed after reopen, focus and stable return links. Editor, PPT, Work consulted. See app/evidence/t10-{desktop,phone}.png. Next T12.

- 2026-12-27 17:56 UTC · forge · T12 Ready → Active — Review projection, candidate API and D1 persistence. Next verify filtering, checks and stale head handling.

- 2026-12-27 17:58 UTC · iris · T09 Active → Done — app/ npm test, npm run typecheck, npm run build, node tests/browser/photos.mjs passed. Editor and PPT selection, Demo1 pp 1–2 photo proportions, modal and keyboard Enter, evidence/t09-{desktop,phone}.png. Next T11.

- 2026-12-27 17:58 UTC · iris · T11 Ready → Active — DraftView, Site, viewport controls, offline media and tests. Editor PPT Work. Next verify 390 and 1440, custom widths, escape and unsynced content.

- 2026-12-27 17:58 UTC · forge · T12 Active → Done — app/ migrate, typecheck, test, build and node tests/workers/reviews.mjs passed. Warning permits download eligibility, stale and foreign reviews denied, private markers absent. Next T13 after T11.

- 2026-12-27 17:59 UTC · vault · T25 Active → Done — app/ npm run migrate, typecheck, build, npm test (10), node tests/workers/restore.mjs and revisions.mjs plus tsx tests/workers/retention.ts passed. Internal cleanup, no hosted schedule. Next T26.

- 2026-12-27 17:59 UTC · vault · T26 Ready → Active — app/src/studio conflict UI, emergency backup, editor hooks and browser tests. Editor PPT Work inspected. Next verify competing saves.

- 2026-12-27 18:01 UTC · iris · T11 Active → Done — app/ npm test, npm run typecheck, npm run build and node tests/browser/{pages,preview}.mjs individually passed. Editor, PPT and Work consulted. Device controls outside sheet. Escape, Back, offline and focus verified. evidence/t11-{desktop,phone}.png. Next T13.

- 2026-12-27 18:01 UTC · forge · T13 Ready → Active — app renderer static, ZIP streaming, export jobs, routes and portable site tests. T11 and T12 verified.

- 2026-12-27 18:04 UTC · vault · T26 Active → Done — app/ npm run typecheck, build, npm test (10), node tests/browser/{conflict,sync,workspace}.mjs individually passed. At capacity reran shared checks by verified fixture reopen. Editor PPT Work informed keyboard dialog, two comparison cards in evidence/t26-{desktop,phone}.png. Next T29 after T24 and T28.

- 2026-12-27 18:30 UTC · flash · T13 Active (takeover) — Previous owner forge was interrupted by a usage limit at the export staging step; no live worker remains. Verified its partial files are present and typecheck/test passed at 18:30 UTC (contract 10 pass; migrations through 0007 applied). Claiming T13 to finish: app/src/server/services/exports.ts, extended storage/exports.ts, migration 0008 for the archive filename, export routes, env typing, worker/contract/browser checks and affected docs. No other claims active.

- 2026-12-27 18:30 UTC · flash · T13 Active — Inspected ledger, all spec chapters, historical files, implementation plan, partial work and existing review/storage contracts. Next implement export service and routes, then verify a real extracted archive.

- 2026-12-27 18:43 UTC · flash · T13 Active → Done — Completed app/migrations/0008_export_metadata.sql; export storage/service/routes, display-media export helper, ZIP verification, static-site link/anchor validation, waitUntil packaging, cancellation/expiry/pin cleanup; projected image descriptors in src/document/visitor.ts and renderer version folio-static-3. Updated tests, app/README, design-decisions, ChangeLog, Decisions, Flow and specs 09–12. Evidence: npm run typecheck (0 errors), npm test (14 pass), npm run migrate (0008 applied locally), npm run build, npm run smoke, node tests/workers/exports.mjs, node tests/workers/reviews.mjs, node tests/browser/exports.mjs (offline file://, HTTP root and /examples/asha/ desktop+phone), screenshots app/evidence/t13-{file-desktop,root-desktop,nested-desktop,nested-phone}.png. Root prototype SHA-256 unchanged. Local dev server stopped after verification. No deployment, handle, publication or real user session. Next T14 is Ready; T15 remains blocked on authorized staging, T30 still waits on T28.

- 2026-12-28 01:25 UTC · sol · T14 Ready → Active — Review client, reuse shared preview, job status and download, Chromium flow plus docs. T11/T13 verified and Editor, PPT, Work references inspected.

- 2026-12-28 01:30 UTC · sol · T14 Active → Done — Typecheck, 14 contracts, build, smoke, node tests/browser/review.mjs and exports.mjs passed. Two accounts, new draft with heading/image/second page, offline files and nested HTTP. Editor PPT Work inspected. app/evidence/t14-{desktop,phone}.png.

- 2026-12-28 01:30 UTC · structure · T16 Ready → Active — Implement stable-ID structure commands, page/section menus, native impact previews and shared link picker in app/document, renderer and studio. Editor, PPT and Work references reviewed. Verify real local Chromium, export routes and regressions.

- 2026-12-28 01:30 UTC · type · T17 Ready → Active — Own typography document commands, shared text renderer, targeted editor components and typography tests/docs. Editor, PPT, Work and inert demo3 inspected. Next build semantic blocks and selected-text marks.

- 2026-12-28 01:30 UTC · layout · T18 Ready → Active — Document placement commands, shared flow CSS, targeted canvas/Layers/inspector wrappers, Chromium and contract tests. Editor, PPT, Work and Demo1 pp. 1–2 consulted.

- 2026-12-28 01:30 UTC · sol · T15 Ready → Active — Prepare private staging runbook, local production guard smoke and explicit deployment blockers.

- 2026-12-28 01:31 UTC · sol · T15 Active → Blocked — Private runbook app/STAGING.md written. Wrangler built Worker local port 8800 returned 403 for fixture session and 404 for picker. Needs an authorized Cloudflare account, private Access origin, isolated D1/R2/Images and approved synthetic identities. No remote calls or deployment.

- 2026-12-28 01:32 UTC · sol · T39 Ready → Active — Review, typed client errors, cancellation race Chromium check. Editor PPT Work and T14 reference inspected.

- 2026-12-28 01:34 UTC · sol · T39 Active → Done — Typed API error code distinguishes completed cancellation race. app/ npm run typecheck (0 errors) and node tests/browser/review.mjs passed. Browser held real ready response, cancelled, refreshed, and downloaded same archive.

- 2026-12-28 06:27 UTC · structure · T16 Active → Paused — Previous worker inactive after context handoff. Modules and browser test present, verify before closing.

- 2026-12-28 06:27 UTC · type · T17 Active → Paused — Previous worker inactive after context handoff. Modules and browser test present, verify before closing.

- 2026-12-28 06:27 UTC · layout · T18 Active → Paused — Previous worker inactive after context handoff. Modules and browser test present, verify before closing.

- 2026-12-28 06:27 UTC · resume · T17 Paused → Active — Verify document/typography, studio/TextSettings and TypedText, renderer and browser/typography in local Worker and Chromium.

- 2026-12-28 06:27 UTC · flow · T18 Paused → Active — Resume flow.ts, LayoutEditor, flow.mjs. Editor PPT Demo1 pages 1–2 inspected. Verify saved order, drag and keyboard placement.

- 2026-12-28 06:27 UTC · pages · T16 Paused → Active — Resuming inactive structure session. Review document/structure, studio/PageActions, Links, Pages, route and visitor behavior. Complete unfinished Chromium check, verify undo focus and document changes.

- 2026-12-28 06:27 UTC · resume · T17 Active → Done — app/src/document/typography, renderer/Text, studio/TypedText and TextSettings. Fixed browser selectors, range and ZIP path. npm test 22 passed, typecheck clean, node tests/browser/typography.mjs passed with local Worker and offline ZIP. evidence/t17-{desktop,phone}.png. Next T23 after T16.

- 2026-12-28 06:29 UTC · flow · T18 Active → Done — app/ npm test 22, npm run typecheck clean, node tests/browser/flow.mjs passed on local Worker in Chromium. Four placements via keyboard and pointer at 50%, undo and phone. evidence/t18-{guide,desktop,phone}.png. T19 and T20 now ready.

- 2026-12-28 06:29 UTC · flow · T19 Ready → Active — Gallery controls, schema, photo renderer and browser ZIP test. Editor, PPT and Demo1 pp. 1–2 reviewed. Preserve photo insertion for concurrent Freeform work.

- 2026-12-28 06:29 UTC · pages · T16 Active → Done — app/ npm test 22, npm run typecheck, node tests/browser/structure.mjs, pages.mjs and preview.mjs passed individually in local Worker and Chromium. Editor PPT Work informed section list and impact dialog. evidence/t16-{desktop,phone}.png. Next T23.

- 2026-12-28 06:29 UTC · pages · T23 Ready → Active — Writing starter and dates in app/src/document, studio/Studio, Pages and renderer. T16/T17, Editor, PPT, demo3 inspected. Verify independent starters, script-free nested ZIP and sample exclusion.

- 2026-12-28 06:29 UTC · resume · T20 Ready → Active — Freeform commands, shape geometry, renderer, studio controls, browser and contract tests. Editor, PPT, Roles and Demo1 p4 inspected.

- 2026-12-28 06:43 UTC · flow · T19 Active → Done — app/ npm test 22, typecheck and node tests/browser/gallery.mjs passed. Verified exact 584/583 inner width, delayed media, frame undo and offline ZIP parity at 390. evidence/t19-{desktop,phone}.png. T22 ready.

- 2026-12-28 06:43 UTC · flow · T22 Ready → Active — Add project commands, record projection, inspector, shared renderer and browser tests. T16 T19 verified. Editor, PPT and Work inspected.

- 2026-12-28 06:44 UTC · resume · T20 Active → Done — Implemented document/freeform, renderer/Freeform, studio/Layers, integration and tests. 24 contracts, typecheck, node tests/browser/layers.mjs passed. Four labels, circles, synthetic portrait, locks, order, cancellation and undo in app/evidence/t20-{desktop,preview}.png.

- 2026-12-28 06:44 UTC · resume · T21 Ready → Active — Phone controls and shared fit calculation in renderer, editor and static output. Editor PPT Roles Demo1 p4 inspected. Test all seven widths and export.

- 2026-12-28 06:47 UTC · resume · T21 Active → Done — app/src/studio/Phone, renderer/fit, Freeform and static script. npm test 25, typecheck and browser/phone.mjs + layers.mjs passed, gallery delayed media via T19. Seven widths, offline ZIP, 200 percent CSS zoom, custom positions and reset. app/evidence/t21-stack.png. Next T24 when T22 T23 done.

- 2026-12-28 06:47 UTC · pages · T23 Active → Done — Writing starter, nested entries, explicit sample inclusion and keyboard skip. app/ npm test 27, npm run typecheck, node tests/browser/writing.mjs, workspace.mjs and thumbnails.mjs passed individually. Chromium and local Worker, offline no-script ZIP with media, both entry links and return, 390 and 930 toolbar bounds. evidence/t23-{desktop,phone}.png. Next T27 after T22.

- 2026-12-28 06:48 UTC · flow · T22 Active → Done — app/src/document/work, WorkSettings, WorkCard and filtered visitor projection. npm test 27, npm run typecheck and node tests/browser/work.mjs passed locally. Verified independent and linked placements, image crop, unlink, undo, delete impact, reopen and ZIP. evidence/t22-{linked,compare}.png. T24, T27, T28 ready.

- 2026-12-28 06:48 UTC · backup · T28 Ready → Active — Implement private backup and staged import services, scoped storage, API and migration, local isolated Worker tests. T08/T22/T23 confirmed.

- 2026-12-28 06:48 UTC · pages · T27 Ready → Active — T22 T25 verified. History dialog, outbox restore adoption and editor undo in studio, isolated Chromium restore check. Editor, PPT and Work inspected.

- 2026-12-28 06:49 UTC · resume · T24 Ready → Active — Review seven-width measurement, merged diagnostics, editor focus repair and tests. Editor, PPT, Demo1 p4 and Roles inspected.

- 2026-12-28 · repair-sol · T24 Active takeover — Previous resume worker inactive per coordinating root. Read ledger, AGENTS, context, all numbered specs, histories and plan; verified partial studio/measure.tsx, Review.tsx, targeted Editor Fix hook and browser/repair.mjs. Own these paths, fixture R and focused docs; coordinate Editor with T27. Next repair stable rendered-node mapping, diagnose navigation and run Chromium/local Worker checks. T29/T31 remain gated.

- 2026-12-28 · backup-resume · T28 Active takeover — Prior backup worker confirmed inactive by assignment and no local backup process. Read ledger, all specs, histories and plan; verified partial backups.ts, imports.ts, 0009 and API routes. Own backend, isolated tests, app/BACKUP-API.md and ticket documentation. Preserve concurrent T24/T27 claims. Next verify and finish staged round trip, then T30.

- 2026-12-28 · history-resume · T27 Active → Active (takeover) — Root confirms pages inactive. Full required reading and Editor/PPT/Work inspected. Own VersionHistory.tsx, history.css, narrow outbox/useEditor restore hooks, browser/history.mjs and T27 docs. Preserve T24 Fix hooks and other claims. Next local Worker/Chromium restore check then T19–T24 audit.

- 2026-12-29 · backup-resume · T28 checkpoint — Added 0010_import_cleanup.sql and retryable terminal manifest/file-map cleanup preserving import tombstones; bumped review renderer text-1 to text-2 as requested. Earlier backup stream access rechecks and API documentation remain. T28 NOT Done: isolated Worker round-trip, cleanup failure injection and complete spec/history updates still required. T30 unstarted and Waiting. No shared runtime restart or deployment. Next run isolated Worker migrations through 0010 and finish T28 verification before T30.

- 2026-12-29 · history-resume · T27 Active → Done — Completed VersionHistory/history.css, existing narrow outbox/useEditor adoption and History hookup; preserved T24 hooks. Named checkpoints, storage/retention, page/design preview, exact ambiguous retry and one Undo. Fixed header whitespace inheritance in narrow dialog. Integration fix in renderer/Text.tsx applies theme alignment. Evidence: npm run typecheck (0 errors), npm test (27 pass), npm run build and npm run smoke passed on preceding uninterrupted run; node tests/browser/history.mjs passed again after restart, node tests/browser/integration.mjs passed again against local Worker and Chromium using exclusive C. Artifacts app/evidence/t27-desktop.png, t27-narrow.png, integration-stack.png; offline ZIP checked at 320/390/767/768/1023/1024/1440 and 200% CSS zoom. Initial narrow overflow and one concurrent-HMR Review timeout were corrected/rechecked. Root prototype SHA-256 unchanged. Specs, decisions, change log and flow updated. No backend, hosting or founder implementation. Next root integrates T24/T28/T31; T32 still waits on staging and T31. Other engines, real browser zoom and staging remain untested. Preview tab cleanup was rejected after interruption because the tab belonged to the previous agent session.

- 2026-12-29 · repair-sol · T24 Active → Done — Completed app/src/studio/measure.tsx, Review.tsx and targeted Editor Fix/Return to Review hooks; app/tests/browser/repair.mjs; specs 00/03/06/09/12/13/14, design-decisions, ChangeLog, Decisions and Flow. Consulted Editor.png, PPT.png, Roles.png and rendered Demo1 p4. Split Review keeps neutral studio controls separate from visitor content. Hidden children/sections retain issue attribution; confirmed clipping and solid CSS coverage of headings/actions block; image alpha uncertainty, decorative outlines and external destinations warn. Repair selects/focuses the exact node and Phone/Desktop scope, then fresh Review saves and rechecks. Evidence: app/ npm run typecheck (0 errors), npm test (27 pass), npm run build, node tests/browser/repair.mjs pass against local Worker and Chromium; extracted ZIP offline at seven widths checks phone 14px type, relative link and no horizontal overflow. Screenshots app/evidence/t24-issues.png, t24-repaired.png, t24-phone.png. Test-only CSS simulates clipping/opaque obstruction; ordinary flow headings grow naturally. Earlier interrupted R run left a disposable repair-* admission active; scoped R fixture admission reset and clean rerun passed. All specifications reread after edits, 19 Markdown file local path check passed; root index.html baseline SHA unchanged. No staging, other browser engine, deployment or user evaluation claimed. T29 remains Waiting on T28 Active; T31 waits on T29/T30 and is assigned next after their gates. Next backend owner finishes T28 evidence, then repair-sol claims T29.

- 2026-12-29 · integration · T28 independent local HTTP checks — Local migration 0010 exposed a stage insert mismatch. After the backend owner's explicit column fix, a blank backup reopened unchanged and two confirmations with distinct mutation IDs returned one receipt. A second check with disposable C and R verified inline photo bytes, omitted private notes, segmented original download, cross-workspace access denial, explicit private import consent, refusal to confirm missing media, new asset identity and identical restored notes and photo bytes. Both test admissions released. A/B unchanged. Backend owner retains T28 through isolated tests and documentation. Next T29 and T30 after T28 closes.

- 2026-12-29 · backup-resume · T28 Active → Done; T30 Waiting → Active — Isolated `PATH="$PWD/node_modules/.bin:$PATH" tsx tests/workers/backups.ts` passed nonpersistent local D1/R2/Images migrations, private consent, binary file retry, confirmation replay, backup, cancellation, expiry and R2 deletion-failure retry. Root reports independent 4321 HTTP blank and 3 MiB PNG inline/segmented cross-account round trips passed. Typecheck previously clean; final integrated recheck follows T30. Docs/specs updated. Own T30 server operations, migration 0011, usage accounting, closure and isolated tests. No hosting or real data. Next T30 tests; T29 available once T24 recorded Done.

- 2026-12-29 · repair-sol · T29 Waiting → Active — Verified T24/T26/T28 Done and exact app/BACKUP-API.md. Own studio Backup.tsx, ImportBackup.tsx, backup.ts helpers, emergency compatibility, targeted Editor/Studio hooks, recovery CSS, browser/backup.mjs and affected docs. Read current T28 additions and histories; Editor/PPT/Work inspected. Root owns C/R for the next minute; no fixture mutations until released. Next implement offline backup and staged consent/preview/confirmation; T31 remains gated on T29/T30.

- 2026-12-29 · integration · Joint verification after local 0011 — npm test (27), typecheck (102 files clean), build and smoke passed. Sequential local Chromium integration.mjs, history.mjs and repair.mjs passed on the same running Worker. An isolated, temporary extension of tests/workers/backups.ts verified linked and independent project record IDs and phone order on re-export. Altered and oversized parts left a missing file and zero partial projects. No persistent test fixture changes. R/C released to T29. Next verify T30 clean-up and T29/T31 UI together after delivery.

- 2026-12-29 · integration · T28 documentation follow-up — Replaced duplicate T28 boilerplate in chapters 00, 08–14 with separate workflow, validation, persistence, acceptance, milestone and decision notes. T29 and T30 retain their implementation claims.

- 2026-12-29 · backup-resume · T30 Active → Done — Added scoped workspace usage, revision/asset pin groups, bounded cleanup with continuation cursors, conservative preparing-export reservations, import accounting/backfill and fresh closure challenge. Hosted confirmation requires signed auth_time after challenge, not iat; missing proof fails closed. Synthetic HTTP closure protects A/B. Internal removal waits 30 days, retries bounded R2 deletion, removes dependent rows and anonymizes identity metadata. Paths: app/src/server/services/{workspace,session,backups}.ts, storage/{assets,exports,imports}.ts, workspace API routes, migrations 0011–0012, tests/workers/{backups,retention}.ts, API/README and specs/histories. Evidence: `PATH="$PWD/node_modules/.bin:$PATH" tsx tests/workers/backups.ts` passed nonpersistent local D1/R2/Images linked/independent records, phone fields, exact media, tampering, R2 cleanup retry, last-capacity race, backup at capacity, export 300 MiB reservation/release, stale digest, A/B closure guard, stale proof, immediate denial, controlled delayed removal, deletion failure retry, anonymization and foreign retained object. `tsx tests/workers/retention.ts` passed pin/reuse/grace checks with all migrations; npm run typecheck clean, npm test 27 passed, npm run build passed. Spec local file links pass; root index checksum unchanged. Root separately reports real 4321 usage reads and T28 cross-account HTTP round trips passed. No staging, deployment, production schedule or real data removal. Next frontend T31 after T29; T15/T32 remain staging-blocked.

- 2026-12-29 · integration · T30 follow-up — Applied 0012_import_accounting_backfill.sql to local D1 only. Live local A and B usage totals verified against project counts, limits and pin list shapes. npm run smoke passed. Prototype checksum unchanged. T31 can start once T29 closes. No hosted changes.

- 2026-12-29 · integration · T30 documentation — Consolidated repeated notes into focused requirements in chapters 00 and 08–14. Recorded the archive reservation and fresh verification tradeoffs in design-decisions.md. T29 claim preserved.

- 2026-12-29 · repair-sol · T29 Active → Done; T31 Waiting → Active — Backup.tsx, ImportBackup.tsx, backup.ts, recovery.css and targeted Editor/Studio controls completed. T29 browser/backup.mjs passes local Worker/Chromium: offline reservation failure retains original, private omission/consent, inline/segmented R→C recovery, cloud endpoint, missing offline remote original, one receipt after dropped confirmation, cancellation and offline leave, narrow dialog. Typecheck and 27 contracts pass. Artifacts app/evidence/t29-{offline,restored,narrow}.png. Specs/history/decisions updated, combined final spec reread follows remaining T31 edits before handoff. A/B untouched; synthetic admissions released. T30 Done and 0012 locally applied per root. Claim T31: WorkspaceStatus.tsx, scoped outbox cache deletion/failure metadata, targeted Editor/Studio hooks, browser/quota.mjs and docs. Next implement usage, cleanup, diagnostics and fresh closure; actual hosted reauthentication remains a staging gate.

- 2026-12-29 · finish-local · T31 takeover after interrupted repair-sol. Verified T29/T30 and partial WorkspaceStatus, Studio, Editor and outbox. Finish scoped closure, quota browser checks, recovery styling and docs. Editor, PPT and Work reviewed.

2026-12-29 · finish-local · T31 Done. Local Chromium/Worker quota.mjs passed with simulated save limit, real cleanup and disposable closure. Evidence app/evidence/t31-storage.png. Hosted verification waits on T15. T40 Active for new owner request. Edit studio appearance, shell, tests and docs. Editor/PPT/Work inspected.

2026-12-29 · finish-local · T40 Active → Done. Appearance in pages/_Appearance.astro, studio/Appearance.tsx, shell, editor and studio.css. Local Worker Chromium tests/browser/{appearance,quota,backup}.mjs passed sequentially. Screenshots app/evidence/t40-{editor,narrow}.png. Typecheck clean, 27 contracts, build and smoke passed after correcting the shell import boundary. D17/D18, B15, chapter 15 and proposed W01–W05 recorded. 38/40 manual beta tickets Done. T15 requires authorized staging, T32 follows. No deployment or generated-site capability claimed.

2026-12-29 · catalog-root · T41 claimed. Own schema starter provenance, registry, document exports, integration checks and catalog specification. T42, T43 and W01 can develop concurrently against the catalog contract.

2026-12-29 · catalog-ui · T43 claimed. T23/T40 Done and implementation verified. Read AGENTS/context/specifications/histories/plan; inspected Editor.png, PPT.png and Work.png. Own app/src/studio/Studio.tsx, catalog UI/CSS, Writing.tsx if required, and tests/browser/catalog.mjs. Use exclusive disposable C; no A/B mutation or runtime restart. Root owns shared specification/history updates. Next implement registry-driven search, category filters and shared-renderer desktop/phone previews.

2026-12-29 · brief-sol · W01 Ready → Active. T16/T22/T40 outputs verified. Own targeted Editor.tsx, new WebsiteBrief UI/helper/CSS and tests/browser/brief.mjs. Editor/PPT/Work inspected. Root owns shared specifications/history. Use disposable R only; no shared dev restart. Next implement isolated session-only planning and verify cancel, scope and visitor exclusion.

2026-12-29 · portfolio-collection · T42 Ready → Active. T23 implementation verified; Editor/PPT/Work inspected. Research public portfolios, create original synthetic editable factories and focused contracts. Root owns shared specifications/history. No server restart or A/B changes.

2026-12-29 · catalog-root · T41 Done. Added app/src/document/catalog.ts and index exports, expanded schema, reserved the portfolios.ts collection slot for T42 and added tests/contracts/catalog.test.ts and tests/workers/catalog.ts. 30 contracts, typecheck 114 files, build, smoke and isolated D1/R2 creation replay passed with Writing. Re-run integrated checks after T42, T43 and W01. No hosted action.

2026-12-29 · catalog-root · Integrated T41–T43 verification. All ten registered starters passed tests/workers/catalog.ts with isolated local D1 and R2. Replay returned one project, reopened documents matched, sample nodes and starter provenance stayed outside the visitor projection. All 32 contracts passed. Independently rendered each starter after adopting synthetic samples, opened 30 static HTML pages offline in Chromium and checked horizontal document overflow at 320, 390, 767, 768, 1023, 1024 and 1440 px. 210 checks passed. This tests static renderer output, separate from ZIP assembly and subjective visual quality. T43 reported creation and reopen for ten starters. Final handoffs pending.

2026-12-29 · catalog-ui · T43 Active → Done. Implemented app/src/studio/TemplateCatalog.tsx and catalog.css, integrated through Studio.tsx, and added tests/browser/catalog.mjs. Kept direct Blank/Writing and their existing labels/creation flow; Writing.tsx unchanged. Gallery has case-insensitive search over name/category/description, combinable category filters, result status and clear-empty action. Actual shared Site rendering supplies inert 1200 px miniatures; a separate labeled button avoids nested interactive controls. Preview uses PreviewSurface at 1440/390 px, reachable page buttons, visitor navigation, name and explicit new-design creation. Cancel/Escape preserve search/category and restore triggering focus without writes. At capacity exploration remains available and creation explains the limit. Existing request retry retains the document and mutation.

T43 evidence: `REQUIRE_PORTFOLIOS=1 node tests/browser/catalog.mjs` passed against the running local Worker/Chromium with all ten integrated starters (Writing plus nine portfolios). Checked every page selector, phone menu, both sizes, cancelling all starters without a project, return focus, narrow gallery/dialog bounds, creating each starter, adding editable text, cloud saving, reloading/reopening and unchanged earlier design revisions. Used successive disposable C workspaces in batches of four, released all admissions; A/B untouched. Existing `node tests/browser/writing.mjs` passed including samples, two articles, media and script-free offline ZIP. `npm test` 32 passed; `npm run typecheck` 117 files, zero diagnostics; `npm run build` and `npm run smoke` passed. Initial test used the empty-canvas Add text label on a populated template; corrected to toolbar Text and reran successfully. No application defect observed. No runtime restart. Screenshots: app/evidence/t43-catalog-desktop.png, t43-catalog-phone.png, t43-preview-phone.png, and t43-{portfolio-id}-{desktop,phone}.png for each of nine portfolios. Editor.png, PPT.png and Work.png informed neutral chrome, violet focus and modal return; gallery adds a responsive three/two/one-column layout.

T43 provisional UI choices: keep compact direct starts above saved designs, then the gallery; alternative was a separate Templates tab, which adds navigation for this collection size. Use live-rendered, cropped Home miniatures instead of stored screenshots so future starter changes stay faithful. Category pills and a persistent search were preferred over a select menu at desktop widths; pills wrap on narrow screens. Use one preview modal with page shortcuts and an inline naming footer rather than a second creation dialog. These are reversible interface defaults, not new owner decisions. Shared specifications/histories remain root-owned and have catalog requirements in CMP-06/UI-09/B16/D19. All numbered specifications reread after implementation; local spec file links pass and root index.html SHA-256 remains b57e59ca446ed4b69f57823698e9703ca32e0428647c3791e63a18dfa736e7ca. Other engines, real device/zoom, subjective usability evaluation and staging remain untested. The shared preview tab could not render screenshot frames initially and localhost /local returned 404; closed it, and actual verification/evidence used the repository Chromium harness on 127.0.0.1. Next root completes integrated documentation/handoff and reviews T42/W01. No deployment, publication, real-data migration or participant session.

2026-12-29 · brief-sol · W01 Active → Done. Added app/src/studio/WebsiteBrief.tsx, websiteBrief.ts, websiteBrief.css and tests/browser/brief.mjs; targeted Editor.tsx imports/state/action/dialog and account/workspace/project Canvas key. Plan website opens a private whole-site/current-page/selected-object brief. Audience, primary action, natural-language request and protected choices sit beside editable page/section/repeated-content assumptions. Existing locks are always identified as protected. Preview is explicitly Planning-only · synthetic, with every destination Planned only and missing interaction/contact/service implementation disclosed. No provider or generated-site claim. Keep plan retains it only in the current scoped editor memory; Cancel/Escape discards unkept edits and restores focus, Clear removes retained state, leaving/reload clears it. No document writes, undo entries or backup fields.
Design: used neutral two-column studio dialog, violet primary action and stacked narrow layout following Editor.png/PPT.png panel separation and Work.png modal return. Considered document-private persistence but rejected for this frontend slice because default private backups would then risk carrying brief text; a separately authorized persistence contract belongs to W02. Used Plan website instead of Build website until a real candidate exists. Plain editable paths preserve creator correction without pretending links work.
Evidence: app/ npm run typecheck passed (117 files, 0 errors/warnings); npm test passed (30 contracts at that run; later catalog contracts are root-owned); node tests/browser/brief.mjs passed against running local Worker 4321 and Chromium with disposable R exclusively. Verified route correction, brief revision/cancellation, protected lock, invalid route guard, whole/page/selected-object scope, keep/reopen, clear/reload, 390px dialog overflow, no browser API writes during planning, unchanged saved heads, downloaded device backup marker exclusion and isolation from a second design. Screenshots app/evidence/w01-desktop.png, w01-plan.png, w01-narrow.png. Earlier test locator/reload assumptions corrected before clean final pass. R admission released in finally; A/B/C untouched. No shared dev restart. Prototype SHA-256 remains b57e59ca446ed4b69f57823698e9703ca32e0428647c3791e63a18dfa736e7ca. All numbered specs reread including concurrent D19/catalog additions.
Handoff: root owns shared specification/history updates and final integrated build, including documenting the session-memory retention boundary in chapter 15/UI/data/security and acceptance. W02 still requires its backend/provider/privacy/spending decisions and actual generation evidence; no B15 readiness, hosted isolation, Firefox/WebKit, real-phone, publication or generation claimed. Next root integrates W01 documentation and assembled checks.

2026-12-29 · portfolio-collection · T42 Active → Done. Added nine structurally distinct editable multi-page factories in app/src/document/portfolios.ts, tests/contracts/portfolios.test.ts, tests/browser/portfolios.ts and app/TEMPLATE-RESEARCH.md. Researched eight real public personal portfolios across engineering, design, research, writing, photography and media with exact URLs and abstract lessons; no copied identity, code or assets. All authored leaves/work records remain samples until adoption; factories allocate fresh IDs and empty private/media collections. npm test passed 32 contracts; npm run typecheck passed 117 files with zero errors/warnings/hints. Offline JavaScript-disabled Chromium passed all 189 checks across 27 pages and seven widths, real link/browser Back per template, no horizontal overflow; 18 app/evidence/t42-{template-id}-{390,1440}.png captures. Inspected editorial/gallery desktop and engineering phone images and corrected dark accent contrast, then reran browser and contracts successfully. All numbered specifications reread after changes, including concurrent D19/CMP-06/UI-09/B16 additions; root owns shared spec/history integration. No server restart, A/B access, migration or deployment. Next root runs assembled T41 HTTP/catalog integration and T43 confirms current palette screenshots; other browser engines, real zoom and hosted staging remain untested.

2026-12-29 · catalog-root · T43 handoff reconciled. Updated chapters 01, 06, 09, 10, 13 and 15 for library search, creation and use as a website outline. B16 is part of manual gallery evaluation.

2026-12-29 · catalog-root · Final integrated handoff. T41, T42, T43 and W01 Done. Typecheck 117 files clean, 32 contracts, build, smoke, node tests/browser/brief.mjs and REQUIRE_PORTFOLIOS=1 node tests/browser/catalog.mjs passed sequentially on the combined code. R and C released. All ten template previews, edits and reopen checks passed after final palette changes. Research in app/TEMPLATE-RESEARCH.md. Chapters, history and implementation choices updated. Local links, JSON and original prototype hash verified. W02 candidate generation is the next proposed builder slice. W01 plans end with the editor session. T15/T32 require staging. No deployment or guided sessions.

2026-12-29 · candidate-root · W02 Active. Verified W01 planning shape and T12/T28, read project docs and inspected v2 schema, projection, renderer, access, revision and storage contracts. Own app/src/document, server, candidate routes, tests and docs. Use local generation and synthetic inputs.
