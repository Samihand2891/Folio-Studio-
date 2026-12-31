# Implementation choices and alternatives

These are provisional choices made during implementation. The numbered [product decisions](spec/14-decisions.md) still govern. Each ticket owner adds rows here before handoff, including visible tradeoffs and alternatives.

| Ticket | Choice | Why | Other options considered |
| --- | --- | --- | --- |
| T01 | Isolate the toolchain with local Node 24 and npm scripts | The available global Node 22 patch is below Astro's minimum. Keep the existing editor runnable without upgrading the machine. | Pin an older Astro line or change system Node. |
| T01 | Loopback-only smoke endpoint with a fixed build label | Verify the actual Worker runtime without displaying an interim editor or exposing build metadata publicly. | A placeholder landing page or a public health endpoint. |
| T02 | Explicit local A/B cookies with fixture mode off by default | Exercise two browser profiles without a test identity selector on the production sign-in screen. | A permanently signed-in demo or an external login for every local test. |
| T03 | Give Blank one empty Home with no prefilled copy and a generated page ID. | Avoid exporting samples and keep renames independent of identity. | Seed a hero or create a page only on first insertion. |
| T34 | A narrow white selector with violet wave artwork, two equal account buttons and no preselection. Hide the Astro toolbar. | Match the reference canvas, leave the bottom controls clear and make account switching deliberate. | Auto-enter A, a dropdown, or a full-screen welcome tour. |
| T05 | Show conflicts explicitly and let an identical retry recover the original save acknowledgement, even after another edit. | A dropped reply should never make someone guess which copy won. | Automatically replace the older branch or reject every request with an older base. |
| T04 | A workspace grid with a dotted Blank tile and soft pastel monograms for saved designs | Identify designs while keeping the initial list lightweight and private. | Fetch each document for a live thumbnail or use a text-only table. |
| T04 | Ask for a name in a small native dialog before creating the first Home | Supports keyboard return and avoids filling the five slots with untitled experiments. | Immediate untitled designs or a separate setup page. |
| T36 | Small, inert Home sketches, a plain sheet for empty designs and a title initial on failure. | Make saved designs recognizable without mounting active pages. Cards fetch a private head only when in view. | Initials everywhere, miniature live iframes or persisted screenshots. |
| T06 | Inline multiline plain text with Enter to finish, Shift+Enter to wrap and Escape to cancel | Preserves native typing and groups the whole edit into one undo. | A contenteditable heading or inspector-only field. |
| T06 | Recover by choosing a local preview with page and time or the cloud version. | Avoid silently preferring one tab when several have edits. | Resume the newest timestamp or merge automatically. |
| T06 | Georgia headings over a system sans interface, with single-panel toggles when narrow | Keeps the editor visually distinct from the site and matches the reference hierarchy. | Sans headings throughout or permanently fixed side panels. |
| T08 | Preserve full image dimensions and store a separate clean WebP for display. | Keep recropping possible and remove private camera information before sharing. | Resize all pictures on upload or use original bytes everywhere. |
| T08 | Resume missing 1 MiB chunks and reuse verified bytes within one purpose. | Limit how much a tester must resend on an unreliable connection. Private references remain independent. | Restart the whole upload or deduplicate across purposes. |
| T07 | Put device and remote status on separate lines beside Save progress | A creator can see that an offline edit is durable locally and still waiting. | One status chip or temporary notifications. |
| T07 | Keep the draft open during an expired sign-in with a separate sign-in tab and explicit retry | Preserve typing and verify the original account before replay. | Redirect immediately or continuously retry in the background. |
| T38 | Put an inert text area under References beside Design. Show the selected target and let Escape cancel. | Keep notes attached while editing without placing a sticky note on the visitor canvas. | Separate notebook, modal dialog or floating annotations. |
| T10 | Native Add page dialog and grouped page and section selector. Keep generated addresses on rename. | Visible targets without typing a URL. | Inline add row, visual link picker or URL input. |
| T12 | Record desktop and phone checks independently and scope them to the revision and renderer digest. | A review becomes stale after a save and one device cannot silently pass for the other. | One global approval or automatic approval from a viewport resize. |
| T09 | Fit the entire picture initially, with a maximum starting width of 560 px. Preserve the existing frame on replacement. | An uncropped first view helps check portraits. Fill frame can crop deliberately. | Default square crop, fixed gallery tile or full canvas width. |
| T09 | One modal shows the proposed image, crop, description, decorative flag and caption. | Cancel leaves the old image intact. Apply makes one undoable change. | Immediate replacement or separate dialogs per property. |
| T25 | Name the protected version **Before restore** and show it in the regular history. | Creators can find their last working draft after a mistaken restore. | Hide a safety snapshot or require a name before each restore. |
| T25 | For a page restore, make an independent copy of conflicting linked content and show the change in the comparison. | Returning Home to yesterday’s design should preserve today’s work on other pages. | Propagate older values to linked pages or block the entire restore. |
| T11 | Put width and device controls above the site, zoom and Fit below it. Use a plain white sheet on the dotted workspace. | Keep viewport width distinct from visual magnification. | A phone bezel, floating controls over content or a single zoom slider. |
| T11 | Collapse phone navigation under a labeled Menu button, with a vertical link list in flow. | Keep destinations readable and preserve keyboard focus. Links still work without script in static output. | Icon-only drawer or a horizontally scrolling tab strip. |
| T26 | Compare this device and cloud side by side in a centered dialog with stacked cards on narrow screens. | Preserve editing context and make each page change recognizable. | A separate history page or raw line-by-line differences. |
| T26 | Make Keep both the primary choice and label the new design “· local copy”. | The safest choice should be easy to find and easy to recognize when reopening. | Default to the cloud copy or use a timestamp-only title. |
| T26 | Require a complete private download and an explicit confirmation before switching to the cloud copy. | A browser download request cannot prove someone kept the file. | A warning alone or automatically discarding the local queue. |
| T13 | Build archive paths from validated page slugs, asset IDs and fixed `assets/site.*` names; never from uploaded filenames. | Paths stay deterministic, relative and safe on case-insensitive or nested static hosts. | Trusting display names or flattening pages into one root directory. |
| T13 | Download a website as a staged private ZIP streamed after both device checks, with the same review digest pinned through packaging and a 24-hour expiry. | Keeps the download independent of handles or live hosting while allowing status polling, cancellation and cleanup. | Generating the ZIP in the request handler, offering a live URL, or caching one archive across edits. |
| T13 | Put only used display image descriptors into the frozen visitor document and bump the renderer to `folio-static-3`. | Packaging can re-verify the exact public WebP against the frozen projection without exposing private references or unused uploads. | Carrying raw asset manifests, trusting R2 metadata alone, or re-projecting from mutable source state at packaging time. |
| T14 | Keep Review in a split dialog with a device switch beside the visitor preview and a persistent checklist. On narrow screens stack the two panels. | Keep the intended website and its approval state visible together. | Step-by-step wizard or separate Review page. |
| T14 | Separate Prepare website ZIP from Download website ZIP. | Large jobs can show progress or be cancelled. The verified file is an explicit action. | Automatically download once packaging finishes. |
| T39 | Reveal the existing download if packaging wins the cancellation race. | Preserve reviewed output and avoid asking the creator to approve the same revision again. | Start a replacement job or close Review. |

