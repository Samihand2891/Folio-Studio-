# W02 · Private portfolio candidates

The studio Worker accepts an authenticated `POST /api/projects/{projectId}/candidates`. A candidate is an in-memory suggestion. The call does not save a revision, register a background task, create a Review, export or publish. **Plan website** edits a private session-only plan in the browser. **Try website** (W03) requests, compares and explicitly adopts a proposal after a recoverable checkpoint.

## Call contract

Use the normal studio session, exact studio Origin, `X-Folio-CSRF`, `Content-Type: application/json` and a cancellation signal. Resolve the open project's current saved revision first. Use the [plan schema](src/document/websitePlan.ts) to capture the outline. This example assumes the saved design actually contains an included project named Orchard.

```ts
const plan = initialPlan(saved.document)
plan.brief = 'Lead with Orchard. Create shareable project pages with a way back.'
plan.audience = 'Design hiring teams'
plan.action = 'Open each project'
plan.protected = ['palette']
const body = {
  baseRevisionId: saved.revisionId,
  requestId: crypto.randomUUID(),
  plan
}
```

The two outer IDs must be UUIDs. The URL selects the project. Session admission selects the actor and workspace. No documents, patches, credentials, identity overrides or provider configuration are accepted in the body. The JSON limit is 512 KiB. The plan object is strict.

| Field | Constraints and use |
| --- | --- |
| `version` | Exactly 1. |
| `brief` | Required, trimmed, 1–8,000 characters. The interpreter limits the combined request and action to 128 instruction fragments. |
| `audience`, `action` | Required strings, 0–300 characters each. Audience participates in binding. The action also participates in interpretation. |
| `scope` | `site` or an included page or node ID on this revision. Whole-site generation alone can adjust the theme. |
| `protected` | Up to 2,002 unique choices. Use `palette`, `phone` or an existing object ID. Explicit locks still apply. |
| `routes` | Up to 2,030 rows from this scoped outline with unique IDs. Each carries an ID, title of 1–150 characters, kind and destination of at most 240 characters. Kinds are `route`, `section` and `repeat`. |

The W01 map includes planning information about excluded items. Unchanged excluded rows give no permission to generate from them. Omit a project from the map to omit it from generation. This leaves its existing placement in the draft. A new unbound W01 row needs a corresponding saved item or removal before generation. Changing planning labels does not authorize changing visitor copy. A corrected project route, for example `/work/orchard/`, is an explicit public path proposal. Confirm private instructions separately from those path values. A typed path in the brief alone does not control routing.

## Response and use

See [WebsiteCandidate and WebsiteChange](src/document/candidate.ts) and [the service](src/server/services/website/index.ts). A successful request returns HTTP 200 with a private, no-store response. Treat the entire envelope as studio-only.

- `version: 1`, `engine: "local-editorial-v1"`, `projectId`, `baseRevisionId`, `requestId`, `planDigest` and `candidateId` identify the proposal. The digest covers the parsed plan. Candidate identity includes the engine, session issuer and actor, workspace, project, revision, request and plan digest. These digests are identifiers, never credentials. An unchanged retry is deterministic for the same implementation and saved source. Use a fresh request ID for a new intent.
- `changes` contains only setTheme, addPage, addNode and updateNode. Node edits are limited to layout, children, style or a previously empty project link. The service generates these operations, applies them on a copy and validates the entire v2 design. The API has no operation submission mode. The shared replay helper alone is insufficient to authorize outside proposals.
- `affected` contains a theme flag, affected visitor page IDs and directly added or updated node IDs. Reordering a parent affects its child list. A global theme operation counts every included page. Records and assets are never rewritten.
- `document` is a projected visitor design for the shared renderer. `media` contains approved display IDs, `routes` maps included page IDs to portable files, and `issues` contains structural blockers and warnings. Never save the projection over a private draft. To reconstruct an editable result in a controlled test, replay `materializeCandidate(saved.document, proposal.changes)` with the original revision.
- `outcomes` identifies layout, lead, detail, return, destination, contact, service or request results. A result carries a status, message and relevant target, page, section or zero-based instruction index. `ready` describes a supported action available to try. `needs-input` points to a conflict or missing item. `unavailable` leaves unsupported behavior unimplemented. The response can contain useful working routes even when `complete` is false.
- `complete` requires a nonempty set of ready outcomes and zero structural blockers. It covers what the local interpreter recognized. It does not certify comprehension, visual quality, external service availability, passing device checks or approval to download.

