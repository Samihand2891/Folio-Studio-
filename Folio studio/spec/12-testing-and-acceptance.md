# 12 · Acceptance tests and guided sessions

**Status** — Test plan only. The checks below require a running implementation. No pass is implied. D16 establishes 2–3 guided sessions with no speed or pass-rate target. Keep usability observations separate from technical release checks.

## QA-01 · Test setup and evidence

Use synthetic content and distinct test identities A and B. Prepare one empty workspace, a writing site, and an original v1 fixture with all four pages, two captioned images, a private screenshot, a note, a draft post, activity gaps and the cat. Put different searchable markers in private fields and public text. Maintain expected routes, image digests, reading order and record links separately from the generated output.

Run schema and command checks in isolation, then authorized API integration tests in the local Workers runtime with D1 and R2. Repeat identity, caching and download checks on a hosted staging origin. Exercise the actual editor using a browser. Test desktop Chromium and Firefox, a WebKit browser, a real phone when available and keyboard-only use. Record any unavailable environment as untested. Capture build, runtime, fixture, actor, widths, actions, expected and actual outcomes, evidence location and remaining issues. Redact secrets and private work.

## QA-02 · Core beta scenarios

| ID and scope | Exercise | Required observation |
| --- | --- | --- |
| B01 · PR-05, UI-01 | Invite A and B. Load each workspace, sign out and swap accounts on one device. Simulate a failed load. | No cross-account drafts, thumbnails or recoveries. Failure never presents a false empty workspace. |
| B02 · ED-01–02 | Start Blank. Add Work, a Projects section and a Home link. Move Projects onto Home, rename Work, remove Blog if present, add Photos and link to it. | Stable links follow the move. Delete shows dependencies. The home page cannot vanish. Undo and redo restore references and navigation. |
| B03 · ED-03–07 | Put a portrait beside text, then above it, then inside a freeform group. Cancel a drag and repeat by keyboard at 50% zoom. | Preview guide predicts each result. No accidental overlap. One undo reverses each committed drop, none for a cancelled drag. |
| B04 · LAY-02–04 | Grow text to four lines. Layer four circles, a portrait and labels. Narrow the screen until a label collides. Arrange Phone manually, edit Desktop and reset Phone. | Flow expands. A readable composition remains. Otherwise the portrait and labels stack in reading order. Explicit phone settings survive unrelated edits. Reset recomputes. |
| B05 · CMP-02 | Copy a project from Work to Home, change the title, link the two after comparing, recrop, duplicate the linked item, unlink and edit again. | First edit independent, linked content synchronized, crop local, duplicate independent, unlink preserves visible content. Same after reload. |
| B06 · CMP-04 | Choose Writing, replace samples, add a dated entry, rename Writing, change type, add a photograph and test the return link. | All parts remain editable. No founder data, unadopted samples or theme installer. Entry and return work from extracted files. |
| B07 · DAT-02 | Edit text and an image, wait for local commit, close before cloud completion, sign back in, recover and sync. Interrupt an upload and expire login. | Exact work recovers under the original identity. No premature cloud success. Another browser sees the acknowledged version. |
| B08 · DAT-03–04 | Drop a successful response, replay twice and race offline edits from two tabs. Restore one page after another page changed. | One receipt and revision for a retry. Both branches recoverable. Page restore preserves unrelated work and can be undone. |
| B09 · PUB-01 | Create a missing internal link and a clipped phone heading. Add an intentional decorative overlap. Try backup, then repair and review. | Only confirmed failures block website output. Repair focuses the right device and object. Warnings permit download. Backup remains available. |
| B10 · PUB-05 | Download the reviewed website. Extract, disable network, open root HTML and follow every route. Test again under a nested HTTP path and on a phone. | No build, sign-in, root-relative asset dependency, missing local media, required remote call or unexpected public deployment. |
| B11 · SEC-01–03 | Use controlled fixtures to verify actor B cannot read A's media, drafts, review, history or ZIP. Inspect archive entries, HTML, data and scripts for private markers. | All unauthorized requests denied. Only approved content and assets present. Invalid imports and over-limit uploads leave existing projects intact. |
| B12 · PUB-01, ARC-06 | Edit after review, remove a required asset in a test fixture, cancel packaging and retry. Revoke a test invitation mid-operation. | Stale review requires another check. Incomplete ZIP never offered. No other draft is affected. Revoked account cannot retrieve output. |
| B13 · UI-06, INT-03 | Resize at 320, 390, 767, 768, 1023, 1024 and 1440 CSS px. Try 200% zoom, longer labels, slow image load, reduced motion and keyboard navigation. | Reachable controls, visible focus, correct anchor position, no page-wide overflow. Compare the same revision in Review and the ZIP. |
| B14 · DAT-05, PR-12 | Export an existing v1 fixture, preview conversion, cancel, then retry. Import the private backup into a clean workspace. | Original remains intact. Compare all fields, links and media. Explicitly report unsupported cases. No silent loss or automated live migration. |

