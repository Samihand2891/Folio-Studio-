# 04 · Components and templates

**Confirmed.** Keep Blank and the original Writing starter directly available. D19 expands the catalog with original portfolio designs. Each placement is independent by default. Connecting content requires an explicit choice. First testers edit visually, check the phone layout, save and recover their work, then download a ready-to-host website ZIP.

**Inherited from the [handoff](../context.md).** Preserve the founder's existing portfolio and private material during migration. Keep that design separate from starter content. Existing designs survive template releases.

**Proposed defaults.** The controls below describe a practical beta implementation. The optional examples test the editor's range. The exact catalog size is a working choice.

## CMP-01 · What a creator can add

Use plain categories and a small preview showing what each item does. Let creators add and arrange elements individually. The writing starter uses these same elements. A creator can change or remove individual parts of a section afterward.

| Category | Elements and controls |
| --- | --- |
| Layout | Section, stack, row, grid and freeform group. Change spacing, background, maximum width, alignment and column count using [layout controls](03-layout-and-responsiveness.md). |
| Text | Heading, paragraph, quote and list. Separate semantic heading level from its size. Support emphasis and inline links, including selected words within a sentence. |
| Images and shapes | Photo with fit, crop, focal point, circle mask, caption and description. Rectangle, ellipse, line and divider with fill, border, opacity and corner controls where relevant. Tag decorative items so visitors can skip them. |
| Navigation | Site name or logo, an editable menu, button, social links and contact link. Use the same [link picker](02-editor-and-canvas.md) for pages, sections, external websites and email. |
| Writing | Dated entry, title, introduction, article text and contact links. Compose a list with links to full pages or sections. |

**Beta work samples.** A basic work sample groups an editable title, description and image into a record. It supports the copy, link and unlink actions in CMP-02. This lets testers exercise D08 with a simple block before richer cards exist.

**Optional library additions.** Offer prepared sections such as featured work, photo grids or a portrait diagram. These insert ordinary editable nodes. Specialized project cards, experience rows, skill chips, achievements, role diagrams and activity calendars can extend the general library after their behavior is proven with founder data.

Keep edits inside supported controls. A pasted HTML file, code sample or screenshot can serve as a private reference. It never becomes executable page logic or a flattened substitute for editable text and links.

## CMP-02 · Copy freely and link deliberately

**Confirmed.** Two placements never start sharing edits simply because they show the same portfolio project. Choosing a page or section as a link destination is separate from linking content for synchronized edits.

**Proposed behavior.** A **record** holds content in one site design. A **view** places it on a page. Ordinary text and shapes may hold their own values directly. Show creators the labels **Edit content** and **Style this block**. Give every record-backed placement its own record unless the creator deliberately connects it.

1. Create a project description in Work. Copy the description into a Featured work section on Home. Add an independent detail section on a third page. Changing the title or replacing the image on Home leaves both other placements unchanged. Duplicating a section, page or already linked card always makes independent copies.
2. Select the Home project and choose **Link content**. Pick Work as the source. Show both versions and the fields that will change. Confirm before switching to the source record. Cancel leaves both intact. Preserve the displaced version for undo. The detail page stays independent until separately linked.
3. Once linked, show “Linked in 2 places” with links to those views. Editing the title, source image, result, repository or demo URL updates those two draft placements together. Undo changes both back. Previously downloaded and published websites stay unchanged.
4. Style, layout, ordering, visible fields, crop, display caption, image description and details destination belong to each placement. Home can show a two-column card grid while Work keeps text rows. Changing Home’s crop never changes Work, even when both refer to the same source image.
5. **Unlink** copies the current record to a fresh ID for that placement without altering its visible content. **Remove from this block** removes only the placement. Deleting an underlying record lists all affected placements and requires confirmation. Undo restores the record and bindings. Removing Blog leaves its article records available for reuse.

Keep duplicates independent even when underlying media bytes are deduplicated. Offer manual ordering and optionally sort posts newest first, breaking same-date ties by stored order. Review shows which fields and destinations each included view exposes. Exclude unreferenced and draft-only records from public files. If one record is linked to both a draft page and an included page, the included view still exposes its selected fields. Warn when changing it.

## CMP-03 · Writing and founder compatibility

Use ordinary editable headings, dates, paragraphs, images and links for the writing starter. For existing Folio documents, preserve the fields and behavior below. A new creator does not need all these specialized controls at launch. If a feature cannot be converted, report it in the [migration preview](08-data-and-sync.md), keep the source intact and require resolution before a lossy export.