Discard late responses after a local edit, scope or plan change, switch of identity or design, cancellation or superseding request. A future Apply action must independently check local state and server head, retain a recoverable checkpoint and save through the conflict-aware path. A candidate never authorizes a write by possession of its ID.

## Failures

| Response | Recovery |
| --- | --- |
| 401 / 403 | Sign in again or check admission, origin and request proof. |
| 404 | Select a design accessible to this workspace. |
| 409 candidate-stale | Reconcile unsaved edits and regenerate from the latest saved revision. |
| 409 candidate-cancelled, client abort or connection loss | Drop the late result. Retry only if still wanted. No job or staged candidate needs deletion. |
| 413 | Reduce the request body. |
| 422 candidate-input, candidate-map or candidate-instructions | Refresh the scoped outline, remove unknown rows, repair paths or simplify the brief. |
| 422 candidate-limit, candidate-invalid or asset | Reduce object count, nesting or size, or finish uploading the included media. A page limit can instead return an incomplete proposal without a dangling link. |
| 503 | Keep the working copy and retry on the same base if current. |

## Reproduce locally

From `app/`, with installed dependencies, run the first group in isolation. For the HTTP journeys, use a local Worker with the development fixtures and current local migrations. Run them sequentially. The project fixture uses disposable C. The plan and website journeys each reserve disposable R, decline an occupied identity and release the temporary membership on exit. Never reseed a shared workspace to make room.

```sh
export PATH="$PWD/node_modules/.bin:$PATH"
npm test
tsx tests/workers/website.ts
tsx tests/browser/work-fit.ts
node tests/browser/work.mjs
node tests/browser/brief.mjs
tsx tests/browser/website.ts
```

The [integration journey](tests/browser/website.ts) supplies original geometric test prints as uploaded creator content. It saves each replay in a separate synthetic project, calls the existing Review and export APIs with test device confirmations, downloads and extracts a real archive, then checks it offline. It does not exercise an editor Apply action or a human review. Find the input, private test plans, responses and extracted visitor files under `test-results/w02/`. The [editorial](evidence/w02-editorial.zip), [paired](evidence/w02-paired.zip), [compact](evidence/w02-compact.zip) and [nested](evidence/w02-nested.zip) ZIPs contain visitor files only.

## Design choices and alternatives

These are provisional defaults for the local portfolio slice.

| Choice | Alternative considered | Why this default |
| --- | --- | --- |
| Compose editable Folio nodes with local English rules | Full model-generated HTML | The same renderer, editor, links and review pipeline work without moving the brief to a provider. The tradeoff is a narrower range of requests. |
| Editorial lead at a 940 px reading width with a secondary grid | Equal cards for every project | One priority is immediately visible. A requested pair can share emphasis, and both patterns collapse in reading order. |
| Bold serif introduction for editorial, smaller monospace heading for a 760 px index | One large heading scale for both | The index puts more of the list in view. Explicit typography protections take priority. |
| Index rows switch at 560 px of available card space | Fixed viewport breakpoints or a duplicate summary text block | Narrow desktop columns also need wrapping. Record content stays editable and connected. |
| A flexible image track keeps crop and focal point | Hide overflow or shrink the saved image to a phone size | One image can serve several screen sizes without clipping its neighbors. |
| Reuse the included project record on its detail page | Duplicate the title and summary as separate content | The detail stays in sync. An unrelated duplicate remains independent. W03 should disclose the new linked placement before Apply. |
| Keep the menu and link project titles to details with a section return | Add every project to global navigation or open a modal | The page is shareable and the return path works without JavaScript. |
| Generate a real parent index for explicit nested addresses | Synthesize a fourth project or silently flatten paths | The v2 page hierarchy resolves to a useful destination without inventing work. |
| Require an included email link | Turn any address in the private request into a public contact | The creator controls disclosure. A message form or booking service remains unavailable. |
| Keep the proposal transient and compare against the exact saved source | Persist every plan or apply automatically | Cancelling is inexpensive and the original remains editable. A future cross-client handoff needs its own retention and consent controls. |


## W03 · Studio comparison and adoption

An admitted creator opens a design, finishes edits, uses **Plan website** and keeps the plan in this editor. **Try website** becomes available. It flushes the existing outbox, reads the current head and requests a W02 candidate. Planning remains separate from building; no external provider is called. A failed save or request leaves the draft intact and exposes retry. The plan and proposal live only in the mounted editor/dialog; leaving, reloading or Discard removes them without storing a conversation or proposal body.