**Release rule.** Verify B01–B13 before the guided trial. B14 gates moving the founder's real work or offering legacy import. If conversion is incomplete keep the local workflow available and isolate the unfinished import action. A required technical failure must have an owner and a documented fix verified on the affected path. Never run the trial with known cross-account exposure, data loss or unusable website output.

## QA-03 · Guided trial

Recruit people who would benefit from a portfolio and have different comfort levels with design tools. One starts with Blank, one with Writing. A third may try whichever path caused more confusion. Offer a neutral photo, short introduction and two work samples. Explain that the editor is being tested. Ask permission before recording. No account passwords, screenshots of personal work or identifying details in the notes by default.

| Facilitator prompt | Observe before helping | A useful hint if stuck |
| --- | --- | --- |
| “Make a page that introduces you.” | Start choice, discovery of text, replacing placeholder copy | Point to the insert controls. |
| “Put a portrait next to the introduction. Now put it above.” | Whether the guide predicts columns and stacking | Ask what the visible line suggests. |
| “Overlap a small shape with the photo. Make the result work on a phone.” | Confusion between zoom and device layout, discoverability of Freeform | Point out the layout mode and Phone control. |
| “Create a Work page with one project. Link to it. Copy the project onto Home and rename just that copy.” | Link destination versus linked content, accidental edits to the other placement | Show the selection path and copy action. |
| “Close and reopen your saved work. Show what you would give a web host.” | Trust in save status, selecting ZIP versus backup, offline opening | Point to Review. Let the tester explain the next step. |

After the main task, try a prepared example with a broken internal link. Ask the tester to locate and repair it, then try a design warning and observe whether they understand that export remains available.

Ask after each obstacle what they expected to happen. Record one row per obstacle using participant alias, start choice, step, expectation, observed behavior, hint given, recovery, impact and follow-up test. Include successful actions that needed no help. Let each participant finish with guidance. Do not rank participants or set a completion time.

After the sessions, group issues by task. Prioritize data loss or exposure first, inability to proceed second, repeated confusion third and cosmetic preferences last. Link the proposed fix to a requirement and repeat the failed task. A later time goal needs fresh evidence and a decision.

## QA-04 · Subsequent gates

- **Hosting milestone.** Run PUB-03–06 against two handles, competing publishes, stale checks, failed staging, deep links, rollback, stale media, unpublish and revoked access. Recheck that existing downloaded copies do not change.
- **Optional integrations.** Run AI-05 with a fake provider and budget races before any approved real test. Verify calendar date alignment, first-fetch failure, stale snapshots and credential isolation before enabling live refresh.
- **Founder-specific regressions.** Exercise the keyboard and motion checks in INT-06 on supported migrated content. Do not imply the import is complete based on a generic starter test.

## Focused checks before evaluation

T05 exercises B08 and B11 in the [local Worker fixture](../app/tests/workers/revisions.mjs). Race writes from one head and race identical replays. Expect one stored revision for each pair, with a single stale conflict only for distinct requests. Abort receipt insertion and confirm both history and head are unchanged. Separately test [an interrupted object write](../app/tests/contracts/revisions.test.ts) with a simulated bucket.

T08 exercises B07 and B11 with [image fixtures](../app/tests/workers/assets.mjs) and an [isolated capacity race](../app/tests/workers/assets-quota.mjs). Verify orientation, marker removal, private source retrieval, malformed bytes, purpose, resumed chunks and a single successful reservation for the remaining quota.
For T04–T07 run the [workspace](../app/tests/browser/workspace.mjs), [recovery](../app/tests/browser/recovery.mjs) and [sync](../app/tests/browser/sync.mjs) scripts with Node under app/ and the synthetic local Worker running. Use a clean Pencil studies fixture. These are focused B01 and B07 checks. Login HTML, quota failure and dropped responses use browser fault injection.

T09 exercises B07 with [photos.mjs](../app/tests/browser/photos.mjs). Interrupt the upload completion in Chromium, close after local durability, recover the image, check its digest and absence of temporary IDs, and inspect the remote image as the same actor in a different browser context. Verify Cancel, decorative replacement, undo, and offline preview of the recovered bytes. The synthetic B design is reused across runs. No participant content is needed.

