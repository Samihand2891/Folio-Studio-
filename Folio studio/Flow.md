# Editing and handoff

persist writes the draft and queues an IndexedDB save. Save progress writes immediately. startStudio restores the newest available draft before rendering. Export JSON downloads a portable file. Browser storage belongs to this browser and file address and can be removed by clearing site data.

Restoration reads folio.restored.1 first. On its first run it loads recent pages from folio.home.2 and replaces Home with the earlier folio.ppt.1 or folio.studio.1 Home. These source drafts remain untouched.

Home uses folio.home.2 storage. Earlier draft restores the previous PPT or original editor draft without deletion. Activity opens the chart controls. activity renders Skyline or Calendar from saved daily counts, using labeled sample data when none exists. Import accepts an array of date/count objects and stores it in Save design. The current template is a fixed desktop canvas.

Home → Design → Headphone cat sets the saved movement mode. draw calls mountCat after layout. Preview runs tick for walking and rests, avoid for pointer proximity and react for clicks. stopCat removes the animation and listeners on page changes.

New PPT template restores the four starter pages. Earlier draft reads the original browser draft. Save design before switching. Select a post or project and scroll the Design panel for details. Use ## at the start of a line for headings. Preview expands posts in place and opens project details above the list. Duplicate a Role to add a connected branch. Double-click the SD portrait or activity graph to replace it.

Open index.html in Chrome. Select a thumbnail, then drag an object or double-click text. Choose References to attach screenshots or paste feature notes. Preview opens the visitor view. Escape returns to editing.

sheet renders the canvas and thumbnails. panel binds controls to the selected element. record stores undo snapshots. persist saves a browser draft. Save design downloads all pages and images. Open restores a saved JSON file. Review private references before sharing the file.

## 2026-12-27 · M1

Use the [app setup](app/README.md) for the new local Worker. The root prototype remains independent.
T02 starts with the session guard. Denied requests never reach a workspace.
T03 opens the private list, submits a named design once and reads its head. Retry the identical request after interruption.
T33 redirects a fresh development browser to /local while API requests still require identity.
T34 uses Tab and Enter to pick a local account, verifies it and returns to the private workspace.

T05 validates the full snapshot, stages its private bytes and commits the head, history entry and receipt together. Retry the same request after uncertainty. Compare both copies on a stale head.
T04 opens My designs → Start blank → enter a design name → Create design. The Folio Studio mark returns to My designs.
T35 returns directly to the active bound workspace after verification. A pending invitation can bind once.
T36 keeps a saved card clickable after the thumbnail request fails.
T06 choose Add text → type → Enter. Double-click or Edit text to revise. After reopening the design choose a local copy or the cloud head.
T37 initializes the protected shell before loading private documents over the API.

T08 reserves an upload, resumes missing chunks and validates the finished image. Insert its exact manifest entry only after completion. Never use original bytes for visitor delivery.
T07 Ctrl/Cmd+S or Save progress finishes typing and flushes pending edits. Only the latest acknowledgment displays Cloud saved. Sign in to sync requires a verified original session.
T38 opens References for the selection, records inputs and switches target with selection.
T10 adds a page, names a section, then links to it through the Button inspector. Preview tests both directions.
T12 begins at a saved revision, creates a private visitor review and records both inspections.
T09 uses Image → choose file → Insert image. Reopen local work after interruptions, then retry sync. Select an image and press Enter to change it. Cancel preserves the original.

T25 open retained snapshot → preview a design or page → inspect differences → cancel or confirm the digest. Read the new revision on success. The previous head is checkpointed. A stale base requires another preview.
T11 opens Preview on the current page. Select a size or enter a width, test links, then escape the menu and preview to resume editing.

T26 open Compare versions → inspect both branches → keep both or protect the replaced copy. A second race reloads differences. Escape returns to the same editor.