The comparison shows **Original outline** and **Proposed website**, desktop (1440 px) and phone (390 px), an included-page selector, real visitor navigation, server-derived feature outcomes grouped by status, affected page paths and named added links. The original is a safe visitor projection of the source; neither preview exposes private notes or excluded material. New linked detail placements are disclosed. The creator can inspect all detail and return destinations, Discard, or choose **Revise brief** to return to the session-only plan. There is no direct editing before Apply. Incomplete outcomes remain visible; they do not automatically prohibit adoption of useful static changes or replace ordinary Review eligibility.

Before displaying a proposal, the browser verifies its project, base, engine, submitted request ID and SHA-256 of the normalized versioned plan. It replays changes on the exact private source and compares the resulting visitor projection with the preview returned by the server. Object-key order does not create a false mismatch. The browser checks the exact local generation, draft, plan/protections, owner and current server head after generation and again before adoption. A changed local draft, protected plan or remote head requires a fresh proposal. A canceled or unmounted dialog aborts its pending build and drops late responses.

**Apply with checkpoint** is available after inspecting both proposal sizes when there is at least one change and no structural blocker. It checks the source, pins the exact current head as **Before website proposal**, then rechecks identity, head and local protections before dispatching one ordinary editor command. Escape and Discard are disabled while this checkpoint/adoption sequence runs. If checkpoint creation fails, retain the source and proposal; retry reuses the same checkpoint mutation. No asynchronous gap separates the last local check from dispatch. A remote save after the final read still meets the existing conditional-save conflict flow; it cannot be overwritten blindly. The checkpoint survives independently of session Undo.

The editable result is reconstructed from the private source, preserving omitted notes, draft/sample content, records and media. Apply starts the ordinary outbox save, invalidates old Review through the changed generation, and creates one Undo step. Undo and Redo save as ordinary revisions. Reload reopens the acknowledged accepted design; the private plan ends with the session. Review, seven-width checks, creator device confirmations and the real ZIP pipeline run independently after adoption. No hosting pointer, deployment, migration or provider credential is involved. Future external proposals need their own authenticated grant, expiry and constrained handoff; the W02 replay helper and this local dialog are not external submission authority.

Reproduce the focused journey from `app/` against the local Worker on 4321:

```sh
PATH="$PWD/node_modules/.bin:$PATH" tsx tests/browser/adopt.ts
```

The journey exclusively reserves and releases disposable R. It uses original synthetic rough content, edits text and uploads an image without reloading before building, exercises interrupted and mismatched responses, source/proposal and device comparison, browser Back, three details and returns, canceled late responses, unsupported booking outcomes, failed checkpoint/retry with the same mutation, guarded Escape, retained checkpoint, private/excluded preservation, one-step Undo/Redo, reload, actual Review and ZIP, an extracted offline phone visit and a competing server save. Faulted 503/mismatched responses are simulations; generation, persistence, checkpoints, Review and ZIP use the actual local Worker. Screenshots are `evidence/w03-desktop.png`, `w03-phone.png`, `w03-narrow.png` and `w03-zip-phone.png`; the synthetic archive/extracted site are under `test-results/w03/`. B15 independent design feedback, staging, other browser engines, real devices and hosted behavior remain separate untested gates.

Provisional interface choices: switch the source and proposal in one preview to retain a useful reading width, with a separate outcome sidebar; an alternative is two permanently adjacent sheets. Reuse the shared renderer and device controls instead of screenshot miniatures so links remain testable. Group outcomes by readiness and name linked projects instead of repeating a badge on each row. Existing desktop toolbar horizontal scrolling keeps all actions reachable; no new server API or document metadata is required.

## W04 · Refine a selected project list

Call the same candidate endpoint with the accepted design's current saved revision. Build the request using `refinementPlan(saved.document, scopeId, density, protectedIds)` from [websitePlan.ts](src/document/websitePlan.ts). The selected ID must identify an included section or flow group. Density is `compact` or `cards`. The helper supplies the matching scoped outline and fixed layout instruction with empty audience and action. An altered scope map, instruction, unsupported density or foreign target is rejected. A stale saved source requires a fresh proposal.

The composer keeps project order, record bindings, media, links, routes and the theme. Compact puts projects into rows and reduces gaps in the selected subtree. Cards restores card presentation and gives directly adjacent projects in a dedicated group a responsive grid. The current grouping stays editable. A locked or protected subtree, a custom phone arrangement, excluded content or a linked detail placement can prevent the refinement. In those cases the response explains the conflict and contains no operations. A matching existing layout also returns no operations. A successful result reports the affected page and the exact changed node IDs, with `updateNode` operations limited to `layout`. The saved design stays at its original head until a creator adopts via the studio.