T25 exercises B08 using [restore in the local Worker](../app/tests/workers/restore.mjs), [deterministic page merge cases](../app/tests/contracts/restore.test.ts) and [temporary D1 and R2 retention checks](../app/tests/workers/retention.ts). Preview without writing. Confirm twice and check one new head with a pinned parent. Verify an unrelated page, photograph and linked record remain unchanged. Advance a test clock across 24 hours and check that a late pin, reused asset, pending upload and daily saves survive.

T11 exercises B13 in [preview.mjs](../app/tests/browser/preview.mjs). Start from the synthetic two-page design created by [pages.mjs](../app/tests/browser/pages.mjs). Check offline text, media, link focus, browser Back, zoom and Escape order at the specified breakpoint boundaries. Confirm unchanged revision and restored selection, scroll and focus. Static file tests belong to T13.

T13 exercises B10 and B12 with [portable.test.ts](../app/tests/contracts/portable.test.ts), [exports.mjs](../app/tests/workers/exports.mjs) and [the extracted browser check](../app/tests/browser/exports.mjs). The contract test checks relative HTML/CSS/script/media paths, escaping, marker exclusion and ZIP path/count/size bounds. The Worker test checks missing/failed checks, stale head, replay and conflicting replay, ZIP contents and media bytes, private markers, cancellation, expiry, missing-asset failure, busy limit, actor isolation and revoked membership; run it sequentially because it temporarily toggles workspace A membership and restores it. The browser test downloads a fresh reviewed fixture ZIP, unpacks it and verifies `file://` offline, HTTP root and `/examples/asha/` desktop/phone behavior, including the mobile menu and anchor navigation; evidence is in [t13-file-desktop.png](../app/evidence/t13-file-desktop.png), [t13-root-desktop.png](../app/evidence/t13-root-desktop.png), [t13-nested-desktop.png](../app/evidence/t13-nested-desktop.png) and [t13-nested-phone.png](../app/evidence/t13-nested-phone.png). Local evidence covers Chromium only; staging and other browsers remain untested.

T26 exercises B07 and B08 in [Chromium](../app/tests/browser/conflict.mjs) with two isolated contexts and a temporary local identity. Disconnect one while changing Home. Change Work online and reconnect. Exercise an intervening save, ambiguous creation reply, both replacement paths, project capacity and a switched identity. Verify the pending draft under its original account.

T14 exercises B10 through the editor using [the review browser journey](../app/tests/browser/review.mjs). It creates a synthetic design with a heading, image and linked second page, downloads the approved website, checks the extracted files offline, then verifies fresh device checks after an edit. It repeats Review in a separate account. The T13 root and nested HTTP checks cover the same packaging service.

T16 local evidence for B02 uses app/tests/contracts/structure.test.ts and app/tests/browser/structure.mjs. Reserve fixture C exclusively. Check section anchor repair, section focus, copy and undo, cancellation focus, dependent article removal, retargeting, page order, Home protection, HTTPS validation, saved links and phone preview. These focused checks precede the guided trial.

T23 · For B06, app/tests/browser/writing.mjs uses local C exclusively. Verify both previews, replace the Home samples, keep the article and email samples excluded, rename Writing, add two included entries and reopen both from an extracted ZIP with scripts and networking disabled. Starting a second design must leave the original revision unchanged. Contract tests also cover invalid dates, blank bodies and omitted draft entries.

The Writing journey also changes type, decodes a bundled article image offline and checks toolbar reachability at 930 and 390 CSS pixels. The workspace journey reaches the canvas by pressing Tab then Enter on the skip control.

T24 focused B09/B13 evidence uses app/tests/browser/repair.mjs with exclusive disposable identity R. A test-only shadow style reproduces a clipped phone heading; an unresolved button also blocks approval. Verify Fix focus, Phone scope, Return to Review, hidden sibling and hidden section mapping, and fresh measurements after repair. A known opaque CSS cover blocks a heading; an outlined decorative circle and unverified external destination warn only. Download the repaired real Worker ZIP, extract and open it offline in Chromium at all seven widths, verify phone type size, relative destination and no horizontal overflow. Screenshots: app/evidence/t24-issues.png, t24-repaired.png and t24-phone.png. Injected clipping is fault simulation, not a claim that ordinary flow headings clip. Hosting and other browser engines remain untested.
