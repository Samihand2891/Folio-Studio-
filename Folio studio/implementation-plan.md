# Folio Studio implementation plan

Read [state.md](state.md) first. It owns current assignments and evidence. This document owns ticket scope, prerequisites and acceptance. The [specification](spec/00-overview.md) owns behavior. A fresh session can take one ready ticket without relying on chat history.

[The core website builder](spec/15-website-builder.md) uses the visual editor as its input and the reviewed ZIP as its delivery mechanism. See [the proposed builder tickets](#website-builder) for the work between those steps.

## Delivery boundary

Build **M1 through the handoff to evaluation**. First prove a small website can survive editing, storage and download. Then expand composition and recovery. Each ticket includes its own implementation checks. Formal cross-feature evaluation, invitations and guided sessions are separate phases. M2 publication and rollback, external provider activation, live data, Hugo source exchange, billing and public signup stay out of this queue.

| Checkpoint | Demonstrable result | Evidence |
| --- | --- | --- |
| First run | A new developer can boot the project without touching the legacy editor. | T01 smoke and dependency checks |
| First complete site | Two isolated creators can each save, reopen, review and take away a two-page site. | T14 locally, T15 on authorized private staging |
| Expressive editor | Blank and Writing produce different sites, with predictable placement, independent copies and phone controls. | T24 plus its prerequisites |
| Recovery | Lost connection, conflicting saves, limits and bad layouts leave a way back. | T27 and T31 plus their prerequisites |
| Pre-evaluation handoff | A reproducible integrated build and safe fixtures are ready for a separate evaluator. | T32, then stop |
| Optional founder path | A legacy design can be compared and converted without overwriting the original. | L01–L04 and a separate B14 gate before use |

The order within a group is a suggested route. Finish one claimed outcome per session unless explicitly assigned more. Only the listed prerequisite tickets and explicit external conditions block a ticket. T02 and T03 establish the admission and project contracts. After T03, T04 and T05 can progress independently. T15 may wait for staging while local work continues. The L series never blocks T32. If a shared file is already claimed, coordinate or choose another ready ticket.

## Project structure and contracts

The current root [prototype](index.html) and its original browser storage are a recovery source. Leave them at the same path. Create the new application under `app/` in T01. Never serve the workspace root as static content. These proposed paths are implementation guidance, not existing files.

```text
app/
  src/
    pages/              Astro entry points and thin HTTP handlers
    studio/             React editor, command dispatch, IndexedDB and API client
    document/           Versioned data rules, editing commands and visitor projection
    renderer/           Shared semantic rendering, responsive styles and visitor behavior
    server/
      services/         Use cases and authorization
      storage/          Scoped D1 and R2 operations
  migrations/           Ordered, environment-specific application migrations
  tests/
    fixtures/           Synthetic A/B identities, v1 and v2 documents, private markers
    contracts/          Request, response and renderer examples
    browser/            Focused creator journeys
```

Keep four modules with small public entry points. Add behavior to the owning module as its ticket arrives. Avoid a repository-wide framework or empty classes per entity.

| Module | Small interface | Internals it owns |
| --- | --- | --- |
| Document | parse, apply command, derive visitor projection | Stable IDs, versioned schema, ordering, draft inclusion, copy/link rules and validation. No DOM, storage or provider clients. |
| Renderer | render page, enumerate site files, report layout issues | One set of semantic nodes, CSS and visitor behavior for Preview, Review and static output. Supply a media resolver. Exclude editor chrome and server bindings. |
| Studio | dispatch command, open design, flush pending work | Selection, history, keyboard, IndexedDB, connectivity and typed HTTP client. Only this module mounts editing controls. |
| Server | resolve session, manage revisions and media, prepare reviewed output | HTTP handler → service → scoped storage → D1/R2. Handlers parse requests and map errors. Services enforce policy and transactions. Storage hides SQL and object keys. |

**Example save path.** A heading edit goes through a document command and local transaction. The studio sends the document, expected revision and mutation ID to `PUT P/revisions`. The handler verifies identity and payload. The service checks membership and media, then storage stages bytes and conditionally advances the head. Only a matching acknowledgement changes the current generation to Cloud saved. A conflict keeps both copies. Here and below `P` means `/api/projects/:projectId` as defined in [ARC-05](spec/10-architecture.md#arc-05--api-contract).

**Boundary rule.** Backend tickets deliver one callable behavior from HTTP through business logic to persistence with a repeatable fixture. Frontend tickets deliver one action from visible controls through local state to an existing contract and observable result. Build and Ops tickets deliver a runnable environment outcome. No ticket owns both the browser UI and server implementation. Pure document or renderer changes travel with the feature that needs them. Reuse exported entry points and rerun the producer and consumer fixtures. Never loosen server validation to satisfy a UI. If a new endpoint or persistence change is needed, add a separate prerequisite ticket and ledger row before resuming.

T03 establishes the v2 envelope and the common node, layout, record and visibility contracts from [DAT-01](spec/08-data-and-sync.md#dat-01--what-a-save-contains). Support creation from Blank or a validated initial document for the later Writing flow. Every v2 document must distinguish included content, unadopted samples and private fields. T12 and T13 use the shared projection and renderer. Later blocks must extend these pure functions and include fixture checks for draft, review and ZIP compatibility. Never silently omit an unsupported visible node.

## How to execute a ticket

1. Follow [AGENTS.md](AGENTS.md) and claim the ticket in [state.md](state.md). Check predecessor evidence against actual files. Read the complete ticket and the common rules here. No prior conversation is required.
2. **Focus** lists exact chapters and requirement IDs to revisit after the full read. Use the [acceptance matrix](spec/12-testing-and-acceptance.md) for every B number. Each ticket also inherits [QA-01](spec/12-testing-and-acceptance.md#qa-01--test-setup-and-evidence) for evidence. B numbers identify later scenario coverage. They do not imply a full evaluation pass.
3. **Every frontend ticket** requires opening [UI design](spec/06-ui-design.md), [Editor.png](Editor.png), [PPT.png](PPT.png) and the additional references named in the ticket before coding. Compare the result in a browser with the relevant references. Record the images consulted, visible differences, keyboard behavior and desktop/phone screenshots or paths. The current specs govern conflicts. Do not execute saved reference scripts or embed reference authors' material.
4. Backend work includes authorization, invalid-input and failure checks in local Workers with synthetic D1/R2 data as applicable. Apply [security controls](spec/11-security-and-costs.md) throughout. Protect all new endpoints by default. Keep nonlocal deployment credentials outside the project. T15 and T32 require separately authorized staging access. No ticket grants permission to purchase, publish, contact testers or migrate real data.
5. Verify each acceptance statement. Use commands recorded by T01, update affected documentation and hand off through the ledger. A mocked endpoint can help development but cannot prove integration. Record anything still unverified. Never mark a ticket done solely because code exists.

## First working website

### T01

**Build · Boot a clean studio project**

**Prerequisites** — None.

**Focus** — [10-architecture](spec/10-architecture.md), [13-milestones](spec/13-milestones.md), [01-product-requirements](spec/01-product-requirements.md), [08-data-and-sync](spec/08-data-and-sync.md) · ARC-01, QA-01

Scaffold the Astro, TypeScript, React and Workers toolchain in `app/`. Use the module boundaries above. Capture a synthetic four-page v1 fixture matching the prototype export and a baseline checksum. Document install, local start, typecheck, test, build and local Worker smoke commands. Use the current official guides linked in ARC-01 to select compatible versions. No editor or service features. Establish the documented module entry points and record the exact command list in the ledger.

**Accept when** — A fresh locked install builds. A local-only smoke route returns a build identifier in the Workers runtime. An import-boundary test rejects a studio-to-storage import. The fixture parses with both captions and a private marker. Root index.html is byte-identical and absent from build output.

### T02

**Backend · Admit one invited creator**

**Prerequisites** — [T01](#t01).

**Focus** — [10-architecture](spec/10-architecture.md), [11-security-and-costs](spec/11-security-and-costs.md), [01-product-requirements](spec/01-product-requirements.md) · ARC-02, SEC-01, B01

Implement GET /api/session through verified identity, invitation binding and a D1 membership lookup. Provide explicit local-only A/B fixtures, admission and revocation procedure, host checks, anti-forgery guard and private cache policy.

**Accept when** — In local Workers an admitted identity receives only its workspace. Unknown, expired, revoked and wrong-host requests cannot read it. Revoke during a request and check again at commit. Nonlocal configuration rejects fixture identities.

### T03

**Backend · Create and reopen an empty design**

**Prerequisites** — [T02](#t02).

**Focus** — [08-data-and-sync](spec/08-data-and-sync.md), [10-architecture](spec/10-architecture.md), [11-security-and-costs](spec/11-security-and-costs.md), [04-components-and-templates](spec/04-components-and-templates.md) · DAT-01, ARC-03, B01

Implement POST and GET /api/projects and GET P. Introduce the v2 parser, Blank factory, immutable private body and indexed owner-scoped head. Include ordered pages, one home, sections, text, image, link and media references for the first path. Expose the tested schema and request fixtures. Accept a validated initial document for Writing under the same creation policy.

**Accept when** — Retrying creation returns one project. A sees a named empty Home after restart. B cannot list or fetch it. Invalid trees and failed body writes leave no visible project. No founder data enters the fixture.

### T04

**Frontend · Open Blank from a private workspace**

**Prerequisites** — [T03](#t03).

**Focus** — [01-product-requirements](spec/01-product-requirements.md), [02-editor-and-canvas](spec/02-editor-and-canvas.md), [06-ui-design](spec/06-ui-design.md), [08-data-and-sync](spec/08-data-and-sync.md) · UI-01, ED-01, B01

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Work.png](Work.png) for dialog and return context.

Use the session and project endpoints to open a new or existing design. Mount the desktop editor with page thumbnails, canvas, inspector and a first insertion target. Keep pending, empty, denied and failed states distinct.

**Accept when** — Using A, create and reopen one design. A failed list request offers retry without offering a false empty state. Signing out clears the visible project and switching to B shows no A thumbnail. Tab order reaches the blank canvas.

### T05

**Backend · Commit a draft exactly once**

**Prerequisites** — [T03](#t03).

**Focus** — [08-data-and-sync](spec/08-data-and-sync.md), [10-architecture](spec/10-architecture.md), [11-security-and-costs](spec/11-security-and-costs.md) · DAT-03, ARC-04, B08

Implement PUT P/revisions and history reads. Validate the snapshot and dependencies, stage the body and atomically advance the expected head with an actor-scoped mutation receipt. Include a fixture for stale base and altered replay.

**Accept when** — Two saves racing against one base yield one success and one conflict. Replay after a lost reply returns the same revision. Altered replay, foreign asset and interrupted storage write leave the head unchanged.

### T06

**Frontend · Type a heading and recover it locally**

**Prerequisites** — [T04](#t04).

**Focus** — [02-editor-and-canvas](spec/02-editor-and-canvas.md), [06-ui-design](spec/06-ui-design.md), [08-data-and-sync](spec/08-data-and-sync.md) · ED-03, ED-07, DAT-02, B07

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Work.png](Work.png) for dialog and return context.

Insert a heading on empty Home, type inline, select via Layers, undo and redo. Persist completed input with an ordered IndexedDB outbox partitioned by account, project and editing session. Implement the first semantic heading renderer and local save indicator.

**Accept when** — Reload after Local saved and recover the exact heading under A. A cancelled edit creates no history entry. Native typing shortcuts work. Storage failure identifies memory-only work. A session switch never offers A's copy to B.

### T07

**Frontend · Sync the newest edit to another browser**

**Prerequisites** — [T05](#t05), [T06](#t06).

**Focus** — [06-ui-design](spec/06-ui-design.md), [08-data-and-sync](spec/08-data-and-sync.md), [10-architecture](spec/10-architecture.md) · UI-04, DAT-03, B07

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Work.png](Work.png) for dialog and return context.

Connect the local outbox to revision writes. Coalesce edits, flush on Save progress or Ctrl/Cmd+S, keep one commit in flight and retain ambiguous receipts. Pause on expiry or conflict. Retry only for the same identity.

**Accept when** — A second browser sees the acknowledged heading. A late response cannot mark newer text Cloud saved. Disconnect, type, reconnect and replay the original request once. A login page response preserves the queued edit.

### T08

**Backend · Store and retrieve a private image**

**Prerequisites** — [T05](#t05).

**Focus** — [08-data-and-sync](spec/08-data-and-sync.md), [10-architecture](spec/10-architecture.md), [11-security-and-costs](spec/11-security-and-costs.md) · ARC-05, SEC-02, SEC-03, B11

Implement authenticated upload reservation, resumable parts, completion and scoped reads under /api/assets. Check actual image bytes, bounds, ownership and purpose. Produce orientation-correct display media without private metadata. Enforce quotas atomically.

**Accept when** — Resume an interrupted image without duplicate charging. A revision accepts only completed owned assets. Reject invalid or oversized media and cross-workspace access. Verify a reference-only asset cannot be bound as display media.

### T09

**Frontend · Add and replace a portrait safely**

**Prerequisites** — [T07](#t07), [T08](#t08).

**Focus** — [02-editor-and-canvas](spec/02-editor-and-canvas.md), [03-layout-and-responsiveness](spec/03-layout-and-responsiveness.md), [04-components-and-templates](spec/04-components-and-templates.md), [06-ui-design](spec/06-ui-design.md), [08-data-and-sync](spec/08-data-and-sync.md) · ED-03, DAT-02, B07

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [gallery example, pp. 1–2](design-inspirations/Demo1.pdf).

Add photo insertion, replacement, description or decorative status, pending preview and upload retry. Store the image and outbox locally before upload, then commit its verified ID. Render the same frame in the visitor renderer.

**Accept when** — Close after Local saved with the upload interrupted. Recover the bytes, retry and verify the image in a second browser. No Cloud saved until media and revision succeed. Cancel replacement and undo a successful replacement.

### T10

**Frontend · Build a two-page site with a return link**

**Prerequisites** — [T07](#t07).

**Focus** — [02-editor-and-canvas](spec/02-editor-and-canvas.md), [03-layout-and-responsiveness](spec/03-layout-and-responsiveness.md), [04-components-and-templates](spec/04-components-and-templates.md), [05-interactions-and-motion](spec/05-interactions-and-motion.md), [06-ui-design](spec/06-ui-design.md) · ED-01, ED-02, INT-03, B02

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Work.png](Work.png).

Create Work and a named section, edit navigation and add a button to it from Home. Add real page and section links, stable targets, page inclusion and heading focus. Render semantic links and a responsive stack in the shared renderer.

**Accept when** — Reopen and follow both directions in a draft view. Renaming a label preserves its address. A hidden menu entry is still reachable by link. Draft-only content is distinguished. Buttons select in edit mode and navigate in visitor mode.

### T11

**Frontend · Inspect a working draft on desktop and phone**

**Prerequisites** — [T09](#t09), [T10](#t10).

**Focus** — [02-editor-and-canvas](spec/02-editor-and-canvas.md), [03-layout-and-responsiveness](spec/03-layout-and-responsiveness.md), [05-interactions-and-motion](spec/05-interactions-and-motion.md), [06-ui-design](spec/06-ui-design.md) · LAY-01, INT-02, UI-05, B13

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Work.png](Work.png).

Add Draft preview using the shared renderer, device and custom width controls, Fit and zoom. Provide keyboard navigation and an accessible mobile menu. Keep preview controls outside the simulated page.

**Accept when** — At 390 and 1440 inspect unsynced text, media and links offline in the open editor. Escape closes the menu first, then restores page, selection, zoom and scroll. Visiting creates no revision. Resizing does not scale down the entire site.

### T12

**Backend · Freeze the visitor version for review**

**Prerequisites** — [T08](#t08), [T10](#t10).

**Focus** — [08-data-and-sync](spec/08-data-and-sync.md), [09-publishing-and-export](spec/09-publishing-and-export.md), [10-architecture](spec/10-architecture.md), [11-security-and-costs](spec/11-security-and-costs.md) · PUB-01, ARC-05, B09, B11

Implement POST P/reviews, GET P/reviews/:id and POST checks. Resolve a synced revision, allowlist visitor fields, assets and routes, pin renderer and digest, validate internal links and bind desktop and phone checks. Return typed issues and a private candidate.

**Accept when** — A two-page fixture produces a stable projection. Private markers, drafts and unused bytes are absent. Broken links identify their source. A changed head invalidates review. A failed device check prevents export, but a warning alone does not. B cannot read or confirm A's candidate.

### T13

**Backend · Produce a portable two-page ZIP**

**Prerequisites** — [T11](#t11), [T12](#t12).

**Focus** — [05-interactions-and-motion](spec/05-interactions-and-motion.md), [09-publishing-and-export](spec/09-publishing-and-export.md), [10-architecture](spec/10-architecture.md), [11-security-and-costs](spec/11-security-and-costs.md) · PUB-05, ARC-06, B10, B12

Implement website POST P/exports and GET P/exports/:id using the frozen candidate and shared renderer. Stream, validate and stage private archives, verify every relative link and digest, expire bytes and recheck access before download. Expose progress and cancellation.

**Accept when** — A fixture ZIP opens via file, HTTP root and nested path with images and working links. Missing checks, stale review, cancelled job, bad asset and revoked membership yield no downloadable partial. Repeated requests reuse the job. No handle, publication or secret appears.

### T14

**Frontend · Review and take the website home**

**Prerequisites** — [T11](#t11), [T13](#t13).

**Focus** — [03-layout-and-responsiveness](spec/03-layout-and-responsiveness.md), [06-ui-design](spec/06-ui-design.md), [09-publishing-and-export](spec/09-publishing-and-export.md), [10-architecture](spec/10-architecture.md) · UI-05, PUB-01, PUB-05, B10, B12

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Work.png](Work.png).

Connect Review to flush, candidate previews, confirmed device checks, progress, cancellation, retry and Download website ZIP. Show included pages, contact details, exclusions, preparation time and instructions for extracting and uploading files. Invalidate on local edits.

**Accept when** — Create a heading, portrait and second page with real services. Download and open the extracted site offline and under a subfolder. A new edit requires review again. No public URL or live badge appears. A second creator can repeat the path independently.

### T15

**Ops · Run the two-account path on private staging**

**Prerequisites** — [T14](#t14). Authorized private staging origin, bindings and access policy.

**Focus** — [10-architecture](spec/10-architecture.md), [11-security-and-costs](spec/11-security-and-costs.md), [12-testing-and-acceptance](spec/12-testing-and-acceptance.md), [13-milestones](spec/13-milestones.md) · ARC-07, SEC-01, QA-01

Prepare isolated staging bindings, migration and rollback instructions, Access policies, usage alerts and a synthetic two-account smoke procedure. Deploy only with a designated authorized account, origin and resources. Record any external blocker and continue independent local tickets.

**Accept when** — A hosted build identifier and redacted evidence show A and B each create, reopen and download separate two-page sites. Alternate hosts and revoked sessions fail closed. Record migration and rollback checks. Local simulation alone leaves this ticket blocked.

## Expand the visual editor

### T16

**Frontend · Restructure pages without breaking links**

**Prerequisites** — [T14](#t14).

**Focus** — [02-editor-and-canvas](spec/02-editor-and-canvas.md), [04-components-and-templates](spec/04-components-and-templates.md), [05-interactions-and-motion](spec/05-interactions-and-motion.md), [06-ui-design](spec/06-ui-design.md), [09-publishing-and-export](spec/09-publishing-and-export.md) · ED-01, ED-02, ED-06, B02

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Work.png](Work.png).

Implement reorder, rename, home reassignment, duplicate and delete, nested article paths, section movement across pages, slug collision repair and link impact preview. Include inline, email and HTTPS destinations. Resolve relative links through the same document functions as export.

**Accept when** — Move Projects to Home, delete Blog and add Photos. Internal links follow IDs. Copy remaps internal targets, retains external targets and starts private. Deleting the only home fails. Cancel and undo restore navigation, focus and targets.

### T17

**Frontend · Style text without losing structure**

**Prerequisites** — [T14](#t14).

**Focus** — [02-editor-and-canvas](spec/02-editor-and-canvas.md), [03-layout-and-responsiveness](spec/03-layout-and-responsiveness.md), [04-components-and-templates](spec/04-components-and-templates.md), [06-ui-design](spec/06-ui-design.md) · CMP-01, CMP-05, ED-05, B06

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [text-led example](design-inspirations/demo3.html) as inert markup.

Add paragraphs, lists, quotes, semantic headings, selected-word formatting and links. Apply site fonts, colors and spacing with per-item overrides and reset. Include corresponding typed document rules and shared rendering.

**Accept when** — Changing global typography preserves a local override. Reset follows the base again. Long pasted text wraps and moves the next section. Keyboard formatting and undo work. Reopen and compare the exported text and styles.

### T18

**Frontend · Drop a photo next to or above text**

**Prerequisites** — [T14](#t14).

**Focus** — [02-editor-and-canvas](spec/02-editor-and-canvas.md), [03-layout-and-responsiveness](spec/03-layout-and-responsiveness.md), [06-ui-design](spec/06-ui-design.md) · ED-04, LAY-03, B03

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [gallery example, pp. 1–2](design-inspirations/Demo1.pdf).

Implement insertion guides, stacking, side-by-side rows, gap and alignment controls, and equivalent Move to actions. Convert pointer to design coordinates at zoom. Give a reason for invalid placement.

**Accept when** — At 50% zoom place a portrait left, right, above and below by pointer and keyboard. Each drop matches the guide and takes one undo. A center drop cannot silently overlap. Escape, a locked target or a cycle changes nothing.

### T19

**Frontend · Arrange a responsive photo gallery**

**Prerequisites** — [T18](#t18).

**Focus** — [02-editor-and-canvas](spec/02-editor-and-canvas.md), [03-layout-and-responsiveness](spec/03-layout-and-responsiveness.md), [04-components-and-templates](spec/04-components-and-templates.md), [06-ui-design](spec/06-ui-design.md) · ED-05, LAY-03, B04, B13

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [gallery example, pp. 1–2](design-inspirations/Demo1.pdf).

Add grid placement, maximum columns and minimum card width, image resize, crop, focal point, mask and caption. Keep originals and reserve the image frame while loading.

**Accept when** — With two 280 px cards and a 24 px gap, show two columns at 584 inner px and one at 583. A slow image never covers subsequent text. Undo crop and check the same frame in a ZIP at phone size.

### T20

**Frontend · Compose a layered portrait**

**Prerequisites** — [T18](#t18).

**Focus** — [02-editor-and-canvas](spec/02-editor-and-canvas.md), [03-layout-and-responsiveness](spec/03-layout-and-responsiveness.md), [04-components-and-templates](spec/04-components-and-templates.md), [06-ui-design](spec/06-ui-design.md) · ED-06, LAY-04, B03, B04

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [portrait example, p. 4](design-inspirations/Demo1.pdf) and [Roles.png](Roles.png).

Add explicit Freeform group, shape and divider controls, nested Layers, locks, reading order, front and back, resize, nudge, duplicate and ungroup preview. Keep the group in page flow.

**Accept when** — Build four outlined circles with labels around a portrait. Select an obscured label through Layers. A lock covers descendants. Changing stacking preserves reading order. Undo ungroup restores all rectangles. Cancelled drags leave no history.

### T21

**Frontend · Preserve or repair a phone composition**

**Prerequisites** — [T19](#t19), [T20](#t20).

**Focus** — [02-editor-and-canvas](spec/02-editor-and-canvas.md), [03-layout-and-responsiveness](spec/03-layout-and-responsiveness.md), [05-interactions-and-motion](spec/05-interactions-and-motion.md), [06-ui-design](spec/06-ui-design.md) · LAY-02, LAY-04, B04, B13

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [portrait example, p. 4](design-inspirations/Demo1.pdf) and [Roles.png](Roles.png).

Offer Auto, Stack and Arrange with device-specific spacing, crop, type and geometry, scope labels and reset. Recompute fit after font, media, text and width changes. Bundle the same safe visitor fallback for static output.

**Accept when** — A fitting composition stays layered. Colliding labels stack with the portrait in reading order. Decorative outlines disappear only in the fallback. Phone changes survive desktop edits. Reset recomputes. Test 320 through 1440, slow loads and 200% zoom.

### T22

**Frontend · Copy work independently and link on demand**

**Prerequisites** — [T16](#t16), [T19](#t19).

**Focus** — [02-editor-and-canvas](spec/02-editor-and-canvas.md), [04-components-and-templates](spec/04-components-and-templates.md), [06-ui-design](spec/06-ui-design.md), [08-data-and-sync](spec/08-data-and-sync.md) · CMP-02, ED-06, B05

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Work.png](Work.png).

Add a basic work record and placement. Implement independent copy, Link content with comparison, Unlink, unused-record handling and delete impact. Keep crop, caption, layout and destination local.

**Accept when** — Edit a copied Home title without changing Work. Link and change both titles. Recrop just Home. Duplicate a linked item and verify independence. Unlink, undo, reopen and confirm the relationships and exported visible fields.

### T22a

**Renderer · Fit project images to their columns**. Needs T22. A creator places a wide image in a project on a phone or in a narrower grid. Read chapters 03, 04 and 06 plus Editor.png, PPT.png and Work.png. Check the shared visitor rendering at seven widths. The image, title and body must stay within the card, preserve the intended crop, allow text to wrap and avoid horizontal scrolling. W02 exposed this existing defect. The backend bumps the review renderer version separately in W02.

### T22b

**Frontend · Read projects as an index**. Needs T22a. Read chapters 03, 04, 06 and 15 plus Editor.png, PPT.png and Work.png. Support an optional placement-level project row in the existing v2 layout. Let an editor switch back to a card. Test the heading, thumbnail, summary and link at wide and narrow widths with and without an image. Preserve shared records, crop and independently styled placements, undo, reload and offline rendering. W02 can then request this layout with existing typed operations.

### T22c

**Renderer · Keep failed thumbnails in their frame**. Needs [T22b](#t22b). Follow [LAY-03](spec/03-layout-and-responsiveness.md#lay-03--flow-by-default) and [PUB-01](spec/09-publishing-and-export.md#pub-01--from-a-working-copy-to-reviewed-output). Use the same authored thumbnail proportions before and after a media load failure, with accessible alternative text. Verify the W05 index at 320 px from the extracted ZIP, retain fit and reading order with a long title, and rerun the seven-width project fit fixture. The renderer version must invalidate an older Review and require fresh device checks.

### T23

**Frontend · Start a writing site and add an entry**

**Prerequisites** — [T16](#t16), [T17](#t17).

**Focus** — [01-product-requirements](spec/01-product-requirements.md), [04-components-and-templates](spec/04-components-and-templates.md), [05-interactions-and-motion](spec/05-interactions-and-motion.md), [06-ui-design](spec/06-ui-design.md), [09-publishing-and-export](spec/09-publishing-and-export.md) · CMP-04, INT-03, B06

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [text-led example](design-inspirations/demo3.html) as inert markup.

Build an original Writing starter with editable intro, navigation, dated list and article pages or sections. Preview both widths. Instantiate a fresh document through the normal project creation contract. Flag samples until adopted.

**Accept when** — Replace samples, add two entries, rename Writing and follow a nested article and back from extracted HTML with scripts disabled. Excluded entries leave no dangling links. Creating another starter never changes the first draft.

### T24

**Frontend · Repair confirmed breakage in Review**

**Prerequisites** — [T14](#t14), [T21](#t21), [T22](#t22), [T23](#t23).

**Focus** — [03-layout-and-responsiveness](spec/03-layout-and-responsiveness.md), [05-interactions-and-motion](spec/05-interactions-and-motion.md), [06-ui-design](spec/06-ui-design.md), [09-publishing-and-export](spec/09-publishing-and-export.md) · LAY-05, UI-03, PUB-01, B09, B13

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [portrait example, p. 4](design-inspirations/Demo1.pdf) and [Roles.png](Roles.png).

Combine server issues with measured clipping and unreachable-action checks on rendered pages. Show severity and Fix by page, size and node. Recheck repaired candidates. Preserve design intent and allow warnings.

**Accept when** — A broken link and clipped phone heading prevent website download. Fix jumps to the exact object. Intentional decorative overlap and an unverified external destination warn only. Check all seven QA widths and agreement between Review and exported files.

## Recovery and trial readiness

### T25

**Backend · Checkpoint and restore a design or one page**

**Prerequisites** — [T05](#t05), [T08](#t08).

**Focus** — [08-data-and-sync](spec/08-data-and-sync.md), [10-architecture](spec/10-architecture.md), [11-security-and-costs](spec/11-security-and-costs.md) · DAT-04, ARC-04, B08

Implement named checkpoints, retained snapshot reads, comparison data and restore with expected head. Protect the prior head and clone conflicting linked dependencies during page restore. Add retention and delayed orphan cleanup with dependency recheck.

**Accept when** — Restore yesterday's Home while retaining today's Work and its media. Repeating the request creates one revision. A stale restore fails without side effects. Cleanup skips pinned, pending and newly reused assets.

### T26

**Frontend · Resolve competing edits without losing either copy**

**Prerequisites** — [T07](#t07), [T25](#t25).

**Focus** — [06-ui-design](spec/06-ui-design.md), [08-data-and-sync](spec/08-data-and-sync.md), [10-architecture](spec/10-architecture.md) · UI-04, DAT-03, B07, B08

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Work.png](Work.png) for dialog and return context.

Compare the pending branch and cloud head across tabs or devices. Offer Keep both, Use cloud after backup and Use my version after a checkpoint. Handle a second conflict and quota exhaustion. Recheck identity on return. Provide a local emergency copy before any branch can be discarded. T29 reuses this action.

**Accept when** — Race offline Home and online Work edits in one account. Both survive reconnect. A second race reopens comparison. Full quota preserves local recovery and disables destructive shortcuts. Switching identity never resumes the wrong queue.

### T27

**Frontend · Return to a previous page safely**

**Prerequisites** — [T22](#t22), [T25](#t25).

**Focus** — [02-editor-and-canvas](spec/02-editor-and-canvas.md), [04-components-and-templates](spec/04-components-and-templates.md), [06-ui-design](spec/06-ui-design.md), [08-data-and-sync](spec/08-data-and-sync.md) · ED-07, DAT-04, B08

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Work.png](Work.png).

Surface history, checkpoint naming, storage use, restore preview, dependency conflicts and confirmation. Reuse the save queue and keep restores undoable. Warn about changed links and retained assets.

**Accept when** — Preview and cancel without writing. Restore only Home, including a linked sample, and confirm Work is untouched. Undo, reload and compare. No restore changes a previously downloaded site.

### T28

**Backend · Round-trip a private v2 backup**

**Prerequisites** — [T08](#t08), [T22](#t22), [T23](#t23).

**Focus** — [08-data-and-sync](spec/08-data-and-sync.md), [09-publishing-and-export](spec/09-publishing-and-export.md), [10-architecture](spec/10-architecture.md), [11-security-and-costs](spec/11-security-and-costs.md) · DAT-01, PUB-05, SEC-03, B11

Add private backup export plus staged v2 import, inspection, confirmation and cancellation. Support explicit private attachment inclusion and oversized segmented manifests. Validate ownership, bytes and graphs, remap storage identities and commit into a new design.

**Accept when** — A round trip retains copied and linked records and phone overrides. No account identity or live pointer transfers. Tampered, oversized or missing parts and cancellation expose no partial design. Retry returns one imported copy.

### T29

**Frontend · Back up a broken or offline draft and reopen it**

**Prerequisites** — [T24](#t24), [T26](#t26), [T28](#t28).

**Focus** — [06-ui-design](spec/06-ui-design.md), [08-data-and-sync](spec/08-data-and-sync.md), [09-publishing-and-export](spec/09-publishing-and-export.md), [11-security-and-costs](spec/11-security-and-costs.md) · UI-04, PUB-05, B07, B09, B11

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Work.png](Work.png) for dialog and return context.

Separate Export backup from website ZIP. Let the creator inspect private inclusions, choose segmented files when needed and take a local emergency copy without cloud review. Add a v2 restore preview and confirmation.

**Accept when** — Back up with a clipped heading, while offline and after a failed upload. Identify missing files on an incomplete copy. Reimport a complete copy under another authorized identity with consent. Confirm no overwrite, automatic deployment or attachment leak.

### T30

**Backend · Keep a workspace usable at its storage limit**

**Prerequisites** — [T13](#t13), [T25](#t25), [T28](#t28).

**Focus** — [08-data-and-sync](spec/08-data-and-sync.md), [10-architecture](spec/10-architecture.md), [11-security-and-costs](spec/11-security-and-costs.md) · SEC-03, SEC-04, DAT-04, B11, B12

Expose scoped usage and pin information. Reclaim expired downloads, abandoned reservations and eligible objects with a final ownership and reference check. Provide a verified closure operation with immediate revocation, delayed removal and minimal audit events. Use synthetic accounts only.

**Accept when** — Race uploads for the last allowance. One fails safely. A full account can still stream a backup. Closing a fixture workspace stops its jobs and denies downloads, with delayed cleanup tested using a controlled clock. No other workspace or retained asset is affected.

### T31

**Frontend · Recover from quota and report a failed save**

**Prerequisites** — [T29](#t29), [T30](#t30).

**Focus** — [01-product-requirements](spec/01-product-requirements.md), [06-ui-design](spec/06-ui-design.md), [08-data-and-sync](spec/08-data-and-sync.md), [11-security-and-costs](spec/11-security-and-costs.md) · PR-11, UI-04, SEC-04, B07

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Work.png](Work.png) for dialog and return context.

Show usage, actionable limits, retained objects, backup and safe cleanup choices. Offer reviewed, copyable support details with request ID. Separate any workspace closure action behind fresh verification and explicit confirmation.

**Accept when** — At quota explain the failed operation and preserve pending work. Backup remains reachable. Diagnostic output contains no content, paths, credentials or filenames. Cancel closure and confirm the workspace still opens. Test confirmed closure only on a disposable fixture.

### T32

**Ops · Hand off a reproducible private beta build**

**Prerequisites** — [T15](#t15), [T27](#t27), [T31](#t31), [T40](#t40). Authorized staging access for the integrated build.

**Focus** — [10-architecture](spec/10-architecture.md), [11-security-and-costs](spec/11-security-and-costs.md), [12-testing-and-acceptance](spec/12-testing-and-acceptance.md), [13-milestones](spec/13-milestones.md) · ARC-07, QA-01, SEC-04

Rebuild the integrated candidate from the lockfile. Apply migrations to an isolated copy and rehearse deployment rollback without rewriting user documents. Prepare the authorized private staging build, support instructions, resettable synthetic fixtures and evidence index. No invitations or guided sessions.

**Accept when** — A second operator can reproduce the build and restore the staging fixture using documented commands. Identify the deployed build, bindings by alias, access checks, latest ZIP smoke evidence and remaining gaps. Public routes and deferred integrations stay off. Hand off for evaluation without marking the evaluation passed.

## Founder compatibility only

### L01

**Backend · Preview a legacy file without altering it**

**Prerequisites** — [T28](#t28). Founder compatibility work explicitly in scope. Use synthetic data.

**Focus** — [01-product-requirements](spec/01-product-requirements.md), [04-components-and-templates](spec/04-components-and-templates.md), [08-data-and-sync](spec/08-data-and-sync.md), [10-architecture](spec/10-architecture.md), [11-security-and-costs](spec/11-security-and-costs.md) · PR-12, DAT-05, B14

Extend import inspection for v1. Keep original bytes private and use repeatable ID mappings. Convert ordinary layouts and flag ambiguous geometry, unsupported fields and invalid links. Map both image slots, notes, references, article content, activity, roles and mascot. Keep the capability gated.

**Accept when** — A four-page sample produces a field and asset inventory with warnings. Duplicate, malformed and interrupted imports leave current drafts unchanged. Explicit confirmation creates one separate private copy with the original source retained.

### L02

**Frontend · Render the founder's reading and work layouts**

**Prerequisites** — [T23](#t23), [T22](#t22). Founder compatibility work explicitly in scope. Use synthetic data.

**Focus** — [01-product-requirements](spec/01-product-requirements.md), [04-components-and-templates](spec/04-components-and-templates.md), [05-interactions-and-motion](spec/05-interactions-and-motion.md), [06-ui-design](spec/06-ui-design.md) · CMP-03, INT-03, INT-06, B14

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Work.png](Work.png).

Use synthetic converted records to support inline articles, project dialogs, results, two captioned images and the unavailable navigation label. Keep this compatibility path out of new starters.

**Accept when** — A long post expands without overlap. Escape returns from project details to the triggering card at the same scroll position. Both captions survive export. No interaction creates a draft revision.

### L03

**Frontend · Preserve the founder's activity, roles and mascot**

**Prerequisites** — [T21](#t21), [L02](#l02). Founder compatibility work explicitly in scope. Use synthetic data.

**Focus** — [01-product-requirements](spec/01-product-requirements.md), [04-components-and-templates](spec/04-components-and-templates.md), [05-interactions-and-motion](spec/05-interactions-and-motion.md), [06-ui-design](spec/06-ui-design.md) · INT-04, INT-05, INT-06, B14

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Roles.png](Roles.png), [Headphones.png](Headphones.png), [GitHub-panel.png](GitHub-panel.png) and [Work.png](Work.png).

Render imported counts or screenshot, green calendar, skill chips, branching roles and the existing headphone cat. Keep motion paused in edit mode. Support reduced motion and visitor pause with no external calls.

**Accept when** — Gaps remain unknown, labels stay legible and no Skyline appears. Role hierarchy survives a narrow layout. Roam, Stay and Off persist. Keyboard and reduced-motion tests pass without duplicate loops across navigation.

### L04

**Frontend · Compare an original local portfolio with its conversion**

**Prerequisites** — [L01](#l01), [L03](#l03), [T29](#t29). Founder compatibility work explicitly in scope. Use synthetic data.

**Focus** — [01-product-requirements](spec/01-product-requirements.md), [03-layout-and-responsiveness](spec/03-layout-and-responsiveness.md), [06-ui-design](spec/06-ui-design.md), [08-data-and-sync](spec/08-data-and-sync.md), [09-publishing-and-export](spec/09-publishing-and-export.md) · PR-12, DAT-05, B14

**Visual references** — [06](spec/06-ui-design.md), [Editor](Editor.png), [PPT](PPT.png) and [Roles.png](Roles.png), [Headphones.png](Headphones.png), [GitHub-panel.png](GitHub-panel.png) and [Work.png](Work.png).

Add the gated v1 chooser, original-origin read-only recovery instructions or picker, 960 px comparison, phone preview, warnings and private attachment handling. Support cancel, resume and explicit import. Keep the entry hidden from testers pending B14.

**Accept when** — On a synthetic original origin, compare candidates without touching existing keys. Cancel and retry. Compare pages, asset digests, links and private markers after backup and reimport. Only offer the real migration after separate B14 evidence and creator choice.

## Evaluation handoff

T32 closes the main implementation queue only when every prerequisite has verified evidence. Give the evaluator the build ID, exact setup and reset commands, fixture aliases, staging access procedure, known limitations and redacted proof. Keep [chapter 12](spec/12-testing-and-acceptance.md) authoritative for B01–B13. Run B14 separately before enabling legacy migration. Guided sessions follow technical clearance and separate scheduling. Do not start M2 from an implementation completion flag.

| Later scenario | Primary implementation evidence |
| --- | --- |
| B01 workspace isolation | T02–T04, T15 |
| B02 restructure pages | T10, T16 |
| B03 placement | T18, T20 |
| B04 responsive composition | T19–T21 |
| B05 independent copies | T22 |
| B06 Writing | T17, T23 |
| B07 recovery | T06–T09, T29, T31 |
| B08 conflicts and restore | T05, T25–T27 |
| B09 review and repair | T12, T24, T29 |
| B10 portable website | T11–T15, T23 |
| B11 privacy and bounds | T02, T08, T12–T13, T28, T30 |
| B12 stale or interrupted output | T12–T14, T30 |
| B13 device and keyboard access | T11, T18–T21, T24 |
| B14 legacy migration | L01–L04, T28–T29 |

## Local development access

### T33

**Backend · Enter a synthetic workspace locally**

**Prerequisites** — [T02](#t02). **Focus** — [10](spec/10-architecture.md) ARC-02 and [11](spec/11-security-and-costs.md) SEC-01.

An unconfigured browser reaching / in explicitly enabled development with no local session can reach a local fixture picker at /local. Restrict it to the exact loopback origin. Verify the API still fails closed. No hosted bypass or active invitation is granted by the picker.

**Accept when** — Missing local cookie on / redirects to /local. The API still returns 401. An unrecognized origin cannot reach the picker. Disabled fixtures and production builds deny the bypass.

### T34

**Frontend · Choose a local fixture without editing cookies**

**Prerequisites** — [T33](#t33). **Focus** — [06](spec/06-ui-design.md) UI-01 and [10](spec/10-architecture.md) ARC-02. **Visual references** — [Editor](Editor.png), [PPT](PPT.png) and [Work](Work.png).

Offer two keyboard-accessible local identities without showing data from either. Mark them explicitly as synthetic. Set the existing fixture cookie, then return to /. No invitation, hosted login or signup behavior.

**Accept when** — A new local browser can choose A or B, verify that session through the existing API and switch after clearing the cookie. Capture phone and desktop. The picker must not appear on a protected deployment.

### T35

**Backend · Reopen a verified invitation safely**

**Prerequisites** — [T02](#t02). **Focus** — [10](spec/10-architecture.md) ARC-02 and [11](spec/11-security-and-costs.md) SEC-01.

Check the signed Access assertion path using synthetic credentials and the existing verification library. Stop rewriting the membership on every visit. Bind once when pending, preserve issuer/subject binding thereafter, deny a different subject even with the same invited email. Keep membership rechecks for all writes.

**Accept when** — Verify signed, expired, wrong audience, wrong issuer and missing subject examples locally. Revisit a bound account in Workers without an UPDATE. Suspend during first binding and confirm denial. Preserve the external T15 identity gate.

### T36

**Frontend · Recognize a saved design on return**

**Prerequisites** — [T04](#t04). **Focus** — [06](spec/06-ui-design.md) UI-01 and [08](spec/08-data-and-sync.md) DAT-01. **Visual references** — [Editor](Editor.png), [PPT](PPT.png) and [Work](Work.png).

Use the existing private head endpoint to draw a lightweight Home thumbnail for each saved card. Keep design titles, timestamps and open controls usable if an individual preview fails. Include no notes or private references, no external requests and no cross-account cache.

**Accept when** — Distinguish populated and blank designs, verify fallback after a failed head request, confirm keyboard opening and removal on sign-out, inspect desktop and phone screenshots in Chromium.

### T37

**Backend · Protect the authenticated editor response**

**Prerequisites** — [T04](#t04). **Focus** — [10](spec/10-architecture.md) ARC-02 and [11](spec/11-security-and-costs.md) SEC-02.

Enforce a response policy for authenticated studio HTML and API failures. Limit scripts to bundled code and explicitly authorized framework bootstrapping. Deny external framing, remote media and document base replacement. Preserve Astro development and same-origin media.

**Accept when** — An admitted account can open the editor in Chromium, unapproved script and external media remain blocked, no personal response is cached, denied API responses have the same defensive headers. Exercise a production build locally without introducing a production identity bypass.

### T38

**Frontend · Keep a private note with a selected item**

**Prerequisites** — [T06](#t06). **Focus** — [02](spec/02-editor-and-canvas.md) ED-07, [06](spec/06-ui-design.md) UI-03 and [08](spec/08-data-and-sync.md) DAT-01. **Visual references** — [Editor](Editor.png), [PPT](PPT.png) and [Work](Work.png).

Record an inert private note for a page or selected object using the existing editor command and recovery flow. Show its target. Keep public text, cards and canvas unchanged. This ticket covers plain text only.

**Accept when** — Input survives reload, undo restores prior content, cancellation keeps history intact, switching objects shows the right note, and markup is inert. Check desktop, narrow layout and keyboard behavior. Recheck visitor exclusion in T12.

### T39

**Frontend · Recover a ZIP that finishes during cancellation**

**Prerequisites** — [T14](#t14). **Focus** — [06](spec/06-ui-design.md) UI-05 and [09](spec/09-publishing-and-export.md) PUB-05. **Visual references** — [Editor](Editor.png), [PPT](PPT.png) and [Work](Work.png).

A request to cancel may follow successful packaging. In that case, reload the existing job and show the verified download. Reserve invalidation for stale review and check failures. Keep the creator in the same Review.

**Accept when** — Delay the polled completion, click Cancel with the real Worker already ready, and download the same validated job. Failures still provide a retry and foreign jobs remain scoped.

## Studio appearance

### T40

**Frontend · Use dark mode while designing**. Needs T04, T11 and T14. Read [UI-06](spec/06-ui-design.md), [B13](spec/12-testing-and-acceptance.md), Editor.png, PPT.png and Work.png. Offer System, Light and Dark in the studio, persist locally and verify workspace, editor, dialogs and visitor preview isolation across reload and narrow screens.

## Website builder

D18 and D20–D22 establish this product direction. These proposed tickets are independent of the manual beta count. Use [WEB-01 through WEB-07](spec/15-website-builder.md) and [B15/B17](spec/12-testing-and-acceptance.md) throughout. The canvas is a simplified arrangement and feature-intent sketch, not the hosted website. Both the in-web builder and a future external MCP agent feed the same constrained-proposal → validation/composition → private preview → creator Discard/feedback or checkpointed Apply pipeline; agents never edit, apply, publish, mark checks or export. Frontend work requires the [studio design](spec/06-ui-design.md), Editor.png, PPT.png and Work.png. Record the generation method with each result. The owner requested the local MCP client and W03 on 30 December. See [MCP-01](#mcp-01) for the first connection and [MCP.md](MCP.md) for subsequent slices. The post-M2 creator-owned cloud deployment adapters under D22 are separate, optional and unscheduled.

### W01

**Frontend · Describe a site from an outline**. Needs T16, T22 and T40. Read chapters 01, 02 and 15. Capture a private brief and protected choices against the open design. Show a proposed map of projects and destinations. Verify a creator can correct a route assumption, revise the brief and cancel without changing the draft. Use a labeled synthetic plan for interface checks.

### W02

**Backend · Build an editorial portfolio candidate**. Needs W01, T12 and T28. Read chapters 07, 08, 10, 11 and 15. Resolve the authorized saved outline and bound brief, produce typed changes and per-feature outcomes, and validate a working lead project and detail routes. Exercise missing inputs, unsupported requests, stale revisions, foreign IDs and cancellation. Require evidence on unseen briefs before claiming generation. External processing requires provider, privacy and spending decisions. The [local contract and reproduction steps](app/WEBSITE-API.md) define the input, response and W03 boundary. Verify the shared project width and index row fixes in T22a and T22b alongside the candidate ZIPs.

### W03

**Frontend · Try and adopt a working site**. Needs W02, T24 and T27. Read chapters 03–06, 08, 09, 10, 11, 12 and 15. Compare the local W02 proposal with the outline and current draft, follow each detail link and return, inspect desktop and phone composition, then Discard, request revisions/feedback or Apply after a recoverable checkpoint. Recheck the exact server head, current local draft and W01 open-editor protections against current editor state before Apply; if checkpoint or checks fail, preserve the proposal and source for retry. Successful Apply is one undoable validated edit that preserves omitted private/excluded content, invalidates old review and leaves live releases untouched; Undo/version history recover. W03 adds no direct editing of the preview before Apply and no agent apply/publish/check/export path. Prove the checkpoint survives, reopen and review the accepted site, and that the reviewed ZIP matches the accepted interactions (B17 local portion; B15 design assessment remains separate).

### W04

**Backend · Refine a selected section**. Needs W02. Read chapters 07, 08, 10, 11 and 15. Regenerate or refine the project list against an accepted revision while keeping the header locked; keep this later targeted refinement distinct from W03's Apply-then-edit path. Reject changes outside scope and replay against stale or foreign sources. Show the exact affected IDs. Agent-proposed refinements remain constrained proposals requiring creator approval under D20.

### W05

**Frontend · Refine and compare two designs**. Needs W03 and W04. Read chapters 03, 06, 12 and 15. Request a denser project list, keep the approved header, inspect differences, apply or discard, and run the two-brief B15 journey through extracted ZIPs. Record independent visual feedback and every unresolved feature.

## Template catalog

### T41

Document · Needs T23. Read chapters 04, 08, 12. Extend starter identity and provide a typed registry for independent document factories. Accept when older v2 designs parse, duplicate IDs fail, fresh copies isolate edits and the normal creation endpoint accepts catalog designs.

### T42

Document · Needs T23. Read chapters 03–05, 12, Editor.png, PPT.png and Work.png. Research public portfolios and create original editable portfolio starters using the T41 interface. Verify distinct structures, navigable links, fresh IDs, synthetic sample isolation and valid phone defaults.

### T43

Frontend · Needs T23, T40. Read chapters 04, 06, 12, Editor.png, PPT.png and Work.png. Make a searchable visual catalog with phone and desktop previews. Accept when cancelling leaves the workspace intact, choosing creates an editable copy, and Blank and Writing remain accessible. Verify with production catalog content before completion.


## Local agent connection

### MCP-01

**Backend and protocol client · Inspect a shared design over loopback**. Needs T02 and T03. Run alongside W03. Read [MCP review](MCP-review.md), [tool contract](MCP.md#5-mcp-tool-contract), chapters 07, 08, 10–12 and 15. Expose four read tools on an isolated Worker. Supply a runnable SDK client and disposable fixture grants. Check protocol discovery, read scope, grant expiry and revocation, stale heads, linked records, omitted fields, limits and refusal outside development. Show how to inspect the actual selected design from the client. Pass the local read subset of MCP-A01, A02, A04, A05, A12, A13 and A15 without changing a design, calling a provider or registering hosted clients. W03 independently proves creator adoption. Later proposal submission, OAuth and hosted verification have their own gates.

### MCP-02

**Backend · Hand off a private proposal without editing the draft**. Needs MCP-01, W02, W03, T12, T25 and T28. Read [MCP review](MCP-review.md), [MCP contract](MCP.md#5-mcp-tool-contract), chapters 07, 08, 10–12 and 15. Keep loopback read-only by default. An explicit synthetic write grant can submit typed layout choices for a selected page on an exact saved head. Validate the full grant, scope and protections, invoke the shared deterministic composer, store the proposal privately and return only a bounded receipt. Verify MCP-A04, A06–A08, A10, A12, A15 and A16 in the isolated Worker, including conflicting retries, quota, expiry, cleanup and revocation. Do not change drafts, approvals, reviews or exports or permit model calls. Studio adoption of external proposals, hosted access and OAuth remain separate.

### MCP-02C

**Protocol client · Submit and reopen a synthetic proposal**. Needs MCP-01. Coordinate the private proposal input and output with MCP-02. Read [MCP.md](MCP.md) sections 5 and 11, [MCP-review.md](MCP-review.md), and chapters 08, 10–12 and 15. Preserve default read-only behavior. A developer explicitly enables an isolated proposal grant and can prepare a bounded request from visible IDs, submit it, retry with the same mutation ID and read the receipt. Support a one-command local example. Reject malformed or oversized input and handle a missing grant without exposing data. Verify against the MCP-02 Worker before marking Done. Neither client nor server can approve, edit, export, deploy or spend on behalf of the creator.

### MCP-03

**Backend · Authorize a selected design through local Folio OAuth**. Needs MCP-01, MCP-02, T35 and T37. Follow [MCP.md](MCP.md#4-mcp-protocol-oauth-and-scopes), MCP-A03, [MCP-review.md](MCP-review.md), ARC-02, SEC-05 and B17. Run a dedicated resource and authorization Worker and a separately isolated studio consent backend with synthetic verified identities. Publish protected-resource and issuer metadata, pre-register local public clients and exact redirect URIs, show the scoped projection before explicit approval, and bind one-time S256 exchange and rotating refresh to the exact resource and grant. Refresh requires both a client request and creator approval. List and revoke connections within the verified workspace.

**Accept when** — Local Workers prove metadata, host isolation, denied and foreign consent, code exchange with one concurrent winner, wrong verifier/client/redirect/audience, stale and expired identities and grants, expiry, refresh reuse revocation, scoped reads and opt-in proposal tools. Regress MCP-01/02/02C. App design, MCP-05, third-party client verification and hosted integration are separate.

### MCP-03C

**Protocol client · Use a disposable OAuth connection**. Needs MCP-02C and the MCP-03 local HTTPS contract. Read MCP-03 references, the client guide and the Worker test. Preview synthetic A’s selection before explicit fixture approval, use S256 and validate metadata, state, issuer, redirect, token lifetime and scopes. Reuse the existing SDK commands. Read by default. Require explicit proposal choice. Reject altered callbacks, expanded tokens and foreign endpoints, keep credentials out of output and discard the sandbox on exit. Verify read and reopened proposal journeys, denial, unchanged draft and existing client regressions. Hosted integrations stay separate.
