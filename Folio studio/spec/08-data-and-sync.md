# 08 · Data, recovery and migration

**Confirmed direction.** Independent creators will test a hosted editor. Each can build a different site structure. Placements are independent by default. Sharing content across placements is opt-in. The beta must preserve drafts made from a blank page or the original minimal writing starter, including phone adjustments, and produce a ready-to-host website ZIP. The founder already has work in the local prototype.

**Handoff requirements.** Save inside the studio, survive offline failures, protect earlier edits, preserve private references and support portable backups. The following schema, timings and retention policy are **proposed beta defaults**. For server boundaries see [Architecture](10-architecture.md). For public releases see [Publishing](09-publishing-and-export.md).

## DAT-01 · What a save contains

One workspace belongs to an invited creator. A site project is an editable site design. A portfolio project is a piece of work displayed inside that design. Each design has its own revision history. In the next milestone, direct hosting adds a separate live release pointer per workspace. A beta download never sets a live pointer.

A portable v2 document contains these logical fields. Use stable opaque IDs within the document. Ordering comes from arrays, never ID values or display names.

| Field | Meaning and invariants |
| --- | --- |
| `version`, `site` | Version 2, display title, home page ID, ordered page IDs, navigation, theme, optional starter provenance and version. No credentials or ownership claims. |
| `pages` | ID, name, slug, optional parent page ID for nested articles, draft or included state, metadata and ordered root sections. Exactly one home. Empty pages are valid while editing. |
| `nodes` | ID, kind, ordered child IDs, content or record references, layout, theme overrides, interactions, visibility, accessibility fields. One parent per placed node, no cycles. |
| `records` | Project, article and other content keyed by ID. Copies receive fresh records by default. Only explicitly linked placements share a record ID. Each has independent layout and visibility. |
| `assets` | Manifest keyed by document asset ID, including purpose, verified type, bytes, dimensions where applicable and digest. Media placements hold captions, crop and text alternatives. Private storage addresses stay on the server. |
| `private` | Notes, links, instruction text, reference attachments and migration warnings keyed by page or node. Inert even if the content looks executable. |

Duplicate a page or group by remapping copied node and record IDs. Leave media bytes deduplicated within the same workspace and purpose. Link a placement only after the creator chooses to share it. Detach by cloning the current values under a fresh record ID. Include the relationship in undo, backups and migration tests. Desktop and phone are two layouts of the same placement.

Each index entry in the writing starter points to the corresponding article section or page. Keep title, body, slug, date, draft state and image descriptions in the editable document. [Hugo Markdown and image exchange](04-components-and-templates.md) is deferred.

Persist [layout overrides](03-layout-and-responsiveness.md), [component state](04-components-and-templates.md) and links by target ID. Do not save transient selection, zoom, a mascot's current coordinates, open dialogs or undo stacks in the portable design. Mark unresolved links explicitly in drafts. Reject unknown executable types, malformed graphs, invalid asset ownership and out-of-range values before commit. Verify again on the server. Display a path and suggested repair for every validation error.

## DAT-02 · Local recovery and visible status

1. On each completed command or text input, queue an ordered IndexedDB transaction for the current working copy, new media and pending sync record. Keep text input durable independently of how undo groups keystrokes. A drag commits on drop. Persist draft changes only, never page selection or Preview.
2. Partition storage by environment, verified account, workspace, project and editing session. A reopened session with unsent changes appears as a recovery candidate with time, page and thumbnail. If two tabs edit, keep both copies until reconciled. Never pick the winner by wall clock.
3. **Save progress** finishes active text editing, flushes local writes and requests immediate cloud sync. Export is a separate action. In the background, send after 2 seconds idle or 15 seconds of continuous editing. Coalesce unsent drafts while preserving checkpoints and in-flight requests.
4. Allow editing offline in an already opened editor. Explain the need to reconnect for a new authenticated session, other-device recovery or website packaging. A cold offline launch is deferred. A device-only save is still vulnerable to clearing browser data.