- T17 · Provisional. Three local font families avoid a remote font request or a font-upload workflow. A plain text field with range controls keeps pasted markup out of drafts. A rich contenteditable surface would show styling during typing but needs separate paste and selection handling. Site style uses an explicit Apply button so a color experiment need not immediately change all pages.

- T18 · Provisional. A dedicated grip leaves text and photo selection available. Whole-object dragging was the alternative. Thin purple edge guides and a bottom status label preserve the sheet while moving. A floating ghost could obscure a short heading. The default row track minimum is 240 px to keep two cards readable. Always forcing two columns would compress narrow pages.

- T16 · Expanded sections appear only below the current thumbnail to keep long lists scannable. Considered showing every section or requiring Layers. Separate page and menu arrows allow private organization without changing visitor order. Considered one shared order. Centered impact dialogs keep the canvas visible, with Cancel first for destructive operations. Considered inline warnings and full-screen wizards.

- T19 · Provisional. Use an Apply frame action for dimensions and focus together, so one undo restores the crop. Immediate edits would add intermediate states. A circle fits inside the shorter side and preserves caption placement. Stretching to an ellipse would change the chosen shape. Grid starts with up to three 280 px tracks. A fixed two-column default would leave wide screens underused.

- T20 · Provisional. Use a 720-unit reference width and numeric fields alongside a small move handle. Whole-object drag would compete with text selection. Thin muted purple outlines keep a portrait visible. Considered filled shapes and black lines. Ungroup previews the order as a list instead of two extra canvases.

- T23 · Writing opens with a warm paper background, dark green type, serif headings and a 640 px reading column. Considered a white monochrome sans-serif page and a full-width dark layout. Dates share a row on desktop and sit above titles on phones, instead of a compact badge. Used dated child pages over inline disclosures to give each article a portable address. Explicit inclusion after editing protects against accidentally exposing remaining sample text. Considered automatic adoption on the first keystroke. The first Tab offers Skip to canvas instead of moving focus into the design automatically.

