# 06 · Studio interface

**Confirmed** — The hosted editor should feel familiar to someone who makes presentations. Creators can start blank or from a suggested design, freely change pages and sections, deliberately layer objects, adjust phone layouts and download a reviewed, self-hostable website. Keep **Blank** and **Writing** directly accessible alongside the searchable portfolio library. Direct Folio publishing and rollback follow in the next milestone.

**Inherited** — Preserve page thumbnails, on-canvas editing, a property inspector, private references, save feedback and undo. [Editor.png](../Editor.png) and [PPT.png](../PPT.png) show the existing arrangement. Their labels, four fixed pages and personal content reflect earlier builds.

**Confirmed D14** — Author on a laptop or desktop and adjust phone layouts there. Phone viewing is required. Phone authoring is outside the beta.

**Confirmed D23** — **Loud is the product genre; Quiet is the studio chrome** — “Quiet workbench, Loud result.” Atmosphere belongs inside portfolio templates, Character only in small brand or template touches and Data only as supporting diagnostics. The actual visual design is not yet decided and will be decided later; see [UI-11](#ui-11--app-genre-and-design-status).

**Proposed defaults** — A tablet preset is optional. The exported site must respond at in-between widths even without separate tablet controls. Specific dimensions and visual treatments below are starting points for usability tests.

## UI-01 · Getting to a draft

- After sign-in, show only this creator's workspace. A returning creator can open a draft from a thumbnail, project name, last saved time and most recent website export. The beta shows download status only. Never infer an external deployment from a download.
- Show **Blank** and **Writing** alongside saved designs, then the searchable template library even in an empty workspace. Offer **Import existing Folio** separately once migration passes its checks. Skip forced tutorials and provider setup. A blank project opens an empty homepage with **Add section** and **Add text** actions. The hints disappear from Preview and exported sites.
- Preview Writing before **Use this starter**. For catalog designs, inspect any page at desktop or phone size, enter a name and choose **Use this template**. Show the pages, editable features and sample content included. Applying a design to an existing project uses the [template preview and recovery flow](04-components-and-templates.md). Never replace a recovered draft during onboarding.
- Give **Writing** a compact introduction, clear text hierarchy, simple navigation and editable dated entries. Bear Blog is loose inspiration for readability. Use original typography, spacing, copy and styles. [Hugo Markdown and image portability](04-components-and-templates.md) is deferred. The beta has no Hugo controls or dependencies.
- Import reports the source, page and asset counts, unsupported items and any conversion warnings before committing. Provide **Back** and preserve the original file. Follow [Data and sync](08-data-and-sync.md) for old browser saves.
- Distinguish loading, no projects, offline cache, expired sign-in and access denied. A failed request must never look like a new empty workspace.

## UI-02 · Editing surface

| Area | What stays visible | What changes with context |
| --- | --- | --- |
| Top bar | Workspace return, editable project title, save status, undo, redo, **Preview**, **Review** | Open save details for **Save progress**, retry and history. Place import and private backup under project actions. **Review** leads to **Download website ZIP**. |
| Left rail | **Pages**, **Layers**, add action | Thumbnails with page names and a Home marker, or the selected page's nested objects. Show the current selection in both the layer list and canvas. |
| Insert toolbar | **Add section**, Text, Image, Shape, Button | A **More** menu lists only available blocks. Show a short example alongside unfamiliar items. |
| Canvas | Work area, page boundary, current device and visible selection | Inline typing, crop frame, drop guides, alignment cues and explicit **Freeform group** boundary. Hide editor chrome from the site. |
| Right panel | Selection name, parent path, **Design**, optional **References** | Page settings with no selection. Text, image, layout, link or record controls when relevant. Keep advanced values collapsed. |
| View controls | Desktop, Phone, optional Tablet, zoom percentage and **Fit** | Display the simulated width and current override scope. Explain that zoom changes only the editor view. |

Start with a 56 px header, 216 px page rail and 288 px inspector. Let side panels collapse before they cover the selected object. At constrained widths show one panel at a time and keep navigation, save state and preview exits reachable. Opening or closing a panel must preserve the simulated device width, selection and scroll anchor. Offer preview and a clear desktop-editing hint on unsupported authoring devices.

## UI-03 · Make the next action obvious

1. Clicking an object reveals a distinct outline with handles, contextual actions and a matching inspector. Double-click text to type or use **Edit text**. Offer **Replace image** and editable description or decorative status for images. Keep focus and caret stable while autosave runs.
2. During drag, show where the item will land. A vertical guide beside text previews columns. A horizontal guide above or below previews stacking. A highlighted frame means nesting. A position guide inside a Freeform group means deliberate overlap. For a forbidden target, give the reason and retain the previous location. Offer equivalent move controls in Layers. [Editor and canvas](02-editor-and-canvas.md) owns command semantics.
3. Distinguish **Content · All sizes** from **Layout · Phone**, the optional **Layout · Tablet** and the default layout. Mark inherited values and offer **Reset for this size** beside overrides. Make new placements independent by default. Offer linking explicitly. Before changing linked content, show which views use it. Display the reason when a layered phone arrangement falls back to a readable stack, and offer a phone-only adjustment. Never make a creator infer the scope from color alone.
4. Preserve imported references privately. If the panel is present, keep the **References** target visible, such as “Home / Intro / Portrait”. Mark attachments and notes **Private**. Changing selection changes the target only after the current edit is recorded. Show file progress and retry against the original target. Never make an attachment public by mistake.
5. For each issue, show a plain-language cause, a repair action and a path back. For example, “The Photos page was removed. Choose another destination.” Selecting the issue opens the affected page, device and object.

## UI-04 · Persistence and recovery

Read the save state from [Data and sync](08-data-and-sync.md). Display local durability and remote progress independently when both are relevant. Keep errors visible until resolved. Announce meaningful transitions to assistive technology without speaking on every keystroke.

| Visible state | Creator can tell or do |
| --- | --- |
| Saving locally / Local saved | Whether the current edit is durable on this device. **Save progress** requests a flush. |
| Syncing / Cloud saved | Inspect pending uploads or the last complete remote revision. Never show success while an asset is pending. |
| Offline / Sign in to sync | Keep editing locally if available. Show which changes are waiting and how to reconnect. |
| Conflict | Compare both versions before choosing how to continue. Preserve both drafts during the decision. |
| Error | Identify the failed local write, upload or cloud save. Offer retry and a recoverable backup where possible. Warn before leaving unsaved work. |

**Save progress** persists work. **Export backup** offers explicit inclusion of private working material. **Download website ZIP** creates visitor files only. Label each separately and explain which files may be placed on a public host. A restored revision changes the draft and leaves downloaded copies and any live site unchanged.

## UI-05 · Preview, review and website download

**Beta controls** — Show Preview, Review and Download website ZIP. The editor offers no Folio hosting setup, live-integration connection, AI command, MCP/external-agent connection, cloud deployment, Hugo export, Publish or Roll back controls in this milestone.

- **Preview** opens the working draft, including unsynced local edits. Keep a clear **Draft preview** label and exit outside the page. Use the preset widths and override rules from [Layout and responsiveness](03-layout-and-responsiveness.md). Changing device recomputes layout. **Fit** only changes magnification.
- **Review** opens a specific cloud-saved candidate, using the content visitors will receive. Show output type, included pages, excluded drafts, unresolved issues and desktop and phone checks. When available, Tablet provides an extra check. If edits invalidate review, explain why and offer **Review latest version**.
- **Download website ZIP** is the primary tester action after Review. Show the reviewed version, archive contents and any frozen data. During preparation, show progress and prevent duplicate requests. Identify missing assets with repair links. A failed build leaves the draft intact. Only offer download once the whole archive passes validation.
- Explain the next step in ordinary language. “Unzip the website. Open index.html to try it on your computer. To share it online, upload the files to your static host, keeping the folders together. Check the homepage and a link on your phone.” Show the revision and time of the last prepared archive. A browser download does not prove deployment. Later edits require a new reviewed ZIP and another upload. Folio cannot roll back a third-party host.

**Next milestone · Folio hosting and rollback**

- Show which project occupies the live site. **Publish** names the destination and any project it would replace. Follow [Publishing and export](09-publishing-and-export.md) for eligibility, confirmation and rollback. A failure shows the last known site status. Reconcile an ambiguous response before offering retry. On success offer **View live site** and **Publishing history**.
- **Roll back** shows the previous public version, date and destination before confirmation. Distinguish changing the public version from restoring content to the editor. **Unpublish** separately confirms the public address that will go offline.

## UI-06 · Visual and accessibility checks

Keep studio controls visually separate from the portfolio theme. Start with neutral panels, a quiet dotted workspace, one violet action color, 14 px control text, 4 px spacing increments and restrained borders. Use the accent for selection and the primary action in each mode. A dark portfolio must never recolor the inspector or make selection disappear. Use a two-tone outline over mixed backgrounds. Treat these values as provisional starting points, not the final visual design; D23 sets the genre direction and defers the actual visual design to a later decision (see [UI-11](#ui-11--app-genre-and-design-status)).

- Give icons accessible names, expose shortcuts on focus and provide a labeled button for every essential action. Keyboard users can reach the canvas, layer list and inspector without traversing every thumbnail's content. Restore focus after dialogs. Keep browser zoom and text editing functional.
- Aim for at least 4.5 to 1 contrast for ordinary text and 3 to 1 for essential non-text controls. Pair color with text or icons. Use 44 px touch targets for primary phone controls. Supply larger alternate controls for precision handles.
- At 200% browser zoom, panels may collapse but controls remain reachable. Test long names, empty sections, failed media, slow connections, keyboard-only operation, reduced motion and both light and dark sites. Check focus order and accessible names manually.

## UI-07 · Beta usability trial

Use the [guided script](12-testing-and-acceptance.md#qa-03--guided-trial) with 2–3 participants. Observe whether creators can predict a drop, distinguish phone layout edits from content edits, find a broken link through Review and tell the website ZIP apart from a private backup. Record confusion and assistance without a speed target.

## T34 · Development entry only

A fresh local test browser sees two keyboard-accessible workspace buttons with a synthetic-data warning. No thumbnails or previous browser data appear before selection. Confirm the selected identity with GET /api/session before returning to /. Clear the local cookie and offer a retry after an access or service failure. Hosted sign-in remains separate.

## T04 · Workspace entry

In the first M1 slice, wait for the verified session and project list before showing **My designs**. Show the workspace count, title initials and saved times. Choose **Start blank**, enter a nonblank design name of up to 150 characters and select **Create design**. Cancel returns focus without creating anything. Retry the same request on an ambiguous failure. At capacity reopen an existing design. The Folio Studio mark returns to My designs. On sign-out discard the current view and notify other tabs. A different identity starts from its own list. Follow [the browser check](../app/tests/browser/workspace.mjs) for tab order, retry and isolation. Writing follows in T23.

## T36 · Saved workspace cards

The authenticated creator sees a compact sketch of the last saved Home as each card enters view. Use visible text and display assets only. The sketch is approximate and inert. Empty Home stays blank. Use a title initial if the head cannot load or has changed since listing. Keep the name, time and keyboard-open action available. Abort the read on unmount. No private notes, remote fetches or browser cache.

## T38 · Private notes

In References, identify the page or current selection above a plain text note. Save completed inputs to that target through the ordinary document outbox. Keep the note out of the canvas and card. Treat pasted URLs and markup as text. Blur groups one edit for Undo. Escape restores its starting value. Clearing a note preserves other private fields. If the document is too large, preserve the previous value and explain how to shorten the note. File attachments remain separate.

## T10 · Pages and relationships

From Pages, Add page creates a named included page with a unique address. Design controls its inclusion and navigation membership separately. A name edit keeps the address. Naming a section gives it a stable anchor. Insert Button and choose a page or section in Design. The object selects on the canvas and navigates in Draft preview, where section links focus the heading or region. Desktop and phone inspection controls follow at T11.

## T11 · Working preview in M1

An admitted creator with a draft open can choose **Preview** while offline. Open the current page in a separate full-window dialog, using the working document. In the surrounding controls show **Draft preview**, page name, pending status and any draft or sample count. The menu and visitor content stay separate from these controls. A fresh offline launch still needs authentication. Retain loaded display images in the open editor only and release temporary URLs on exit from the editor. No private reference bytes are loaded for preview.

Choose Desktop (1440), Tablet (768) or Phone (390). Enter an integer width between 320 and 2560 pixels. Confirm with Enter or blur, keeping the last valid width for invalid input. Show the effective size class. Fit reduces magnification to the available width. Zoom out, zoom in or press the percentage to restore 100%. Page content reflows at the selected width. Browser zoom remains available.

Use links or keyboard navigation to visit the draft. A section jump focuses the destination heading or region. Browser Back returns to the preceding draft destination. When the mobile menu is open, Escape closes it and restores menu focus. Another Escape or **Exit preview** returns to the original editor and its selection, scroll and controls. Visiting does not issue an editing command or save a revision.

## T26 · Resolve competing edits

After a stale save, keep both copies. Show **Conflict** beside the local status and **Compare versions** above the canvas. The dialog compares this device with the latest cloud head against their shared base, when retained. Show changed page names, short text excerpts, record and media counts and a site-settings indicator. Label a direct comparison if the base is unavailable. Place the cards side by side on desktop and stack them at narrow widths. Close and Escape restore focus to the comparison button without choosing a winner.

- **Keep both** creates a private design with a “· local copy” suffix. The original still points to the other edit. Keep both is the primary choice.
- **Use my version** first checkpoints the displayed cloud revision, then commits against that exact head. Another successful save during comparison reopens the choice with current differences. The attempted replacement cannot overwrite that save.
- **Use cloud** requires a complete private recovery download and the creator’s confirmation that they saved it. Explicitly include private notes and references if present to protect all local material. A partial file identifies omissions. Keep device recovery available while any data is missing.
- Verify identity before resolution and again before retiring the active device copy. A dismissed comparison, expired identity, dropped response or quota error leaves local recovery available. At the workspace limit, disable the three resolution shortcuts and keep private backup available. Return to the workspace after a successful choice.

## T14 · Review and ZIP from the editor

Review finishes typing and saves the working design. It opens the included visitor version in a centered dialog with desktop and phone controls, accessible page navigation and a checklist. On a narrow screen the checklist sits below the preview. Each check applies to one device for that revision. Another edit requires a fresh review. The checklist names included pages, exclusions, email links and any issues. Confirm both widths, prepare the ZIP, then download it after validation. A failed request leaves the saved design available. While preparing, show file progress and a Cancel action. The downloaded site is an independent copy.

If archive preparation finishes during cancellation, reload that job and allow the ready download. The browser review journey delays the ready response, requests cancellation against the completed Worker job, and checks the returned archive link.

T23 · [Writing](04-components-and-templates.md#t23--writing-v1) sits beside Blank and previews both sizes before creation. Keep site colors inside the sheet. When the editor opens, the first keyboard stop offers Skip to canvas so extra toolbar actions never require a long tab sequence.

## T24 · Measured Review and repair

An authenticated creator opens Review on a synced draft. Show Checking layout, then the seven-width completion status. Merge structural issues from the candidate with browser findings, naming severity, page, first failing width and object. Fix in editor closes Review, selects and focuses the object and chooses Phone below 768 px or Desktop otherwise. Keep Return to Review visible while repairing; it saves and rechecks the latest candidate. A changed candidate requires fresh device approvals. No repair writes content automatically.

Disable confirmations and website preparation for blocking findings or an unfinished/failed scan. A failed scan exposes Retry layout checks. Warnings remain readable without disabling approval or download. The warning for an external destination does not fetch it. Private backup is independent. The split checklist follows Editor/PPT panel separation and retains the uncluttered portrait composition illustrated by Demo1 p4 and Roles. Test keyboard focus and the repair return in app/tests/browser/repair.mjs.

## T27 · Version history

An admitted creator opens History from a saved design. Show retained saves, checkpoint names, unavailable snapshot metadata, workspace bytes and retention rules. Naming the current checkpoint pins it without changing the draft. Pending local edits disable restore choices until Save progress completes. Expired identity or failed reads leave the draft intact and offer retry. Escape closes the dialog and returns focus.

Choose a retained version and one page or Entire design, then Preview restore. Show the proposed pages, changed dependencies, addresses and links. Inspect pages without writing. Cancel preserves the head and history. Confirm uses the exact preview digest and expected head; an ambiguous reply offers Retry confirmation with the same mutation. A conflict requires another comparison. On success adopt the acknowledged revision through the outbox and create one editor undo step. Conflicting linked content becomes independent on the restored page, preserving other pages. The previous head stays protected as Before restore. Undo saves against the restored head. Prior website downloads remain unchanged.

## T29 · Private backup and restore

From an open design, Export backup opens a centered private dialog with current device draft, unsynced status, optional private notes/references and separate-file choice. Prepare device backup works with local originals after failed uploads or offline. Prepare cloud backup uses the acknowledged saved revision only. Missing or omitted material produces an incomplete file with a list and retry guidance; no action discards local edits. A preparation retry clears prior results. A file is never presented as safely saved merely because its download was requested.

Separate files download one verified original at a time with portable asset-N names. Show Download requested, require the creator to verify saved media before marking a complete set, then download the small manifest. Keep all files private and together. No image is fetched from an external source. Local original bytes remain available when the network appears online but the API is unreachable.

My designs offers Restore backup separately from Blank/Writing and from legacy import. Choose a v2 file up to 100 MiB or a segmented manifest, inspect its safe visitor preview and counts, explicitly consent to private material, and acknowledge any partial source. Media placeholders never fetch remote URLs. Inspect stages a validated graph, then sends one bounded verified original at a time. Missing files disable confirmation and can be supplied separately. Confirm restore requires a separate-design checkbox, preserves all existing designs and offers Open restored design. Retry uncertain staging/confirmation with the same keys. Cancel releases known staging; Leave restore without cancelling remains available if offline, expired or cancellation fails, explaining the 24-hour expiry and confirmation receipt recovery. No import or backup publishes.

## T31 · Storage and recovery

From My designs or the editor, open Storage and recovery to inspect usage, limits and protected items. At capacity keep the failed edit available and offer a private device backup in the editor. Clean expired temporary files runs one bounded pass and refreshes usage. Review support details shows the exact copyable report. Offer manual selection if clipboard access fails. Closing requires a challenge, fresh account verification, backup acknowledgement and typing CLOSE WORKSPACE. Cancel leaves access intact. Only a confirmed server receipt permits clearing local recovery. Offer retry if device cleanup fails.

## UI-08 · Studio appearance and website direction

Choose System, Light or Dark in the workspace or editor header. System follows device changes. Save the choice for this browser and reflect it across tabs. When storage is blocked, allow an in-page change. Theme the desk, panels, controls, focus indicators and dialogs independently of the portfolio. Switching appearance leaves document history, thumbnails, canvas colors and visitor output intact.

The canvas is a simplified arrangement and feature-intent sketch, not the hosted website. The Try website action pairs a private feature brief with the current outline and feeds one shared pipeline; the in-web builder and a later external MCP agent are two front doors into a constrained proposal → Folio validation and deterministic composition → private preview → creator Discard/feedback or checkpointed Apply → edit the real website → Review → ZIP. Show the proposed site structure and feature outcomes before acceptance. Keep the original available while trying the candidate. Separate follow-up/feedback requests, apply-then-edit and final Review. W03 provides comparison, Discard, checkpointed Apply, Undo and reopening without direct preview editing before Apply; W04 adds targeted refinement. Future MCP connection and paid-provider settings are not current controls; see [UI-10](#ui-10--agent-proposals-and-connection-controls-proposed-not-m1) and chapters 07/15.

## UI-09 · Template discovery and brief

Keep the direct Blank and Writing paths. In the catalog, preserve search, category and return focus when closing a preview. Let the creator inspect navigation before creating a copy. Portfolio preview colors come from each starter in either studio appearance. In the editor, W01 lets the creator describe features, protect chosen elements and inspect a proposed page map. Label the plan as a proposal and keep the original draft available when dismissed.

### Project presentation and proposal controls

Choose **Style this block** → **Project layout** on an unlocked project to switch between **Card** and **Index row**. The [layout belongs to one placement](04-components-and-templates.md#t22b--project-index-rows). Keep W01 planning controls separate from the W02 backend. The W03 comparison must describe any new linked detail placements and identify the local rule-based method. Allow testing supported interactions when other features still need input. Never present an incomplete result as passed Review.

## UI-10 · Agent proposals and connection controls (proposed, not M1)

**Status** — W03 works locally. Connection settings remain proposed under D20–D22. No external-agent connection, OAuth consent screen, BYOK form, paid-trial control or cloud deployment settings exist in the current app. W03 is the studio proposal step for existing W02 output first.

- **In-web path.** Plan website (W01) remains session-only planning. W03 compares a generated proposal against the outline in the studio, showing feature outcomes, blockers and that the current W02 method uses local deterministic rules. Preview desktop and phone, inspect new linked detail placements and then Discard or Apply. Apply requires a checkpoint first and creates one undoable edit; Review and ZIP follow ordinary review. W03 has no direct preview editing before Apply: the clean paths are Apply with checkpoint then edit, or feedback/regenerate where supplied; W04 and W05 refine an existing project list. Discard leaves the saved draft and site untouched.
- **External agent path (later).** Use "Connect your agent" or "Use your own Claude Code, Codex or other MCP client", never "Connect your Claude/ChatGPT account". The consent/setup screen shows the selected pages, placements and fields that will leave Folio, that the agent's provider receives them under its own terms, what is omitted, and the requested scopes. Creators choose or narrow the grant, revoke access and let proposals expire. There is no consumer-plan login, token-paste field or cookie collection, and no provider plan can be connected inside Folio.
- **Proposal review and recovery.** Show a private preview beside the outline/current draft, labeled by method and source, with affected pages/links, feature outcomes, blockers and warnings. The creator can Discard (saved draft untouched), request revisions, edit manually, revoke access or let the proposal expire. Apply requires a recoverable checkpoint; if it fails, keep the proposal available for retry. After Apply, Undo/version history recover the prior version. Agents never apply, edit, publish, mark device checks passed or export.
- **Optional paid and deployment controls (later only).** If an owner-funded capped trial or BYOK is separately approved, show provider disclosure, remaining allowance, caps, kill switch and delete/rotate controls; never advertise DeepSeek as free or accept consumer-plan credentials. Post-M2 cloud deployment controls appear only if an adapter is approved: explicit creator confirmation of the final reviewed static site, target provider/project, least-privilege credential scopes, provider billing to the creator, rollback/history, and disconnect/delete. No agent or MCP tool can auto-publish. See [PUB-07](09-publishing-and-export.md#pub-07--creator-owned-cloud-deployment-post-m2-proposed), [chapter 11](11-security-and-costs.md) and [MCP.md](../MCP.md).

## UI-11 · App genre and design status

**Confirmed D23.** Loud is the product genre; Quiet is the studio chrome — “Quiet workbench, Loud result.” The owner adopted Buildercult's five-genre framing (Quiet, Character, Atmosphere, Data, Loud) from [the video](https://youtu.be/w7k7Z-6Cg44).

- **Quiet studio.** Keep the workbench, panels, controls, dialogs, settings and diagnostics visually restrained and subordinate to the creator's work. Studio chrome does not carry portfolio atmosphere or compete with the work. A dark or expressive portfolio must never recolor or dramatize the studio chrome.
- **Loud result.** Put the expressive, memorable outcome in the portfolio and generated website: templates, content composition, typography and presentation belong to the creator's result. Preview and exported sites show that result without leaking into the editor chrome.
- **Atmosphere.** Atmosphere belongs inside portfolio templates, preview content and rendered sites only. Never apply atmospheric backdrops, moods or effects to the studio chrome as a whole.
- **Character.** Limit Character to small brand and template touches. Do not build the studio around a mascot, decorative scene or novelty controls. Founder-specific elements such as the headphone cat remain part of the founder portfolio template, not the general studio chrome.
- **Data.** Use Data only as supporting diagnostics: save state, storage and review feedback, usage and support details. Do not turn the studio into a dashboard of decorative metrics.
- **Visual design status.** **The actual visual design is not yet decided and will be decided later.** This decision sets the genre and follow-through boundaries only. Palette, typography, layout, spacing, component styling, illustration and motion remain open; the provisional starting points in UI-06, existing screenshots and earlier prototypes are historical or tentative, not a completed visual system.

## W03 · Inspect before adopting

Keep a plan to enable **Try website**. Open a modal with a working preview and a separate summary of outcomes, page paths and changed links. Distinguish the selected version and device visually and through pressed states. Switching versions starts at Home. Internal links and browser Back work within the preview. At narrow widths stack the controls and keep the outcome list reachable.

Start on the proposed 1440 px layout. Inspect its 390 px layout to enable Apply. Viewing only the original phone layout does not count. Disable Apply on Original, blocked, stale or unchanged results and during a request. Incomplete features stay visible even when the valid subset is usable. **Revise brief** returns to planning. Discard restores focus and ignores late results. While checkpoint creation is pending prevent repeated Apply, Escape and dismissal. Show interrupted builds and checkpoint failures with retry actions.

### W05 · Compare a selected list

For a selected project list, offer **Project list layout** with **Compact rows** and **Cards**, followed by **Try layout**. Use the existing private comparison dialog. Identify current and proposed layouts, affected objects and changed layout properties. Show a protected or unchanged selection without offering a no-op Apply. Keep links interactive, list order and the header intact. The creator can inspect desktop and phone, discard without saving, or Apply with a “Before layout refinement” checkpoint. A failed checkpoint leaves the comparison available. Changed selection or source requires a fresh comparison. This control does not open external MCP receipts.
