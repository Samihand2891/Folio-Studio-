# Folio Studio · Read this file first

**Phase** — M1 implementation before evaluation. **Ready** — none. **Active claims** — T24, T27, T28. **Last update** — 2026-12-28.

The [implementation plan](implementation-plan.md) defines acceptance. Work under app/ only for software. Preserve the [local prototype](index.html) and separate browser drafts. No deployment, real migration or participant session authorized. Use file paths and test evidence in this workspace.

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
| [T24 · Repair confirmed breakage in Review](implementation-plan.md#t24) | Frontend | T14 T21 T22 T23 | Active | repair-sol / 2026-12-28 | Takeover of inactive resume worker; verify partial measurement, Review, Editor Fix and browser/repair.mjs. R fixture exclusive. |
| [T25 · Checkpoint and restore a design or one page](implementation-plan.md#t25) | Backend | T05 T08 | Done | vault / 2026-12-27 | app/ npm run migrate, typecheck, build, npm test (10), node tests/workers/restore.mjs and revisions.mjs plus tsx tests/workers/retention.ts passed. Internal cleanup, no hosted schedule. Next T26. |
| [T26 · Resolve competing edits without losing either copy](implementation-plan.md#t26) | Frontend | T07 T25 | Done | vault / 2026-12-27 | app/ npm run typecheck, build, npm test (10), node tests/browser/{conflict,sync,workspace}.mjs individually passed. At capacity reran shared checks by verified fixture reopen. Editor PPT Work informed keyboard dialog, two comparison cards in evidence/t26-{desktop,phone}.png. Next T29 after T24 and T28. |
| [T27 · Return to a previous page safely](implementation-plan.md#t27) | Frontend | T22 T25 | Active | history-resume / 2026-12-28 | Authorized takeover of inactive pages; verify partial history and restore with exclusive fixture C. |
| [T28 · Round-trip a private v2 backup](implementation-plan.md#t28) | Backend | T08 T22 T23 | Active | backup-resume / 2026-12-28 | Implement private backup and staged import services, scoped storage, API and migration, local isolated Worker tests. T08/T22/T23 confirmed. |
| [T29 · Back up a broken or offline draft and reopen it](implementation-plan.md#t29) | Frontend | T24 T26 T28 | Waiting | — | — |
| [T30 · Keep a workspace usable at its storage limit](implementation-plan.md#t30) | Backend | T13 T25 T28 | Waiting | — | — |
| [T31 · Recover from quota and report a failed save](implementation-plan.md#t31) | Frontend | T29 T30 | Waiting | — | — |
| [T32 · Hand off a reproducible private beta build](implementation-plan.md#t32) | Ops | T15 T27 T31 | Waiting | — | Authorized staging access for the integrated build. |
| [T33 · Enter a synthetic workspace locally](implementation-plan.md#t33) | Backend | T02 | Done | forge / 2026-12-27 | node tests/workers/access.mjs, npm test and typecheck passed. Unauthenticated API still denied. Next T34. |
| [T34 · Choose a local fixture without editing cookies](implementation-plan.md#t34) | Frontend | T33 | Done | forge / 2026-12-27 | app/ node tests/browser/local.mjs passed with keyboard A then B, test-results/local-{A,B}.png. Editor/PPT palette, standalone panel instead of Work modal. Typecheck only flagged concurrent T04 api.ts. Next integrate T04. |
| [T35 · Reopen a verified invitation safely](implementation-plan.md#t35) | Backend | T02 | Done | forge / 2026-12-27 | app/ npm test (7), typecheck and node tests/workers/session.mjs passed. Real issuer awaits T15. Next T36. |
| [T36 · Recognize a saved design on return](implementation-plan.md#t36) | Frontend | T04 | Done | forge / 2026-12-27 | app/ node tests/browser/thumbnails.mjs and typecheck passed. evidence/t36-desktop.png and t36-phone.png. Simplified Editor/PPT sheets, no dialog. Next T07 after T06. |
| [T37 · Protect the authenticated editor response](implementation-plan.md#t37) | Backend | T04 | Done | forge / 2026-12-27 | app/ npm run typecheck, build, node tests/browser/{policy,local}.mjs passed. wrangler dev --local --config dist/server/wrangler.json --port 8800 rejected synthetic session (403), /local (404). Next T38. |
| [T38 · Keep a private note with a selected item](implementation-plan.md#t38) | Frontend | T06 | Done | forge / 2026-12-27 | app/ node tests/browser/notes.mjs and npm run typecheck passed. evidence/t38-{desktop,phone}.png. Editor/PPT tabs with narrow overlay, Work context maintained. Next T10 after T07. |
| [T39 · Recover a ZIP that finishes during cancellation](implementation-plan.md#t39) | Frontend | T14 | Done | sol / 2026-12-28 | Typed API error code distinguishes completed cancellation race. app/ npm run typecheck (0 errors) and node tests/browser/review.mjs passed. Browser held real ready response, cancelled, refreshed, and downloaded same archive. |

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