T13 Review freezes a candidate → pass desktop and phone → request POST P/exports → poll GET P/exports/:id until ready → GET ?download=1. The service packages after the response through the request execution context, validates relative files, anchors and media digests, and streams only a verified private ZIP. Missing checks or a stale head returns a review conflict; DELETE cancels a preparing job without touching project state; expiry removes staged bytes and pins lazily.
T14 opens Review, saves, checks two widths, prepares an archive and downloads the verified site. Subsequent edits require a new review.
T39 refreshes the existing archive job when cancellation arrives after completion.

- T17 · M1 local editor supports semantic text, selected emphasis and destinations. Deselect → Site style → Apply changes the base. Use site style removes a block override. Chromium checked saved and offline HTML output.

- T18 · Select an object → drag its grip to a marked edge or open Move to with Enter → choose a destination → verify the new reading order in Layers and the narrow result in Preview. Undo reverses one move.

- T16 · Pages → select a thumbnail or section → Design → preview a change of address, Home, destination or deletion. Repair collisions, retarget or remove links, confirm once, then Undo or Preview to verify. Copies start outside navigation as drafts.

- T19 · Select a section in Layers → Design → Grid → set Gap and Minimum card width. Select an image → adjust the frame and focal point → Apply frame → compare the phone view in Review.

- T20 · Freeform group → add or move layers → position and order → preview ungroup or Undo. Editor-only names and locks stay out of the visitor projection. Verified in local Chromium.

- T23 · My designs → Writing → preview Home, Writing and the sample article → name and create. Select and replace sample items, include approved ones, then use the parent page inspector to add dated entries. Review lists only included entries. Read each extracted article and follow Back to return without scripts.

- T21 · Select Phone layout, choose Auto, Stack or Arrange, then adjust scoped fields or reset. Shared fit logic runs in Preview, Review and offline ZIP. Script-free pages start stacked.

- T22 · Project → New project → Edit content → include on this page → duplicate to another page. Select the copy → Link content → compare → confirm. Unlink or remove a placement without deleting the source.

- T24 · Review → scan seven widths → Fix in editor → repair selected object → Return to Review → save and rescan → confirm desktop/phone → prepare website ZIP. Warnings permit continuation. Failed scans expose retry.

- 2026-12-29 · T27. Save progress → History → name checkpoint or choose retained save → select page/design → Preview restore → inspect pages/dependencies → Cancel or Confirm. Retry an interrupted confirmation using its existing request. Adopt the acknowledged head; Undo creates an ordinary new save. Work and previous downloads remain intact.

2026-12-29 · T28: private v2 backups stream originals after consent; segmented manifests use separate bounded originals. Import stages and validates before creating a new private design. Conditional confirmation preserves a single receipt; cleanup retries terminal staging deletion and keeps mutation tombstones. See app/BACKUP-API.md. Review renderer text-2 invalidates pre-alignment candidates. Local checks only.

2026-12-29 · T30 local usage and pin API, bounded cleanup and challenge/closure API added. Capacity guards include manifests, artifacts and preparing export reservations. Hosted closure requires explicit signed auth_time and remains staging-unverified; local closure protects A/B fixtures. Internal delayed removal anonymizes retained identity metadata and preserves opaque audit events. Isolated quota, backup, cleanup and closure evidence lives in app/tests/workers/backups.ts; no production schedule or deployment.

- T29 · Export backup → choose private inclusion/device or cloud/separate files → verify requested files → keep private recovery. My designs → Restore backup → inspect source/consent → stage missing originals → confirm separate design → open. A lost confirmation retries the same receipt; offline cancellation allows leaving with expiry guidance.

T31 · Failed save → Storage and recovery → Export backup → clean expired files → retry save. Review support details before copying. Confirmed closure fences scoped device recovery.

2026-12-29 · Studio appearance follows the browser or a manual choice. Planned creator flow under D18 — outline → brief → mapped features → working candidate → targeted refinement → approval → saved review → ZIP.

