# Design decisions

Save progress stores the full document and embedded images in IndexedDB within the current browser. Export remains an optional portable backup. GitHub statistics use actual imported counts or explicitly labeled sample data. Coding-time and editor statistics were replaced with contribution-derived metrics because no coding-time data is connected.

User rejected the Home layout overwrite and skyline chart. Restore the earlier user-edited Home on first load using the existing browser draft, while retaining recent edits to other pages. Store subsequent edits separately without deleting older drafts.

Home follows the compact editorial arrangement of 5iri.me and maanastyagi.com. About Me stays explicitly unfinished. The contribution skyline is inspired by github/gh-skyline. The sample period is fixed and labeled. Actual imported daily counts determine chart heights and totals. Browser tokens are unnecessary for this editor template. Live GitHub refresh belongs to the hosted implementation.

The headphone cat is an original inline SVG inspired by the supplied drawing. It stays still and ignores clicks during editing. Preview uses wandering, retreat, sitting, sleeping and click responses inspired by maanastyagi.com. Reduced motion keeps it still.

The PowerPoint starter uses its own browser storage key to preserve previous drafts. GitHub activity is an editable illustration until connected to live data. Ask an agent remains reserved. Project details use a dialog so closing it preserves scroll position.

The editor runs locally, separate from the portfolio repository. A fixed 960px canvas preserves placement during editing. Responsive layouts belong to the later site build. Embedded WebP images keep the handoff portable. Reference code remains plain text.

## Standing direction for portfolio builds

Use the Folio layout for content, hierarchy and placement. During implementation, also review Sammihan’s page references, screenshots, templates, source code and links. Adapt the requested typography, spacing, colors, components and interactions to his profile and to mobile screens. Treat the editor’s default styling as provisional. Distinguish visible details from inferred motion.