| Type | Authoring contract |
| --- | --- |
| Post | Title, date, summary, body, optional image and caption, optional link and draft state. Provide visual formatting for headings, lists, links and emphasis. Preserve supported formatting in imported Folio text, including legacy Markdown heading lines. Render safe structured content. |
| Project | Title, summary, result, body, write-up URL, repository, demo, skills and two optional captioned images with descriptions. Show each optional action only when its destination is valid. Use [project interactions](05-interactions-and-motion.md) for details and return. |
| Experience and achievement | Organization or event, role or award, dates, optional logo, description and link. Support a current role without an invented end date. |
| Skills and roles | Ordered chip labels and optional icons. The diagram has one editable root and ordered child labels. Adding a role connects it to the root. Deleting it removes its connector. Retain a readable hierarchy at narrow widths. |
| Activity | Keep imported date and count pairs, an explicitly labeled sample or a screenshot. Live refresh is deferred. Preserve the dark green calendar, month labels, statistic row, total and legend. Omit unsupported metrics and keep missing dates distinct from zero. |

New records begin as drafts. Offer an explicit inclusion action. For included projects require a title and for dated posts require a title, valid date and body. Keep incomplete work editable. In the editor show **Add first item** for empty lists. In public output omit empty lists and their controls unless the creator supplied an empty message. Distinguish an image description from its caption. Missing images or required descriptions link to a repair control in Review.

## CMP-04 · Blank and minimal writing starter

Offer **Blank** and **Writing**. Show desktop and phone previews, included pages and editable sections before applying. A starter contains neutral placeholders marked for replacement. Exclude them from the website until replaced or explicitly adopted. Never seed another tester's design with the founder's profile, contact links, private references or mascot settings.