| Visible status | Evidence and next action |
| --- | --- |
| Saving locally | Newest edit awaits local commit. Warn before navigation if durability is at risk. |
| Local saved | Latest IndexedDB transaction including local media completed. |
| Syncing | Show outstanding uploads and pending revision. Edits remain enabled. |
| Cloud saved | The server acknowledged this exact generation and all referenced assets. A late acknowledgement cannot cover newer edits. |
| Offline | Keep the local status visible and retry on reconnect. |
| Sign in to sync | Pause requests, retain work and verify the original account before resuming. |
| Conflict | Retain both copies and offer comparison. |
| Error | Name the failing step and provide Retry and a private recovery download. If local persistence failed, say which edits exist only in memory. |

A failed local write never earns a local success label. Continue attempting cloud save when possible. A partial recovery download must list missing files. On sign-out warn about unsynced changes, offer sync or backup, and require explicit confirmation before discarding any local work. Clear editor memory, thumbnails and object URLs and notify other tabs. Never display, upload or merge account A's local drafts under account B. Recheck identity after reconnect, sign-in and tab restoration. On shared devices explain local storage risks and offer removal of that account's device copies.

## DAT-03 · Save protocol and conflicts

- Stage media first. Assign immutable IDs, verify bytes and purpose and complete each upload independently. Pin the sent snapshot, its document digest, base revision, client mutation ID and generation locally until acknowledged. Permit only one in-flight commit per editing session.
- Send the full versioned document with `baseRevisionId` and `mutationId`. The server validates account scope, document and media dependencies. A receipt for the same request returns the original outcome even after another save. Reuse with altered content is an error.
- Store the immutable document privately. Atomically register the revision, dependencies and receipt and advance the draft pointer only if the base still matches. The first write expects an empty head. Failures leave the prior head readable. See [ARC-04](10-architecture.md#arc-04--atomic-changes) for transaction rules.
- On success, attach the acknowledged revision as the base of subsequent edits derived from it. Retry an ambiguous timeout with the identical request. Use bounded backoff with jitter for transient failures, honor Retry-After and retain the pending copy if retries stop. Never replay a rejected save as a blind overwrite.
- On a stale base, preserve the local branch and fetch the current cloud version. Show changed pages, shared records, theme and media against the common base when available. Offer **Keep both** as a new private design, **Use cloud** after backing up local work, or **Use my version** after showing differences and checkpointing the cloud head. The last option commits against the newly reviewed head. A second race repeats the comparison.

Example — In one account, a laptop edits Home offline at revision 12. A second browser saves Work as 13. When the laptop reconnects, both drafts remain recoverable. The creator can keep a private copy, open 13 and reapply the Home edit. If project quota is full, offer a recovery download and keep both candidates until resolved. Saving cannot silently erase the other browser’s Work edits.

## DAT-04 · Versions, restore and cleanup

Keep the newest 30 ordinary saves per project plus the last successful save for each of the past seven UTC days with activity. Protect the current draft, original import and its first converted version, named checkpoints, open recovery branches and, once hosting ships, revisions backing retained releases. Protected versions do not count against ordinary retention. Show retention rules and storage use. At quota, offer cleanup and export before further uploads. Never silently remove pins.

Show a preview and affected items before a project restore, page restore or template upgrade. Create a checkpoint before replacement. Restore creates a new draft revision and one undo action. Keep today's unrelated pages and globals. For page restore, show any changes affecting explicitly linked records and styles. Default to copying conflicting dependencies under fresh IDs or applying page-local overrides. Keep working links to surviving targets, flag unresolved targets, and ask for a replacement slug on collisions. Preserve the page ID when restoring an existing page. Restore a deleted page as a draft. No restore moves the live pointer.

Track asset references from all retained snapshots, imports, pending uploads, active review and export jobs and any release manifests. Expire staged downloads separately under [SEC-04](11-security-and-costs.md#sec-04--retention-and-response). Proposal handoff bodies use their scoped expiry and cleanup in W03/MCP-02 below; optional deployment history follows chapter 09. Mark unreferenced objects for cleanup, wait at least 24 hours, recheck dependencies and fence the object against new attachments before deletion. A failed cleanup can be retried. Keep revision metadata needed to explain gaps after snapshot expiry. Account deletion has a separate policy in [Security and costs](11-security-and-costs.md).

## DAT-05 · Bring the founder's local work into the beta

The current [prototype](../index.html) saves `{design, updated}` to IndexedDB `FolioStudio / progress / current`. It also uses `folio.restored.1` and a timestamp in localStorage. Older candidates include `folio.home.2`, `folio.ppt.1` and `folio.studio.1`. The hosted studio cannot read those other origins. The HTML file contains starter data.

1. In the original browser and origin, verify the desired edit is visible and use **Export JSON**. For historical recovery provide a read-only candidate picker at the original origin where accessible. Show source, available time and preview separately. Never combine candidates, replace keys or run template reset as part of recovery.
2. Select the file in the hosted studio. Enforce the [import and media limits](11-security-and-costs.md) on client and server. A v1 export contains `version: 1`, `pages` names and four corresponding `design` entries. Report unexpected versions, missing arrays or inconsistent lengths. A versioned migration is a deterministic transform with a repeatable ID mapping per import.
3. Stage the original bytes privately and retain them unchanged on acceptance. Detect identical imports by digest within the workspace. Offer reopen or explicit separate copy. Retries reuse the same import ID, mapping and completed assets.
4. Compare the original 960px desktop layout with the proposed responsive conversion. List all pages, object counts, unavailable fonts, media, references, layout warnings and unresolved links. The user can cancel, correct or accept into a new private design. Keep the source intact. Conversion requires review before public output, including a website ZIP.
5. Complete only after validating all assets and the converted document and committing the first revision. A failed upload identifies its page and element and can resume. Cancellation leaves existing projects untouched and schedules temporary objects for cleanup.

| Prototype field | Conversion rule |
| --- | --- |
| `height, bg, notes, refs, items, mascot` | Preserve height as a desktop hint, background, private notes and reference images, layer order and Roam, Stay or Off. Preserve the original Home default when mascot is absent and disclose the choice. |
| `kind, text, x, y, w, h, size, font, color, bg, radius, align, bold, italic` | Preserve text and style, retain original bounds for comparison. Convert normal content to flow and intentional overlaps to editable groups. Flag ambiguous grouping. Map photo, art, Draft, Quote, Skill, Branch and Role alongside ordinary shapes, buttons, text and images. |
| `summary, date, body, result, url, repo, demo` | Preserve article and project fields, heading lines and link intent. Keep draft markers private. Report unsupported URLs without following them. |
| `src, src2, caption, caption2` and `refs[]` | Decode bounded PNG, JPEG or WebP data, verify actual format, upload both media slots and preserve captions separately. A reference is always private. |
| Activity `days, view, src` | Preserve genuine date/count pairs and screenshot choice. Validate real dates, nonnegative integers and duplicates. Report gaps. Use the green calendar even if the old stored view says Skyline. Label sample data. |

Do not silently drop unknown fields or unsupported kinds. Keep the raw source private, describe each incompatibility and block lossy conversion until the creator explicitly resolves it. The disabled Ask an agent entry was drawn in navigation and is not a fifth page.

## DAT-06 · Acceptance evidence

- Edit text and replace a photo, wait for Local saved, close while offline and reconnect. Recover the exact latest draft and image. Verify another browser receives it only after cloud acknowledgement.
- Fail the final asset upload, exceed device quota, expire login and switch accounts in separate runs. Verify status, backup and recovery, including no cross-account thumbnails.
- Drop a response after commit and replay it twice. Count one revision. Race two clients from one base and recover both designs.
- Restore yesterday's Home with a changed explicitly linked project and verify today's Work, downloaded files and historical versions remain intact. Once hosting ships, verify the live release also stays unchanged. Undo the restore.
- Round-trip v1 through v2 and a fresh workspace. Compare page names, order, text, both captioned images, references, role links, activity and mascot. Corrupt an image and verify no partial project appears.

## T03 · Local project contract

From an admitted workspace, POST /api/projects with a trimmed title (1–150 characters), fresh UUID mutationId and optional validated document with matching site title. Without a document create an included empty Home with no sample nodes. Return projectId and revisionId. Repeat the identical request after uncertainty. Altered replay gives 409, invalid data 422, a full workspace 429. Failure to stage bytes leaves the list unchanged. GET /api/projects returns projects ordered by updatedAt (epoch milliseconds), each with projectId, revisionId and title. GET /api/projects/{projectId} returns the current document including its asset manifest, digest, IDs and updatedAt. Inaccessible IDs return 404. Check the [parser](../app/src/document/schema.ts) and [Worker example](../app/tests/workers/projects.mjs) together. Attached media must pass T08 checks.

## T05 · Local revision contract

An admitted creator sends PUT `/api/projects/{projectId}/revisions` with `baseRevisionId`, a fresh UUID `mutationId` for each new operation and the entire v2 `document`. Reuse this exact request after a timeout. Successful writes return `projectId`, `revisionId` and the SHA-256 `digest` of the stored UTF-8 document. This identifies one acknowledged snapshot. Keep any newer local work pending. Revisions contain private fields. No visitor file changes.

- Check receipts by workspace, actor, operation, project and mutation. Normalize dictionary order but preserve array order. A retry returns its original result even when the head is newer. Changed payloads using the same key return 409 `replay`. A stale base returns 409 `conflict`. Keep both versions for comparison.
- The Worker validates the graph before staging immutable bytes. Guard the D1 batch on membership, project, head, mutation and limits. Advance the head and title, insert the revision with its parent and write the receipt together. A failed stage or transaction leaves the previous head readable. On 503 retry unchanged. On 429 retain edits and wait before trying again. The provisional limits are 60 commits per minute and 1 GiB per workspace. Storage accounting expands with each new object type.
- GET the same path for `revisions` ordered newest first. Append a revision ID to open an immutable private snapshot. Omit storage keys. Foreign projects and inaccessible revisions return 404. Invalid documents and unverified assets return 422 with the affected path. Require every manifest entry to match a T08 asset.

Exercise [the Worker race fixture](../app/tests/workers/revisions.mjs) and [the interrupted stage fixture](../app/tests/contracts/revisions.test.ts) before changing this contract. See B08 and B11.

## T06 · First editable draft

An admitted creator selects **Add text** on an empty page to insert a heading with its section. Enter finishes, Shift+Enter wraps and Escape restores the prior snapshot with no history step. Local saving records each input, including a reverted value. Undo groups completed edits and keeps up to 40 steps in memory. Only the latest completed write enables **Local saved**. A write failure shows **Memory only**, retry and a navigation warning. On reopening choose a recovery candidate by page, heading and time or keep working from the cloud copy. A fresh branch replaces its selected recovery entry only when its transaction commits and the old generation is unchanged. The [browser fixture](../app/tests/browser/recovery.mjs) checks B07 using two synthetic identities and simulated storage failure.

## T08 · Local private image contract

An admitted creator keeps original bytes locally until the server confirms the upload and a matching revision. Every write uses the same authenticated origin and anti-forgery headers as a save. Never supply full filenames or private storage keys.

1. POST `/api/assets` with UUID `mutationId`, `purpose` (display or reference), `type` (image/png, image/jpeg or image/webp), lowercase `extension` (png, jpg, jpeg or webp), positive original `bytes` and lowercase hexadecimal SHA-256 `digest`. A reservation returns `assetId`, `partSize` in bytes, zero-based `received` indexes and an optional verified `asset`. Repeating the request resumes it. Identical originals share storage within the same workspace and purpose only.
2. If no verified asset exists, PUT raw `application/octet-stream` chunks to `/api/assets/{assetId}/parts/{part}` for missing indexes. Use 1 MiB except the last chunk. An identical retry is safe. A changed part returns 409. Keep the local copy. A pending reservation expires after 24 hours. Re-reserve with a fresh mutation ID on expiry.
3. POST `/api/assets/{assetId}/complete` with UUID `mutationId`. Completion is also unique by immutable asset ID. Missing parts return 409. Resume the original reservation to identify missing indexes. Invalid bytes, digest or animation return 422. Over 10 MiB for an original or derivative, or over 20 million pixels, returns 413. Correct the file and reserve again after rejection. Quota and busy responses return 429. A failed upload cannot replace another asset.
4. On success use `assetId` as manifest key and `asset` as its exact value. It contains original purpose, MIME type, byte length and digest plus orientation-correct dimensions. Check each value again in the transaction that stores the revision. A reference can only appear in private material.
5. GET `/api/assets/{assetId}` for an authenticated display derivative. Reference-only images have no display URL. GET with `?source=1` for a private original attachment. Never package that URL, the private bytes or the storage key in the visitor ZIP. The renderer and ZIP use the separate verified display digest and WebP bytes.

## T07 · Connecting the outbox

After two idle seconds or fifteen seconds of typing, submit the most recent generation. **Save progress** and Ctrl/Cmd+S request an immediate flush. Stage the unchanged snapshot, base and mutation ID before PUT. Verify the current account and workspace before every send. While one save is active, continue recording local edits. Advance the base from the receipt and submit newer work separately. Remove a synced queue entry only after acknowledgement.

Retry transient failures up to three times with jitter and respect Retry-After. Offline waits for reconnect. A sign-in page or expired session pauses the queue and leaves typing available. Sign back in separately, then choose **Retry sync**. A stale base keeps the local copy for comparison in T26. The [browser check](../app/tests/browser/sync.mjs) exercises a delayed response, a dropped committed receipt, a simulated login page and an independent browser context with the real local revision service.

## T09 · Durable photo editing in M1

An admitted creator chooses **Image**, a static PNG, JPEG or WebP, and optional caption, description, decorative status and crop. Insert into the selected or last section. Double-click, press Enter on a selected photo or use **Replace image**. Preview the new file in the current frame, check its description, then apply or cancel. A malformed selection leaves the old placement intact. Apply is one undoable edit. Keep the previous image in session history and preserve every other placement.

Write the pending image bytes, digest, temporary ID and resumable upload IDs in the same IndexedDB record as the scoped draft. Keep original filenames out of the document. On **Local saved**, an interrupted upload can be recovered by reopening the same design under the original account. The cloud head still points to the earlier version. Show progress or interruption with **Retry sync**. Resume only missing parts. Update the pinned revision request to use verified display IDs and metadata before sending it. Never allow temporary IDs in the remote revision or label it **Cloud saved** until that request is acknowledged. Draft Preview can use local blob URLs. Release those URLs when leaving the editor. Website review must consume the verified cloud revision.

## T25 · Checkpoint and restore protocol

Start with an authenticated creator viewing a saved design. Finish or preserve any pending local work before replacing the visible draft. Only the current workspace can inspect historic bodies, checkpoint names or comparisons. The service does not change downloads or public content.

1. GET `P/revisions` with P equal to `/api/projects/{projectId}`. Each revision now has `snapshotState`. Only `retained` entries open with GET `P/revisions/{revisionId}`. Show metadata for unavailable entries without offering restore. The response also includes `checkpoints`, workspace `storage` in bytes and the `retention` settings. Storage counts retained document bodies and media including reservations. Download artifacts enter accounting separately.
2. POST `P/checkpoints` with `revisionId`, a trimmed `name` of 1–120 characters and a UUID `mutationId`. This pins a retained version without advancing the head. Return the checkpoint ID, revision ID, name, creation time and automatic marker. Replaying the same request returns the same checkpoint.
3. POST `P/restore` with `preview: true`, UUIDs `baseRevisionId`, `targetRevisionId` and `mutationId`. Omit `pageId` to restore the full design. For one page include its ID and optional new `slug` to resolve a collision. Preview returns the proposed `document`, affected page, record and asset IDs and site-change flag in `comparison`, readable `changes` and a `previewDigest`. Cancel by dismissing the preview. No write occurs.
4. A restored deleted page starts outside navigation as a draft. Preserve other pages and the current theme. Copy conflicting content records, remap sections that moved elsewhere and include private notes and referenced images for restored items. Earlier theme values become local overrides on restored nodes when the site theme changed. Identify links needing repair before confirmation.
5. Resubmit with `preview: false` and the returned `previewDigest`. The Worker rebuilds the result from the same two immutable snapshots. Check the expected head, retained target, membership, capacity and media in the write path. A single transaction stores a new revision, receipt and **Before restore** checkpoint on its parent. Read the returned revision to update the editor. Undo uses that protected parent as a new change. A timed-out confirmation may be repeated exactly, even after subsequent saves.
6. On 409 conflict, preserve any local work and compare again. A changed confirmed request needs a fresh mutation ID. On 422 correct the page, address or missing dependencies and preview again. A foreign or expired snapshot returns 404. A failed write does not consume the original snapshot.

**Internal retention** uses a separate maintenance call. Preserve the head, imported origins and active pins. Keep 30 ordinary revisions plus the last save for each of seven recent UTC days with activity. Mark older eligible snapshots and unused ready media, wait 24 hours, then recheck and fence each before removal. New pins and references cancel pending removal. Retry failed deletions while fenced. Keep metadata and receipts. Private upload parts and staged bodies use workspace prefixes and separate age and association checks. Active pending uploads stay protected. The tests use isolated storage and a controlled clock. T30 owns operational cleanup. No production sweep has been scheduled.

## T26 · Branch resolution

Compare changes using the pending branch’s base revision. When the base expired, compare local and cloud directly. Read fresh membership before every resolution. A Keep both request uses the normal creation policy and verified media. A replacement first records **Before conflict resolution** for the exact inspected revision and uses a conditional save. Bind the mutation key to the local flight, action, document and overwrite target so retrying a dropped creation response cannot make another design. Only clear this session’s outbox after acknowledgement and a final identity check. A second conflict restarts comparison.

The interim private emergency file contains `version: 2`, `kind: "folio-backup"`, a portable `document` with remapped media IDs, base64 originals in `files`, an explicit `complete` flag, and `missing` and `omitted` lists. Fetch available originals only from the authenticated origin or local blobs. Check size and SHA-256. Exclude sync receipts, account IDs, credentials and private content without consent. Cap inline media at 96 MiB encoded, reserving room for metadata and the document. A partial file cannot authorize discarding local work. T28 and T29 add private import and segmented recovery.

T23 · A page may carry an ISO calendar date in `entryDate`. Its name supplies the dated list title, its parent supplies the list and return target and its ordinary child nodes hold the body. Neither list rows nor return URLs are stored separately. Writing v1 stores the optional theme width `readingWidth` in CSS pixels, from 320 through 1440. Documents without these fields retain their existing behavior.

**T28 · Local v2 recovery · 2026-12-29**

Stage a validated manifest under the receiving workspace and actor for 24 hours. Retry the same input with the same mutation ID. Changed content needs a new ID. Verify every missing original before confirmation. Remap media references in nodes, records and private attachments together, preserving linked and independent records and phone overrides. Commit the new design, initial revision and receipt together. A lost confirmation response can be recovered from the same import ID even after expiry. Cancelled and expired staging IDs cannot restart an import.

**T30 · Local workspace operations · 2026-12-29**

Count retained documents, original and display media, uncleaned import manifests, stored ZIPs and active export reservations. Migration 0012 conservatively accounts for older staged manifests with missing lengths until cleanup. Fence expired reservations before removing parts. Retain current heads and active pins, and apply the 24-hour orphan grace. A failed removal must remain eligible for retry.

## T29 · Device recovery consumer

Browser backup remaps asset identifiers without queue receipts or account bindings, includes private fields only by explicit checkbox and checks original byte count/SHA-256. Inline media stays within the 96 MiB encoded budget; larger or missing material recommends segmented files. A segmented file is at most 10 MiB and the set at most 250 MiB/1,000 originals. The manifest and source files remain with the creator until confirmation. The restore session is held only in the current dialog and bound to the verified account/workspace before every mutation. No source file is persisted to another identity’s device cache. A changed account pauses the operation. Original device outboxes stay intact. Incomplete sources retain their warning even when supplied missing files make the staged graph valid. Omitted private material is not reconstructed.

T31 · IndexedDB v2 adds a closed-workspace store while retaining v1 outboxes. After confirmed closure, stop the outgoing queue and atomically fence writes and delete branches for the exact origin, account and workspace. Matching tabs leave the editor. A lost response or denied request preserves device copies.

T41 · Starter provenance is optional v2 metadata. Accept historical blank and writing values plus lowercase hyphenated IDs up to 64 characters. A saved design can reopen even if the source is retired. Validate the document independently from provenance, which grants no access, executes no code and stays outside the visitor projection.

## W02 · Transient website proposal

Start from a saved head. The server reads the authorized v2 snapshot, hashes the parsed versioned plan and binds it to the caller, workspace, project, source revision, request and generation method. Candidate generation stores no brief, response, receipt, head change, review or checkpoint. Retrying with identical inputs on an unchanged revision yields the same proposal for the same engine. An abandoned request has no persistent effect.

The projected visitor document omits private content. Replacing the editor draft with it would destroy excluded work. W03 must compare the original local document and current head, checkpoint before applying validated operations to the exact private source, and perform a single undoable change. On cancellation, conflicting save, local edit, workspace switch or superseding request, retain the current draft and discard the late proposal. See the [contract](../app/WEBSITE-API.md).

## W03/MCP-02 · Private proposal handoff and checkpointed adoption (proposed)

These rules extend W02 for both front doors in [WEB-07](15-website-builder.md#web-07--two-front-doors-one-shared-pipeline--d20d22). W03 implements local adoption. MCP-02 exercises storage and receipt retrieval only in a separate synthetic process. Connecting that store to studio remains proposed under D20–D22. W02 itself stores no candidates, receipts or briefs.

- **Validated private handoff.** An external agent or later AI path never writes the document directly. Folio validates a constrained structured proposal against the grant, exact saved head, contract version and source digest before storing it. The stored record binds owner, workspace, grant, project, source revision and digest, contract version, generation method, affected page/node IDs, server-derived feature outcomes, findings, expiry (proposed 24 hours) and status. Store no raw conversation, prompts beyond the scoped brief or provider response bodies. Count retained proposal bodies and receipts toward workspace storage. The store is not a general document-patch inbox.
- **Idempotency and stale states.** Repeating the identical submission with the same mutation ID returns the same receipt. An altered replay, stale head, revoked or foreign grant, foreign project or expired proposal fails without mutation. Opening or applying a proposal never targets a newer head automatically and never exposes another workspace's proposal.
- **Discard, expiry and revocation.** Discarding marks or removes the proposal and leaves the saved draft, head, review and live pointer untouched. Expiry, grant revocation, workspace switch and closure clear or fence pending proposals and make them inaccessible. Cleanup is retryable and keeps minimal receipt tombstones as needed to reject replays. A failed cleanup cannot block saving or recovery.
- **Checkpointed Apply.** The studio compares the proposal with the outline and current local draft plus server head. W01 open-editor protections bind to the sharing handoff and are rechecked against current editor state before Apply; they cannot be reconstructed from a saved revision alone. If the local draft or server head changed, preserve both and require a fresh proposal. Apply requires a recoverable checkpoint of the exact current head and replaces the draft with one undoable validated revision built on the private source, preserving omitted private and visitor-excluded content. If checkpoint creation fails, the proposal stays available for retry. A successful Apply invalidates old reviews and never changes a live release or cloud deployment. Undo and version history recover the prior version; Discard remains available until Apply succeeds. W03 does not allow direct editing of the preview before Apply: the clean paths are Apply with checkpoint then edit, or feedback/regeneration, with W04 handling scoped layout changes on a saved design.

### W03 · Local source and recovery

Flush pending work, verify the owner, and bind the normalized plan digest, request ID, project, engine and base revision to this comparison. Preserve a private copy of the local draft and its generation. Compare verified upload IDs against cloud content while retaining local IDs in history. Validate operation replay and require its visitor projection to match the response. Reject mismatches before display. Recheck head, private source, current plan and generation before and after pinning “Before website proposal”. Retry a failed pin with the same mutation ID. Apply through one normal editor command and conflict-aware save. Undo recovers the source, Redo recovers the adopted edit, and the checkpoint survives reload. The proposal and plan expire on leaving the editor.

### MCP-02 · Local retention and retry

The disposable launcher creates the proposal tables only in proposal mode. Each proposal holds a bounded private body with validated changes, protections, affected IDs, issues, outcomes and the receipt. Limit the body to 256 KiB and count its UTF-8 size plus a 1 KiB reservation per row against workspace capacity. Admit up to 24 pending bodies. The conditional insert rechecks authority and source digest. Compare the digest of normalized, versioned inputs on retry. Object property order is immaterial, array order matters. Identical retries can reopen a winning receipt after a lost reply. Conflicting choices require a new mutation ID.

The 24-hour body lifetime is an upper bound. The one-hour grant, revocation, a changed head, inactive membership or shutdown can end access earlier. Discard or expiry clears bodies on cleanup and retains a bounded replay guard until grant deletion. Grant cleanup cascades to associated rows. Restarting drops the simulator database. No studio migration, cross-session persistence, hosted scheduler or connection to the creator’s draft follows from this local proof.