Template flow · My designs → browse → filter → inspect desktop and phone → name and create a copy → edit → review. Cancel before creation leaves all slots available. T41 supplies the shared registry.

W01 · Plan website → set scope and protected choices → describe desired actions → correct the page map → preview the plan → keep for this session or cancel. Leaving the editor clears it.

2026-12-29 · T22a. A wide project image enters a narrow card → the article track shrinks → the image keeps its crop and the project title and description wrap inside the article. No draft write occurs.

2026-12-29 · Select a project → Style this block → Project layout → Index row or Card. Change the current placement only. Use Undo to restore the previous presentation.

2026-12-29 · W02. A test client submits a W01 plan, request ID and exact saved revision → Worker resolves the included outline → local composer proposes layout and real links → validated visitor preview, typed changes and outcomes return to that client → creator may discard. A test-only separate project verifies Review and ZIP parity without changing the source. The editor still stops at Plan website until W03 connects the two steps.

2026-12-29 · Shared pipeline direction (D20–D22, proposed future steps). Creator arranges the sketch and describes features → either the in-web deterministic builder or (later, external MCP) creator's own agent returns a constrained proposal → Folio validates/composes and shows a private desktop/phone preview → creator can Discard (source untouched), request feedback/changes or Apply after a checkpoint and W01 protection recheck → edit the real website → Review → ZIP. W03 has no pre-Apply preview editing; after Apply, Undo/version history recover the prior version. External agents use Folio OAuth and never edit/apply/publish/mark checks/export; no consumer-plan login or token forwarding inside Folio. Post-M2 creator-owned cloud deployment is a separate optional creator-consented step for final reviewed static sites only, with least-privilege revocable credentials, immutable artifact, history/rollback, creator provider billing and no agent auto-publish. None of these future steps is currently queued or implemented; M1 ZIP and M2 Folio hosting order remain unchanged.

## 30 December 2026 · W03 and MCP-01

Plan website → Keep plan in this editor → Try website → compare original and proposal → inspect Phone → Discard, Revise brief or Apply with checkpoint → edit → save → Review → ZIP. Separately run npm run mcp:demo from app to inspect a synthetic selection. No external submission enters the editor yet.

### 30 December 2026 · Two local journeys

In studio, select a saved project list, choose Compact rows or Cards and try the layout. Compare the current and proposed layout on desktop and phone. Discard to keep the source or apply with a checkpoint, then save, review and export. An unchanged or protected list needs no commit.

In the [separate simulator](app/MCP-CLIENT.md), discover tools, inspect the sharing scope, prepare a versioned request from visible IDs, submit it and reopen the scoped receipt. Repeat the saved request unchanged after a lost response. Prepare again after changing the intent or source. No draft or visitor output changes. Stopping the launcher ends access.

## 30 December 2026 · D23 app genre

Genre flow under [D23](spec/14-decisions.md#d23--app-genre-and-visual-design-status) and [UI-11](spec/06-ui-design.md#ui-11--app-genre-and-design-status): the creator works inside a quiet studio workbench → templates and preview content carry atmosphere → the generated and exported portfolio delivers the loud result. Character stays in small brand or template touches; Data supports save, review and diagnostic feedback only. The studio chrome never inherits portfolio atmosphere or colors, and the loud portfolio never leaks into editor controls. The actual visual design is not yet decided and will be decided later; this flow records genre boundaries, not final styling.

30 December 2026 · The local client checks tool support at discovery and checks the returned page against the submission. Retry an interrupted request with the original file while its grant and head remain valid. Reinspect after either changes. A missing sized thumbnail keeps its frame and accessible description. Recheck desktop and phone before creating an export with the updated renderer.

2026-12-31 · Local OAuth. Preview synthetic Home → deny by default or explicitly authorize demo access → validate callback → exchange once → read via SDK or submit and reopen a private proposal → dispose. Restart after failure. No studio adoption or publication.
