# 01 · Product requirements and evidence

## PR-13 · Build the finished website

The main creator journey is **Sketch → Describe features → Build → Try → Refine → Review → Download**. The canvas is a simplified arrangement and feature-intent sketch, not the website that gets hosted. Folio takes responsibility for the web design and working interactions and produces the real, reviewed, responsive website. A creator can ask for shareable project details and a compact mobile index without manually constructing each route or breakpoint. The in-web builder and a later external MCP agent are two front doors into this shared pipeline; agents propose and Folio validates and composes, while the creator alone Discards or applies after a checkpoint. See [D20–D22](14-decisions.md), [WEB-01 through WEB-07](15-website-builder.md) and the proposed [MCP service](../MCP.md). The manual authoring journey below remains available throughout. M1 delivers a portable ZIP, M2 adds Folio-managed hosting and rollback, and post-M2 creator-owned cloud deployment adapters remain optional and unscheduled (see [PUB-07](09-publishing-and-export.md#pub-07--creator-owned-cloud-deployment-post-m2-proposed)).

## Who should succeed

**PR-01 · First-time creator.** A student, designer, developer or independent professional with text and images can start, rearrange, preview and download a working site from the interface. They never need to name a CSS property, edit a configuration file, install a theme, buy hosting or ask an agent to finish a page. Going online in beta requires a static host chosen by the creator.

**PR-02 · Returning creator.** A creator sees their latest safe draft, whether it has synced, which version they exported most recently and how to recover earlier work. Interrupted uploads, expired sign-in, a second device and a starter update must never silently overwrite the only copy.

**PR-03 · Visitor.** A visitor on a phone or desktop can follow links, read posts, inspect work, return to the same list position and contact the creator. Public viewing needs no studio account. No public route exposes private notes, unapproved changes or other people's uploads.

**PR-04 · Beta operator.** Run guided sessions with 2–3 people. Issue or revoke access, check service health and usage and investigate a failed save via an opaque request ID. Keep operator access to private content out of routine support. An operator cannot remove a copy from a third-party host. No billing, public signup, shared editing or agency roles in the proposed beta.

## Manual editing and delivery foundation

1. **PR-05 · Enter.** Accept an invitation, sign in and open a private workspace. Returning creators see named designs, last successful sync and last website export. Every workspace offers Blank, Writing and the template library. Add Import existing Folio separately once B14 passes. Provide an obvious way to skip recommendations. No AI dependency.
2. **PR-06 · Start.** Search the gallery or choose a category. Preview pages at desktop and phone sizes. Cancel to return to the same results or name the design and use the template. Starting creates an independent editable copy. Example copy is visibly marked and excluded from public output until replaced or explicitly adopted.
3. **PR-07 · Compose.** On a laptop or desktop, drop a portrait beside text to create columns or above it to stack, arrange photos in a grid, change typography, duplicate a section, link a button to it and choose overlap intentionally. A creator must be able to start from blank and reach the same layout options a starter uses. Expose both ordinary editing and precise controls when needed.
4. **PR-08 · Restructure.** Add, rename, reorder, duplicate and remove pages and sections. Move Projects from Work to Home, remove Blog and add Photos. Show inbound links before deletion, offer retargeting or removal, and keep navigation independent of page order. Distinguish hiding a menu link from excluding a page from publication. A site always has a designated home before publish.
5. **PR-09 · Inspect and save.** Check phone and desktop with real links and interactions. Fix layout locally for the current display while sharing content. Return to the same selection. Save progress and reopen elsewhere once synced. Allow a deliberate portable backup even if a link or layout is broken. Distinguish offline changes from cloud durability.
6. **PR-10 · Take the website home.** Only confirmed breakage blocks website output. Show a repair action that focuses the object. Design warnings permit export. Review the actual saved revision at desktop and phone sizes with included pages, exposed contact details, assets and problems. Choose **Download website ZIP**. Extract it and open the root file offline. Upload the extracted files to a static host if desired. Explain that changing the draft requires another export and replacing the files on that host. Separate the private backup. Never mark an export as live.
7. **PR-11 · Report a problem.** Proposed feedback action identifies the task and optionally includes a short description and diagnostics after review. Exclude draft text, screenshots, AI conversations and attachments by default. A report failure never interrupts editing. Initially a copyable diagnostic summary and a support link suffice.

**PR-13 · Next milestone only.** Review a specific public address and the change from its current release, explicitly publish and open the link signed out. Warn before replacing another live design. New edits stay private. Roll back without replacing the current draft. Offer Unpublish separately. Direct publishing has no effect on independently hosted copies.

## Why the local examples matter

| Evidence | Capability to prove | Boundary |
| --- | --- | --- |
| [PDF example](<../design-inspirations/Demo1.pdf>), pages 1–4 | Compact intro, link row, experience dates, activity, two-column project cards, wrapping skill chips and an overlapping four-circle portrait composition | Print breaks are not separate website pages. The PDF does not establish motion. |
| [Saved text-led site](<../design-inspirations/demo3.html>) | Narrow dark layout, grouped work, expandable experience, technology labels and navigation with custom destinations | Treat saved markup as evidence. Never execute attached scripts as creator content. |
| [Redirect file](<../design-inspirations/demo4.html>) and [linked portfolio](https://www.kroszborg.co/) | Featured entries lead to fuller lists and individual case studies. Copy work samples independently. Share changes only after explicitly linking placements. | The local file contains a redirect only. Search, status monitoring and public chat are separate features. |
| [Hugo](https://github.com/gohugoio/hugo), [content organization](https://gohugo.io/content-management/organization/) and [Hugo Bear Blog](https://themes.gohugo.io/themes/hugo-bearblog/) | Separate content, URLs and presentation. Offer a minimal writing starter with readable narrow text, dates, links and optional work. | Create an original editable starter. Defer Hugo source management. No theme installation or rendering dependency. |
| [Current editor](../Editor.png), [earlier layout](../PPT.png), [detail view](../Work.png) | Familiar page thumbnails, visible selection, inline edits, properties and functional preview | These are historical captures. A creator's saved design takes precedence. |

Reference assets demonstrate capabilities. Ship original examples with replaceable content and licensed media. Do not distribute the reference authors' names, contact details, photos, claims or source code as starter data. Keep the product usable if the inspiration folder is absent.

## Compatibility for Sammihan

**PR-12 · Owner migration.** Preserve the local author's site as a private import. Keep Home, Blog, Work, reserved Ask an agent and Hire me in the original order. The reserved item is an unavailable navigation label. The v1 file contains four editable pages. Keep the unfinished biography, owner-written content, photo, quote, focus, social links, post dates, inline articles, project details and captions. Preserve interests as interests. Do not elevate ASIC verification, inference architecture or ML interests to job history. Preserve the editable [branch diagram](../Roles.png), [cat settings](../Headphones.png) and [green activity panel](../GitHub-panel.png). The [older Skyline](../Home-refined.png) is rejected. Never seed another account with these private details.

## Prototype audit

Static inspection of [index.html](../index.html), [history](../ChangeLog.md), [earlier decisions](../Decisions.md) and [flow notes](../Flow.md) found the following. This is a code audit. Browser data and the user's running localhost were not inspected.

| Existing behavior | Gap to close |
| --- | --- |
| Four names, array indexes, fixed navigation, 960px canvas and preview transform | Stable IDs, editable navigation, true reflow, mobile overrides and migration preview |
| Inline text, image replacement, shape, card, skill, drag, resize, layer ordering, zoom and 40-entry undo | Multi-selection, groups, snapping, reliable keyboard equivalents, command boundaries and durable versions |
| Local storage fallback, 550 ms delayed IndexedDB write and separate JSON export | Crash recovery, account isolation, cloud acknowledgements, conflict handling and explicit handoff from the original origin |
| v1 loader checks four pages, finite geometry and some data URLs | Full bounded schema, asset checks, preservation of unsupported source data and server validation |
| Post expansion, project dialog, mascot, role connectors, heat panel and imported counts | Shared responsive renderer, accessible controls, accurate calendar gaps and verified sources |
| Page-level notes and screenshots | Private component references, explicit inclusion in backups and exclusion from releases |
| No hosted account, publish backend or model endpoint in the supplied file | Prove hosted isolation and release recovery before widening access |

## First trial

Guide 2–3 creators through starting a design, changing a section, reopening their work and downloading a working website. Record what they expected, where they hesitated, which hints helped and what failed. Compare the blank and writing paths. Set no completion time or pass-rate target. Fix and repeat any task that loses a confirmed save, crosses workspace boundaries or leaks private content. See [the facilitator script](12-testing-and-acceptance.md#qa-03--guided-trial).