- T21 · Provisional. A 390 px sheet and numeric phone fields keep the scope visible. Considered separate phone documents and whole-page scaling. Auto uses conservative rectangular collision checks for content, ignores outlines and defaults to a readable stack without scripts. Exact glyph collision measurement would preserve more compositions but depends on font metrics.

- T22 · Provisional. Show Current and Source cards side by side in a native dialog with a stacked fallback. A single confirmation message would hide the content being replaced. Keep unused records in the Project menu, avoiding deletion during linking or an additional library panel. A simple title, summary and image form keeps the first card editable in one step. A complete multi-image case-study editor belongs to the broader compatibility work.

- T24 · Provisional. Measure one page at a time in a private shadow tree so editor CSS and focus targets cannot interfere. Considered measuring only the visible preview, which misses other pages and widths. Keep the first failing width per object and reason to avoid seven duplicate messages. Known opaque CSS coverage can block; uncertain image alpha warns. Exact per-pixel analysis would cost more and still depend on decoded media. The split Review checklist and violet Fix controls follow Editor/PPT; outlined portrait geometry remains intentional as in Demo1 p4 and Roles. Return to Review provides a visible repair loop instead of relying on the top bar alone.

- T27 · Provisional. Use a native History dialog with a retained-save selector, checkpoint name and visual proposed result. Considered a separate history page and JSON diff; the dialog preserves editor context. Require synced work rather than merging an active queue. Adopt the Worker receipt rather than enqueueing a duplicate revision. Scope narrow whitespace rules to History because it mounts inside the header.

2026-12-29 · T28: private v2 backups stream originals after consent; segmented manifests use separate bounded originals. Import stages and validates before creating a new private design. Conditional confirmation preserves a single receipt; cleanup retries terminal staging deletion and keeps mutation tombstones. See app/BACKUP-API.md. Review renderer text-2 invalidates pre-alignment candidates. Local checks only.

2026-12-29 · T30 local usage and pin API, bounded cleanup and challenge/closure API added. Capacity guards include manifests, artifacts and preparing export reservations. Hosted closure requires explicit signed auth_time and remains staging-unverified; local closure protects A/B fixtures. Internal delayed removal anonymizes retained identity metadata and preserves opaque audit events. Isolated quota, backup, cleanup and closure evidence lives in app/tests/workers/backups.ts; no production schedule or deployment.

- T30 · Reserve the full 300 MiB ZIP allowance during preparation. An estimated reservation would allow more simultaneous jobs but could exhaust storage mid-export. Stream recovery backups so creators can still leave at capacity. Require fresh signed authentication time for hosted closure because a refreshed token alone does not establish that the creator signed in again.

- T29 · Provisional. Reuse a centered neutral dialog from Work’s return pattern and Editor/PPT chrome. Keep device backup as the primary available option during offline or failed uploads, with saved cloud backup separate. Considered forcing cloud sync, which would prevent emergency recovery. Large designs use a manifest and individual media buttons instead of buffering a combined archive. Download requested plus explicit file-check consent avoids treating a click as proof of saved bytes. Restore previews trusted rendered content with media placeholders, then stages originals sequentially; considered loading every image for preview but avoided a large memory footprint. Leave without cancelling handles offline/expired/uncertain sessions while preserving the original file.

T31 · One storage dialog keeps recovery near the failed edit. Considered a separate account page, which would require leaving the draft. Previewing a short allowlisted report gives the creator control over copying instead of automatic reporting.

T40 · Follow the system initially and offer a persistent browser override. A two-state toggle loses automatic switching. Dark graphite surfaces and violet accents keep the existing editor familiar. A global inversion would distort canvas photos and website colors.

D18 · Proposed working comparison with an editable candidate, retained outline and one-step adoption. Considered automatic replacement and direct code-only export. Both make later visual changes and recovery harder. Use an editorial case study and compact engineering index to test whether the design responds to intent beyond a new color palette.

T41 · Use registered document factories with stable source IDs and fresh editable objects. Considered a separate screen per starter and standalone HTML imports. A shared catalog reuses the preview and editing model. The first collection uses local content and geometry, avoiding dependencies on remote portfolio images.

T42–T43 · The first nine portfolio starters use editable shapes as image placeholders. This keeps the collection portable and avoids copying real portfolio assets. Actual photographs would give a truer impression of image-led designs but require an asset library with permission and copy handling. Gallery miniatures render the same document as the preview. Considered fixed thumbnails, which would require regenerating artwork whenever a template changes.