For Hire Me, use the supplied screenshot from [the reference portfolio](https://www.theguyshetoldyounottoworryabout.com/) as a visual guide. Pair a short introduction and selectively bolded phrases with a branching role diagram. In dark mode use a near-black background, white heading, muted body, rounded luminous outlines and thin connectors with orange, teal and violet highlights. Use Sammihan’s own roles in ASIC design and verification, LLM inference and accelerator architecture, and ML engineering unless his later design changes them.

## 2026-12-27 · Local M1 implementation

See [implementation choices](design-decisions.md) for reversible defaults. Use the 14.x adapter with Wrangler-based local bindings. Revisit the SVGO dependency advisories before staging.
T02 binds invitations once, using a local-only synthetic identity in development.
T03 uses UUID creation receipts scoped to the actor and workspace. Asset-free starter bodies only until verified media support.
T33 isolates the test entry route from hosted authentication.
T34 uses equal-weight A and B controls, available only to local development.

T05 keeps acknowledgements by actor, workspace, project and mutation. A replay returns the saved version even when newer edits exist.
T04 uses a name dialog before creating Blank. A shared device clears the current view at sign-out.
T35 retains the original invitation binding even if the verified address changes.
T36 keeps workspace sketches independent of the full visitor preview.
T06 groups typing into one undo while preserving every local input in a separate FolioStudio.beta database.
T37 limits framework inline script authorization to two application-owned shells.

T08 retains the source separately from a checked WebP display variant. Keep reference assets private. Confirm remote Images service behavior and pricing before staging.
T07 keeps local and remote save indicators independent. Every cloud retry verifies the original creator and workspace.
T38 keeps pasted URLs as inert private text. No external loading.
T10 separates menu membership, page inclusion, display name and address.
T12 projects the pinned revision deterministically and disables confirmation when its fingerprint changes.
T09 persists local image blobs in the scoped outbox. Server revisions contain verified asset IDs only.

T25 binds a replacement to the previewed content and current head. A changed linked record receives a local copy during page restore. See [implementation choices](design-decisions.md).
T11 uses container width for site layout and separate magnification for viewing. Classic-script menu controls enhance links in the packaged site.

T26 makes Keep both the primary conflict action. Consent and a complete private backup protect local work before switching to the cloud version.
T13 downloads website ZIPs only from a reviewed head with both device checks, using frozen relative routes, verified display media, private staged bytes and a 24-hour expiry. Archive names and paths never come from uploaded filenames, and no hosting handle or live pointer is created. See [implementation choices](design-decisions.md) for the visitor-descriptor and cleanup tradeoffs.
T14 uses a visitor preview and checklist inside one dialog. Phone and desktop each have a confirmation.
T39 uses the API error code to distinguish a completed cancellation race from a stale review.

- T17 · M1 local editor supports semantic text, selected emphasis and destinations. Deselect → Site style → Apply changes the base. Use site style removes a block override. Chromium checked saved and offline HTML output.

- T18 · M1 uses measured edge zones, an explicit drag grip and the same validated move command for keyboard and pointer. Center drops request a choice.

- T16 · Keep page order independent of menu order. Resolve links by ID until rendering and copy internal targets to their new IDs. Keep a removed button as an unresolved object for repair.

- T19 · Preserve source images and use a bounded placement frame. A loading image takes the same space as its decoded result. Focal point percentages stay local to each placement.

- T20 · Freeform group → add or move layers → position and order → preview ungroup or Undo. Editor-only names and locks stay out of the visitor projection. Verified in local Chromium.

- T23 · Generate each list from dated child pages. A page name supplies its entry title. Existing page IDs resolve the list and return links. Keep sample inclusion explicit, including after an edit.

- T21 · Select Phone layout, choose Auto, Stack or Arrange, then adjust scoped fields or reset. Shared fit logic runs in Preview, Review and offline ZIP. Script-free pages start stacked.

- T22 · Place projects as explicit drafts. Preserve displaced content in Unused projects when linking and make an independent record for each duplicate or unlink. Give each placement a separate crop, destination and summary visibility.

- T24 · Use the same visitor renderer in an isolated shadow tree for private measurements. Preserve uncertain overlap as a warning. Fix selects the object and keeps a return to a fresh Review; a failed scan cannot approve website output.

- 2026-12-29 · T27. Require pending work to sync before restore preview; adopt a verified server restore without duplicating its save. Retain a visual preview and dependency explanation, a protected prior head and one Undo. Retry ambiguous confirmations unchanged. Theme alignment inherits through the same renderer as spacing and typography.

2026-12-29 · T28: private v2 backups stream originals after consent; segmented manifests use separate bounded originals. Import stages and validates before creating a new private design. Conditional confirmation preserves a single receipt; cleanup retries terminal staging deletion and keeps mutation tombstones. See app/BACKUP-API.md. Review renderer text-2 invalidates pre-alignment candidates. Local checks only.

2026-12-29 · T30 local usage and pin API, bounded cleanup and challenge/closure API added. Capacity guards include manifests, artifacts and preparing export reservations. Hosted closure requires explicit signed auth_time and remains staging-unverified; local closure protects A/B fixtures. Internal delayed removal anonymizes retained identity metadata and preserves opaque audit events. Isolated quota, backup, cleanup and closure evidence lives in app/tests/workers/backups.ts; no production schedule or deployment.

- T29 · Keep editable recovery separate from website eligibility. Originals are verified before inclusion/upload, private fields require explicit consent and restore creates a separate design. Segmented download requests require creator file verification. No automatic draft replacement or publication.

T31 · Support details allow only operation, build, status, known code, UUID request ID, connectivity and pending flag. Closure requires a verified receipt before removing scoped local copies.

2026-12-29 · D17 adds browser-local studio appearance. D18 makes the canvas and a feature brief inputs to an integrated website builder. The optional selected-text assistant has a narrower role. See spec/15-website-builder.md.

2026-12-29 · D19. Public portfolio research informs original starter structures. Store a complete editable copy at creation, retaining a descriptive source ID and version for history.

W01 uses session memory for private planning. D19 adds nine editable portfolios grounded in eight public references. See app/TEMPLATE-RESEARCH.md for attribution and design lessons.

2026-12-29 · T22a. A project image must be able to shrink within a grid track while retaining its saved crop. Allow the track to shrink to zero instead of clipping the article or rewriting individual image dimensions.

2026-12-29 · T22b. Index rows use the existing column mode on project placements. Keep the summary and title attached to one shared record so editing cannot leave a second text block out of date. The 560 px breakpoint measures the card itself, so narrower columns work on desktop too.

2026-12-29 · W02. Use a local, deterministic portfolio composer while provider and spending choices are open. Keep the source private and emit typed operations, a projected preview and feature outcomes. Generated details share their existing records. Keep the menu unchanged and use real section return links. The generator cannot promote private contact prose to a public link. See [provisional choices](spec/14-decisions.md).

2026-12-29 · D20–D22. Treat the canvas as an arrangement and feature-intent sketch, not the hosted site. Use one shared pipeline with two front doors: in-web builder and external MCP agent produce constrained proposals; Folio deterministically validates, composes and previews; creators alone Discard/feedback or Apply after a checkpoint. Apply remains one undoable edit; agents never edit, apply, publish, mark checks or export; W03 adds no pre-Apply preview editing. Support creators' own external agents only through external MCP clients with their own provider plan; reject consumer-plan login, credential collection and token forwarding inside Folio. The deterministic W02 builder needs no AI; optional BYOK or an owner-funded capped DeepSeek trial remain later separate paths, and DeepSeek API is paid/prepaid, not free (MCP-D1 open). Keep M1 ZIP → M2 Folio hosting with rollback → optional post-M2 creator-owned cloud deployment adapters (likely Cloudflare Pages/Workers first, then Firebase Hosting/Google Cloud, provider-neutral GitHub and others later), limited to final reviewed static sites with explicit creator consent, least-privilege encrypted revocable credentials deleted on closure, immutable artifact, rollback/history, provider billing to creator, dynamic features unavailable and no agent auto-publish. Post-W02 review findings adopted as provisional implementation direction; no MCP ticket, provider connection, adapter or deployment is created or scheduled. See [decision register](spec/14-decisions.md), [MCP.md](MCP.md), [MCP-review.md](MCP-review.md) and [PUB-07](spec/09-publishing-and-export.md#pub-07--creator-owned-cloud-deployment-post-m2-proposed).

## 30 December 2026 · W03 and MCP-01

Use the shared renderer for W03 and preserve private local IDs across upload normalization and Undo. Isolate MCP-01 from studio storage. Require explicit name sharing even for a granted design. See [alternatives](design-decisions.md).

### 30 December 2026 · D20–D21 implementation notes

Keep refinement limited to the selected list and preserve the rest of the approved website. For agent proposals, default to four reads. Explicit local proposal mode grants one synthetic identity the two additional operations. Folio composes typed choices on a private copy. Only a receipt crosses back to the client. Reuse the existing checkpointed comparison for studio-generated work. External adoption, OAuth and funding remain separate. [Tradeoffs](design-decisions.md) are provisional.

## 30 December 2026 · D23 app genre

Loud is the product genre; Quiet is the studio chrome — “Quiet workbench, Loud result.” Based on Buildercult's five-genre framing (Quiet, Character, Atmosphere, Data, Loud) in [the video](https://youtu.be/w7k7Z-6Cg44). The studio workbench stays quiet; the generated portfolio carries the loud result. Atmosphere belongs inside portfolio templates, Character only in small brand or template touches, and Data only as supporting diagnostics. The actual visual design is not yet decided and will be decided later; palette, typography, layout, components, illustration and motion remain open, and existing provisional interface notes or screenshots are not a completed visual system. See [decision register](spec/14-decisions.md#d23--app-genre-and-visual-design-status) and [UI-11](spec/06-ui-design.md#ui-11--app-genre-and-design-status).

30 December 2026 · Keep the MCP client on the pinned SDK revision and reject missing capabilities early. Reuse the shared photo renderer for failed thumbnails with known dimensions. Preserve alternative descriptions and require a new Review after a renderer change. The [W05 observations](design-decisions.md#w05-independent-implementation-review) leave visual direction open under D23.

2026-12-31 · D24. Use ephemeral local OAuth for the CLI. A persistent credential store would allow cross-session retries but would retain credentials unnecessarily for the synthetic proof. Keep manual retries on the existing separate launcher.