From `app/`, run `node_modules/.bin/tsx --test tests/contracts/refinement.test.ts tests/contracts/website.test.ts` and `node_modules/.bin/tsx tests/workers/website.ts`. The isolated Worker exercises refinement of an accepted and locked editorial layout, repeated generation without writes, cancellation, foreign and stale source rejection, a concurrent save and parity with Review after an authorized save.

## W05 · Try the layout of a project list

Select a section or group containing projects in the Design inspector. Choose **Compact rows** or **Cards** under **Project list layout**, then **Try layout**. The editor builds a fresh refinement plan for that selection and carries forward the protected choices from the kept website plan. The original plan remains available in **Plan website**. Document locks apply independently of the plan. A refinement can also start after reload without a kept website plan.

The existing proposal dialog compares **Current layout** and **Proposed layout** at 1440 and 390 CSS pixels. It opens on the selected page and the section containing the chosen list. The change list shows each affected node's label, stable ID and changed layout properties with their before and after values. Inspect the proposal at both sizes, then Discard or **Apply with checkpoint**. Discard returns focus to **Try layout**. Apply reuses the W03 source and identity guards, creates **Before layout refinement** and records one Undo step. A protected list, a matching current layout or stale source prevents adoption. Retry a failed request from the dialog. A newer cloud head requires reopening the design and trying again. Review and ZIP use the saved, accepted design.

Run `node_modules/.bin/tsx tests/browser/refine.ts` from `app/` with the local Worker on 4321. The fixture reserves and releases disposable R and checks for 403 at both ends. It uses the same synthetic portrait, project records and project art for both briefs.

| Visitor experience | Evidence |
| --- | --- |
| Editorial case study with Transit Study as the lead, two secondary cards and three shareable detail pages | [Desktop](evidence/w05-editorial-1440.png), [phone](evidence/w05-editorial-390.png), [Transit detail](evidence/w05-detail-1440.png), [ZIP](evidence/w05-editorial.zip) |
| Accepted editorial design with a locked header and a refined compact project list | [Inspector](evidence/w05-inspector.png), [comparison desktop](evidence/w05-comparison-desktop.png), [comparison phone](evidence/w05-comparison-phone.png), [saved desktop](evidence/w05-refined-1440.png), [saved phone](evidence/w05-refined-390.png), [ZIP](evidence/w05-refined.zip) |
| Single-page index ordered River Atlas, Orchard, Transit Study, with a section jump | [Desktop](evidence/w05-index-1440.png), [phone](evidence/w05-index-390.png), [ZIP](evidence/w05-index.zip) |

The actual local Worker and Chromium verified the two brief flows, section and nested-group layout proposals, the W01 protection guard, Discard and focus return, checkpoint, Undo and Redo, stale cloud base, reload, Review and three downloads. The extracted sites passed 126 offline page, width and script combinations. Detail HTML is byte-identical before and after list refinement. Keyboard link activation, section focus, image decoding and private-marker exclusion passed. An additional proposal requesting contact and a message form reported missing contact input and an unavailable service. The accepted index omits contact as requested.

In the 1440 px editorial capture, the lead image occupies the first screen and the clickable title starts below 900 px. The coordinator separately inspected the six exported desktop and phone captures. Formal B15 evaluation, other browser engines, real devices and hosted behavior remain outstanding. The synthetic brief and actual outcomes are in `test-results/w05/briefs-and-outcomes.json`.

### T22c · Stable thumbnail on load failure

Photos with authored width and height keep their responsive aspect ratio when image loading fails. The native image retains its full accessible name. Visible fallback text can be clipped by a small frame. Existing media validation and the Review repair path still apply.

The W05 fault replaces the first index thumbnail URL at 320 CSS pixels after ZIP extraction. The previous image frame grew from 36.9 px to 107.1 px. It now stays 36.9 px, with scripts enabled or disabled. Chromium found the full accessible name and checked row order and horizontal fit after inserting a long project title. The seven-width offline `work-fit.ts` fixture passed. W05 used disposable R on the local Worker to download three new ZIPs and passed all 126 offline page, width and script combinations. See the [fault capture](evidence/t22c-failed-thumbnail-320.png).

Review uses renderer version `projects-4`. In the local Worker an approved `projects-3` Review returned `409 review-stale` on read, creation replay, device confirmation and a new ZIP request. A fresh Review for the same revision required both device confirmations. Existing downloads retain their original bytes.