W01 · A private editor dialog keeps the brief near the outline. Session memory avoids adding private requests to saved designs or backups. A durable brief would survive reload but requires its own consent, retention and deletion controls. The map is explicitly labeled as planning so a proposed route cannot be mistaken for a functioning feature.

## 30 December 2026 · W03 and MCP-01

| Choice | Alternative considered | Reason |
| --- | --- | --- |
| One interactive preview with selected version and device controls | Two side-by-side sheets | Retain reading width and working links. |
| Group outcomes by readiness alongside changed routes | Repeat a badge for each feature | Surface incomplete services and avoid repeated labels. |
| Inspect the phone proposal before enabling Apply | Allow desktop-only adoption | Catch responsive issues before committing. Review still verifies the saved result. |
| Replay private changes as one edit after a named checkpoint | Replace the draft with the preview | Preserve hidden work, local media and Undo. |
| Synthetic terminal demo with one-hour grants | Attach the client to existing studio sessions | Demonstrate isolated reads without sharing real drafts. |
| Per-placement fields and opt-in project titles | Copy whole records and project metadata | Keep linked hidden summaries and private project names out of responses. |

## 30 December 2026 · W04, W05, MCP-02 and MCP-02C

| Choice | Alternative considered | Reason |
| --- | --- | --- |
| Offer compact rows or cards in the selected list inspector | Rebuild the page from another full brief | Keep the approved header, order and routes while changing density. |
| Show the changed layout properties in W03 comparison and name a separate refinement checkpoint | Immediately change the canvas or show a second comparison window | Make scope and recovery clear without losing phone preview. |
| Start with four reads and opt synthetic A into proposals | Give both fixtures submission rights by default | Demonstrate the permission boundary and keep inspection safe. |
| Accept typed placement choices and return a receipt | Accept raw document patches or send the entire private proposal back | Keep composition and feature outcomes under Folio’s control and limit disclosure. |
| Use separate prepare, submit and reopen commands plus a disposable roundtrip demo | A single command that generates and submits a new mutation on each retry | Let a developer inspect, save and retry one exact request. |
| Discover the catalog every run and validate structured results | Hardcode tool names alone or parse display text | Fail early on missing or ambiguous definitions and incompatible replies. |
| Use fixed local error guidance and a pinned loopback endpoint | Print raw provider errors or follow endpoint redirects | Avoid leaking request content and credentials. |

## 30 December 2026 · D23 app genre

| Choice | Alternative considered | Reason |
| --- | --- | --- |
| Quiet studio chrome around a Loud product result, with Atmosphere inside portfolio templates, Character only in small brand or template touches and Data only as supporting diagnostics | A fully Loud studio, atmospheric chrome, or decorative data dashboards | The editor is a quiet workbench for creating expressive portfolios; the generated site carries the loud result without competing with the creator's work. Founder motifs such as the headphone cat stay in a template, not the general studio chrome. |

D23 fixes the genre and follow-through boundaries only. The actual visual design (palette, typography, layout, spacing, components, illustration and motion) is not yet decided and will be decided later; provisional styles above are not a final visual system. See [decision register](spec/14-decisions.md#d23--app-genre-and-visual-design-status).

## 30 December 2026 · Local protocol and fallback choices

| Choice | Alternative considered | Reason |
| --- | --- | --- |
| Reject missing tool support at discovery | Present an empty catalog as success | Distinguish an incompatible peer from a working connection. |
| Stop on unexpected credentials and use local error text | Show the server response for debugging | Keep the grant out of tool arguments, terminal output and redirected JSON. |
| Keep an authored thumbnail’s proportions and its accessible name | Expand the image to fit fallback text or remove it | Preserve reading order and positioning in a compact phone layout. |

### W05 independent implementation review

I compared the exported [editorial desktop](app/evidence/w05-editorial-1440.png) and [phone](app/evidence/w05-editorial-390.png), [index desktop](app/evidence/w05-index-1440.png) and [phone](app/evidence/w05-index-390.png), and [refined desktop](app/evidence/w05-refined-1440.png) and [phone](app/evidence/w05-refined-390.png) captures.

Transit Study leads the editorial design. Its title opens the case study. On a 900 px tall desktop the large illustration pushes that title below the first screen. On phone all illustrations share the same width, so order carries most of the emphasis. In the index, “Jump to projects” points to River Atlas first. The smaller thumbnails and aligned summaries make scanning easier. The refinement keeps Robin Li’s introduction, Transit Study first and all three title links. The compact phone summary column wraps frequently but remains readable.

For evaluation, compare keeping the large editorial illustration with moving the linked title above it. Check whether people find the case study unaided. This inspection involved no participants and does not settle B15 or D23.