**Original design.** [Hugo Bear Blog](https://themes.gohugo.io/themes/hugo-bearblog/) loosely illustrates the simplicity the creator wants. Folio supplies its own composition, typography, colors, spacing and sample writing. The beta does not depend on a third-party theme or generator.

**Proposed starting layout.** Use an airy Home page with the creator's name, a short introduction, a small navigation row and an email link. Add a Writing page with clearly dated entries, each linking to an editable article section or page. Keep body text around 65 characters per line on wide screens. Let dates stack on phones. Let the creator change colors, add a photo, rename Writing or remove it altogether. Test readability and editing freedom on both screen sizes.

**Deferred Hugo content option.** Later, consider a separate download of selected [Hugo](https://github.com/gohugoio/hugo) Markdown and associated images. Before building it, decide which fields transfer and how to report unsupported visual layouts. Exclude private references. The website ZIP includes the site's approved media in the beta. It has no Hugo source, import or build requirement.

### Optional design exercises and founder compatibility

| Design | What a tester should be able to build |
| --- | --- |
| Compact developer profile | A dark, text-led page with recent work, expandable experience, technology labels and contact links. Use the local [text-led example](../design-inspirations/demo3.html) for structure. |
| Visual portfolio | A two-column gallery, wrapping skill chips, dated achievements, activity and overlapping portrait diagram. Use the [portfolio PDF](../design-inspirations/Demo1.pdf) pages 2–4 as visual evidence. Its print pages do not imply separate website routes. |
| Project showcase | Feature selected projects on Home, list the entire collection under Work and link to dedicated detail sections. The [fourth local file](../design-inspirations/demo4.html) contains only a redirect. Use the [portfolio destination](https://www.kroszborg.co/) as an example of organization. |
| Founder migration | Preserve Home, Blog, Work, disabled Ask an agent and Hire me in that order. Keep the unfinished About Me, quote, current focus, owner links, activity panel, optional headphone cat, target roles and their saved edits. The disabled item is a navigation placeholder. |

For the portrait diagram, use a freeform group or an optional prepared **Portrait diagram**. Draw one transparent circle with an outline, duplicate it three times, align the four at top, right, bottom and left, and bring a circular portrait to the center front. Edit four independent text labels. Set reading order to portrait then labels. On a narrow phone verify that unreadable overlaps fall back to this order without decorative outlines. Replace one label and confirm it updates both layouts.

## CMP-05 · Change appearance without losing work

- Store template name and version as provenance. Instantiation copies editable nodes into the design. Publishing a new starter version never pushes changes into existing sites.
- Let creators adjust site typography, text and background colors, accent, spacing and corner defaults. Show the affected components before applying a site-wide change. A local override survives a theme change. **Use site style** removes it explicitly.
- As an optional extension, offer a style-only change or adding selected sections to the current page. Preview the result on desktop and phone. Keep existing content, private references and links. Resolve template-internal links to the inserted copies. Flag missing targets instead of inventing pages.
- When additional starters become available, default to a separate private design. Before applying an upgrade to the current design, show affected pages, records, links and overrides. Preserve unmatched work, create a checkpoint, apply as one undoable action and leave the live release untouched. A failed upgrade keeps the prior draft available. See [versions and recovery](08-data-and-sync.md).

**Beta acceptance.** Build a writing site from the starter and a photo-led site from blank. Check independent copies, deliberate linking, a local crop, unlinking and undo in CMP-02. Save and reopen to check that the final links and copies survived. Download the website ZIP, serve it independently and verify the phone layout, entry links and media without studio access.

**Upgrade acceptance when offered.** Change local colors, cancel a section import, then apply and undo a template upgrade. Confirm the original content, colors, record IDs and private notes remain recoverable. Previously downloaded websites stay unchanged.

### T17 · Text editing in M1

In an owned draft select Text or Paragraph and use the inspector to change structure. Heading levels 1–6, paragraph, quote and two list types use the same text. Shift+Enter adds a line, with one list entry per nonblank line. Select a range and use Bold, Italic or Inline link (Ctrl/Cmd+B, I or K). Enter or Done ends editing. Undo reverses a formatting operation separately. Store bounded ranges in UTF-16 offsets, disallow overlap of equal mark types and validate internal destinations. Keep typed content when a format exceeds the limit and suggest splitting the block.

Deselect the object and open Site style to review the scope before applying changes. A block override wins until Use site style clears it. Reopening, Preview and extracted HTML must preserve semantic tags, line wrapping, fonts and destinations. Check these cases through tests/browser/typography.mjs in the app workspace using a disposable local account.

### T23 · Writing v1

A creator with a free design slot selects Writing, browses a navigable Home, Writing index and sample article at 1440 or 390 px, names the design and chooses Use this starter. Cancelling makes no project. Starting instantiates fresh page and node IDs through the same private creation and retry flow as Blank. The workspace card and examples contain only synthetic text. No remote theme, assets or generator are needed.

The introductory heading, paragraph and email button carry separate Sample labels. Edit each one and use Include this item to adopt the displayed content. Unconfirmed edits remain excluded. The example article starts as a sample page. Include this page adopts its visible content. Rename its page to change the entry title, use Entry date for the date, and edit the body as normal flow text. A renamed parent keeps its slug until the creator changes the address separately.

In the page inspector, Add dated entry requires a title, date and nonempty body. Include entry in website is off initially. The operation adds a nested page outside the main menu. Reorder entries in Pages. Each parent lists its dated children in page order. A child links back to its current parent. Dates stack above titles on phones. Review builds the list from included pages only and flags a dated page that lost all body text. Excluding a page also excludes its descendants. An empty list emits no visitor controls. Both directions use regular relative HTML links, including with JavaScript disabled.

### M1 implementation · T22 basic project cards

An admitted creator chooses **Project** to place a new draft or recover an unused project. Edit content sets a shared title, plain summary and one display image. The creator must explicitly include the placement. Unpublished source content cannot be exposed simply by linking. The card also has local controls for summary visibility, destination, description, caption and frame. Uploaded images use the same validation and offline save path as ordinary photos.

**Duplicate independently** creates both a placement and its own record on the chosen page. **Link content** compares the source and current content before confirmation, preserving local fields. Cancelling has no effect. Each linked placement can navigate to the others. Unlink clones the record. Removing a placement leaves unused content available in the Project dialog. Deleting the project lists all placements and removes them and their notes after confirmation. A locked placement prevents deleting all uses or editing shared fields. Undo restores the prior bindings. The website includes only used records and media. A summary hidden everywhere stays out of the reviewed projection.

Verify independent copies, editing, linking, unlinking, deletion impact and the resulting ZIP via `node tests/browser/work.mjs`. The detailed legacy fields in CMP-03 remain separate from this basic card.

### T22b · Project index rows

Select an unlocked project and change **Project layout** under **Style this block**. **Card** is the default. **Index row** uses the placement’s existing v2 column layout. At 560 px of card width or more, the optional image, linked heading and visible summary sit side by side. In narrower rows the summary falls below the title. A missing image leaves the space for text. Preserve the user’s actual crop, caption, links and summary visibility, even when the record is shared. Locked ancestors disable the control. Undo, save and reopen use the regular editor path. Preview, Review and downloaded HTML share the same behavior without requiring scripts. Check the layout and linked placement independently with [work-fit.ts](../app/tests/browser/work-fit.ts) and [work.mjs](../app/tests/browser/work.mjs).

## CMP-06 · Portfolio template library

An admitted creator can browse the collection from My designs, search by name or purpose, filter by category and preview the actual editable composition at desktop and phone sizes. Show a clear way to reset an empty search. Opening or leaving a preview consumes zero design slots. Name the new copy and explicitly choose the starter. Respect capacity and explain how to recover from creation failures. Reuse the same mutation and document for an uncertain retry. Each subsequent deliberate use creates independent nodes, pages and records.

Each entry has a stable lowercase hyphenated ID, display name, category, description, positive version and factory. The [catalog](../app/src/document/catalog.ts) accepts the same editable v2 documents as the manual editor. Retired starters remain readable through the saved document. Future template releases affect fresh copies only. Keep original example details marked as samples and keep user-specific references and uploaded asset identifiers out of bundles.

Study public examples for navigation, density, hierarchy, reading order and mobile behavior. Record source URLs and abstract lessons. Design original compositions with synthetic copy. Never bundle a portfolio owner’s code, names, contacts, images or work claims. Prioritize meaningful variations in content structure over palette variants.

The first collection has nine original portfolios plus Writing. See [research and sources](../app/TEMPLATE-RESEARCH.md). Photography and art studies use editable color fields as placeholders. Use the image tool to add real media. Blank remains a separate entry.
