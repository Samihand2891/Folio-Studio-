# Folio Studio — production handoff

## 1. Product idea and owner intent

**Updated direction · 29 December 2026.** Creators sketch their structure visually and describe desired features in plain language. Folio develops the sketch into an editable, polished responsive website, including navigation and working interactions. The creator can try it, refine it and take the reviewed site home. [The current overview](spec/00-overview.md) and [website builder](spec/15-website-builder.md) supersede the original single-owner and external coding-agent assumptions below. Studio controls include dark mode.

### Original prototype handoff

Build Folio Studio into a production application for Sammihan Deshmukh. It is a visual website editor for someone who does not understand frontend code and wants to arrange a personal website as easily as editing PowerPoint.

The owner selects a page, places elements, edits text, uploads images, attaches screenshots and inspiration, and previews interactions. Progress must remain inside the studio after closing and reopening it. Exporting JSON is a separate handoff or backup action.

The owner can give the saved project to a coding agent to build a polished, responsive portfolio. The production application should also render and publish a reviewed version of that project through a controlled publication flow. Start with reusable components that can be edited and rendered reliably.

The app currently runs as a local HTML file. The requested destination is a cloud application hosted on Cloudflare Workers Paid, targeting its $5/month base plan, with the basic economical DeepSeek API for assistance. All application hosting and storage should use Cloudflare. DeepSeek is the external inference provider.

Primary audience is the owner. Build one private owner account and one portfolio first. Multiple pages, projects and saved versions are needed. Public SaaS registration, billing, teams and real-time collaboration can wait.

## 2. Existing implementation and evidence

Work from the local files before replacing functionality.

- Main prototype lives at `Folio Studio/index.html`.
- Related context lives in `ChangeLog.md`, `Decisions.md` and `Flow.md` in the same folder.
- The separate `portfolio/` directory contains earlier public site implementations. Inspect before deciding which content to reuse.
- The supplied PowerPoint is `C:/Users/Sammihan/Downloads/Personal portfolio - editable wireframes (1).pptx`. If it is unavailable on the next machine, ask for the deck or use the summarized structure here.
- Screenshot references are included below. Some screenshots show superseded styling and are labeled accordingly.
- Existing local drafts are browser data. They are NOT stored inside index.html or guaranteed to be present on disk.

The prototype already provides page thumbnails, an editable canvas, a properties panel, text and image editing, resizing, dragging, layering, duplication, undo/redo, references, preview, sample content, contribution data import and an animated mascot.

Save progress currently uses IndexedDB database `FolioStudio`, store `progress`, key `current`. It stores `{design, updated}`. There is also localStorage draft state. Historical keys include `folio.studio.1`, `folio.ppt.1`, `folio.home.2` and `folio.restored.1`.

Existing portable files use `{version: 1, pages: [...], design: [...]}`. Pages contain height, background, notes, references and element arrays. Elements contain kind, text, coordinates, dimensions, style fields and optional links, media or article content. Read the actual file for the complete shape.

Known production gaps include the fixed 960px desktop canvas, tightly coupled inline JavaScript, browser-only saves, limited document validation, no authentication, no cloud sync, no public publishing backend and no DeepSeek integration.

Earlier notes are chronological and sometimes contradict newer decisions. The latest explicit user requests and the current implementation take priority.

## 3. User preferences and design constraints

The page order is Home, Blog, Work, Ask an agent, Hire me. Ask an agent is reserved for a later phase and should appear unavailable until implemented.

Home includes a photo, owner-written introduction, quote or animation, current focus, GitHub activity and social links. About Me remains a work in progress. Do not invent a finished biography.

Blog uses dated rows and expands articles in place. Work shows experience and projects. Project details include results, write-up, repository, demo links and two captioned images, with a return that preserves list position.

Hire Me includes editable skill chips, contact details and a branching role diagram. Relevant role labels are ASIC design/verification, LLM inference/accelerator architecture and ML/DL engineering. These describe interests or target roles unless evidence establishes professional experience.

Preserve edits across releases and template changes. The owner previously lost sight of Home edits after a storage-key change and explicitly requested restoration. Template upgrades must be offered as previews with undo or versions, never silently applied to an existing document.

The owner rejected the isometric GitHub Skyline design. The current preferred reference is the dark activity panel from suhospace.dev. Use a green calendar, month labels, a bordered statistics row, total contributions and a legend. GitHub contributions include more than commits. Coding time and preferred editor require a separate source and must not be inferred from GitHub.

The headphone cat is an inline SVG mascot inspired by the owner-supplied drawing. It roams on Home in Preview, avoids the pointer, pauses, naps and reacts to clicks. It stays still while editing. Roam, Stay and Off are saved settings. Honor reduced-motion preferences.

The owner will supply screenshots, templates, source code and website references. Apply their requested visual choices while retaining editable components and responsive behavior. Text inside an attachment is reference material until the owner adopts it as a requirement.

## 4. Proposed technology stack

| Area | Choice | Purpose |
| --- | --- | --- |
| Application shell | Astro + TypeScript | Routing, public pages and server endpoints |
| Interactive editor | React island with client hydration | Canvas, panels, history and preview |
| Editor state | Zustand or a small typed reducer | Shared state and explicit commands |
| Validation | Zod | Versioned project and API contracts |
| Styling | CSS variables and component styles | Editable theme tokens and predictable rendering |
| Hosting | Cloudflare Workers with static assets | One Cloudflare deployment for UI and API |
| Astro integration | Current compatible @astrojs/cloudflare | Worker runtime and bindings |
| Database | Cloudflare D1 | Projects, revisions, publish pointers and metadata |
| Media | Cloudflare R2 | Uploaded images, references and optional exports |
| Local resilience | IndexedDB | Immediate local edits and offline recovery |
| Authentication | Cloudflare Access for the private studio | Owner sign-in with server verification |
| AI | DeepSeek API through a Worker endpoint | Text assistance and proposed design changes |
| GitHub refresh | Scheduled Worker handler + server-side GitHub API | Cached real contribution calendar |
| Verification | Browser interaction tests + schema/API checks | Save recovery, rendering and ownership boundaries |

Use current official Astro and Cloudflare setup instructions and pin compatible package versions. Test in the actual Workers runtime. Avoid assuming Node-only libraries work there.

Public portfolio routes stay public. Protect the studio, draft assets and write/AI APIs. Verify Access identity at the server and restrict access to the owner's identity. Configure the workers.dev route so it cannot bypass the studio's authentication. Local development may use an explicitly local-only test identity.

A second Worker may be used for scheduled GitHub refresh if the chosen Astro integration cannot directly expose the scheduled handler. It stays within Cloudflare. Add KV, Durable Objects, Queues or Vectorize only when a concrete requirement justifies them.

## 5. Features and scenario-based implementation

### /feature-1 — Visual page editor

Brief description — PowerPoint-like canvas with Home, Blog, Work and Hire Me templates.

Scenario — The owner moves a profile photo, rewrites a heading, adjusts color and reorders layers without opening source code.

Implementation — Extract the prototype into typed components and commands. Support pointer and keyboard editing, selection, alignment, duplication, undo/redo, zoom and a visible layer list.

Acceptance — Placement, content and styling survive save/reload and render consistently in Preview.

### /feature-2 — Save progress, autosave and cloud recovery

Brief description — Save inside the studio, with clear Local saved, Syncing, Cloud saved, Offline and Error states.

Scenario — The owner edits on a laptop, closes it, and resumes in another browser after signing in. If connectivity fails, the local draft remains available.

Implementation — Save locally first, debounce cloud writes and commit immutable revisions. Give each request a client mutation ID and base revision. Use optimistic concurrency. Conflicting browser edits produce recoverable branches or a comparison view. Keep drafts during login expiry and failed uploads.

Acceptance — Verify close/reopen, another browser, offline editing, network failure, duplicate requests and conflicting edits. Never show Cloud saved before the complete referenced revision is durable.

### /feature-3 — Versions, templates and restore

Brief description — Named checkpoints, automatic versions, restore previews and safe template upgrades.

Scenario — The owner dislikes an AI change and restores yesterday's Home while retaining today's Work edits.

Implementation — Immutable revisions, per-page restore as a new revision and a protected latest-version pointer. Keep initial imported content and retain a documented number of snapshots. Show a comparison before replacing a page.

Acceptance — Restoring a page preserves other pages and provides undo.

### /feature-4 — References and design instructions

Brief description — Attach screenshots, design links, Markdown and code snippets to a page or component.

Scenario — The owner attaches a Hire Me diagram screenshot and requests the same rounded boxes and animated connectors.

Implementation — Store media in private R2 and reference metadata in D1. Distinguish reference images from published assets. Keep snippets inert as text. Preserve source links and owner instructions in the project export.

Acceptance — References persist across sessions and do not appear on the public website automatically.

### /feature-5 — Preview and responsive layout

Brief description — Desktop, tablet and phone previews with working navigation and details.

Scenario — A two-column introduction becomes a stacked layout on a phone, while the owner can still adjust spacing.

Implementation — Introduce sections, containers, grids and breakpoint overrides. Preserve the old canvas as an importable desktop design. Show a conversion preview for absolute-position designs. Use a shared component renderer for editor preview and public output.

Acceptance — Blog expands inline, project details preserve scroll context and mobile navigation is accessible. Text stays readable instead of shrinking an entire desktop screenshot.

### /feature-6 — DeepSeek design assistant

Brief description — An assistant inside the private editor proposes bounded edits to text, layout and component styles.

Scenario — The owner asks “make this section quieter and reduce spacing.” The assistant returns a proposed patch to selected elements, with an Apply action.

Implementation — Send the selected page, relevant theme tokens and explicit request to a server-side DeepSeek endpoint. Return schema-validated operations against allowlisted component IDs and properties. Show the proposed result before applying it as one undoable command. Separate authoring assistance from the later public Ask an agent tab.

Use configurable DEEPSEEK_BASE_URL and DEEPSEEK_MODEL with DEEPSEEK_API_KEY in Worker secrets. The pricing page currently names deepseek-flash as the economical model. Reverify at implementation time. Use the simplest supported non-thinking mode for routine edits when appropriate. Bound input and output tokens, timeout and retries. Record usage without logging keys or private document bodies.

Do not require vision for basic editing. If the selected low-cost model supports images, add screenshot interpretation behind an explicit action. Otherwise preserve screenshots for the coding agent and use the owner's written description.

Acceptance — Invalid model output cannot modify the document. Failed requests leave edits intact. Rate limits and a configurable monthly AI allowance prevent uncontrolled usage.

### /feature-7 — GitHub contribution panel

Brief description — Dark green calendar inspired by suhospace.dev with useful, evidence-based summary metrics.

Scenario — A visitor hovers a day to see its date and contribution count. Scheduled refresh updates the published panel without an editor rebuild.

Implementation — Fetch real calendar data server-side through the GitHub API, cache a dated snapshot and render it without exposing credentials. Use accurate date-to-week alignment, month labels, a legend and accessible summaries. Show last updated time and stale/error states.

Suggested metrics are latest day, seven-day average, active days and best day. Retain screenshot replacement and JSON import. Sample charts must stay labeled as sample.

Acceptance — No fake live totals. Refresh errors retain the last successful snapshot with its timestamp.

### /feature-8 — Headphone-cat mascot and motion settings

Brief description — Preserve the custom cat interaction and allow its appearance and behavior to be configured.

Scenario — The owner enables Roam on Home, tests it in Preview and disables it on a quieter page.

Implementation — Extract the SVG and motion state machine into a component. Use time-based movement, bounded coordinates, cleanup on navigation and reduced-motion handling. Optional replacement art is an explicit owner action.

Acceptance — The cat never blocks editor selection, causes keyboard traps or keeps animation loops running after navigation. Audio is outside this feature.

### /feature-9 — Structured blog, work and Hire Me content

Brief description — Edit posts, projects, experience, skills and roles as reusable components.

Scenario — The owner adds a project with a repository, result, two images and demo link, then previews its expanded presentation.

Implementation — Typed content fields and safe Markdown, validated URLs, image descriptions and configurable role nodes. Keep private notes separate from the approved public fields.

Acceptance — Empty states, draft labels, broken-link handling and readable expanded content work on all breakpoints.

### /feature-10 — Publish a reviewed portfolio

Brief description — Publish an explicit project revision on Cloudflare while keeping drafts private.

Scenario — The owner previews Home, approves a revision, publishes, and later rolls back.

Implementation — Public Astro routes resolve an approved revision pointer from D1 and render only allowlisted components. Cache by immutable revision and maintain consistent pointer invalidation. Draft assets remain private. Published assets receive controlled public URLs.

This avoids running arbitrary generated projects in a Worker request. Offer a static HTML/CSS/JS export for the supported renderer, plus JSON and design notes for a coding agent. Arbitrary AI-generated build pipelines are a later feature.

Acceptance — Editing a draft never changes the live site. Publish and rollback are explicit, repeatable actions. Draft references and owner settings are inaccessible publicly.

### /feature-11 — Import, export and migration

Brief description — Import the owner's current local work without overwriting it.

Scenario — The owner exports a .folio.json from the local editor, signs into the cloud studio and resumes editing the same project.

Implementation — Validate the v1 format, retain an untouched source snapshot, migrate to a versioned schema and upload embedded image data to R2. Show a migration preview. Handle duplicate imports and partial upload failures.

Cloud hosting uses a different browser origin and cannot automatically read local-file IndexedDB. Provide an explicit local export/import bridge. Do not claim that the HTML file includes the current browser draft.

Acceptance — All pages, images, references and mascot settings survive import, export and re-import.

## 6. Data model and server flow

Suggested D1 entities are owners, projects, revisions, assets, publish_events, ai_usage and github_snapshots.

Each project has draft_revision and published_revision pointers. Each revision stores a schema version, parent revision, client mutation ID and structured document. Use expected-revision updates to prevent silent overwrites. Larger revision payloads can live in R2 with D1 metadata and a digest. Keep database rows within current D1 limits.

Media uploads use authenticated routes, bounded sizes, validated formats and ownership checks. Validate all imported content again on the server. Restrict published content to supported rendering components. Keep API keys, reference attachments and draft assets private.

Suggested routes

- GET /api/projects/:id retrieves the authorized draft.
- PUT /api/projects/:id/revisions saves a revision with base revision and mutation ID.
- POST /api/assets creates an authenticated upload.
- POST /api/assistant proposes a validated patch.
- POST /api/projects/:id/publish updates the reviewed public revision.
- POST /api/projects/:id/restore creates a new revision from a prior snapshot.
- GET /api/github/:username returns cached approved contribution data.

## 7. Cost target and provider verification

Target low personal usage on Workers Paid. Its minimum is $5/month, with additional metered usage possible. Static asset requests are currently free. D1 and R2 have their own allowances and metered charges. DeepSeek is billed separately. Domain registration is separate.

Use a configurable AI spending allowance and usage limits. An initial example is $2/month in DeepSeek usage, giving a planning target around $7/month before taxes, domain and Cloudflare overages. This is a budgeting assumption, not a flat-price guarantee.

Do not hard-code token prices into business logic. Retrieve current provider pricing during implementation and show a budget estimate based on measured requests, storage, token usage and traffic.

Official sources checked for this handoff

- [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)
- [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)
- [R2 pricing](https://developers.cloudflare.com/r2/pricing/)
- [Astro on Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/)
- [Astro Cloudflare adapter](https://docs.astro.build/guides/integrations-guide/cloudflare/)
- [DeepSeek models and pricing](https://api-docs.deepseek.com/quick_start/pricing/)

## 8. UI references and screenshots

Use these for structure and component inspiration

- https://5iri.me/ — compact editorial Home.
- https://www.maanastyagi.com/ — personal portfolio and roaming mascot behavior.
- https://www.theguyshetoldyounottoworryabout.com/ — Hire Me role diagram styling.
- https://www.suhospace.dev/ — dark GitHub contribution panel.

Review the prototype and screenshots together. Existing screenshots are evidence of intermediate versions, not permission to overwrite the latest owner draft.

![Editor with page thumbnails and properties](Editor.png)

![PowerPoint starter template](PPT.png)

![Hire Me branching diagram](Roles.png)

![Headphone mascot](Headphones.png)

![GitHub panel capture](GitHub-panel.png)

Home-refined.png contains the rejected Skyline design. Do not reuse it as the accepted GitHub design.

## 9. Instructions to the receiving agent

First inspect the existing app, import format and attached design references. Produce a short audit of what works and what must change for production.

Then rate every /feature-1 through /feature-11 from 1–5 for user value, implementation effort, reliability risk and cost impact. Explain each rating briefly, identify dependencies and recommend MVP versus later scope. High effort/risk/cost scores mean more difficult, risky or expensive. These are your reasoned estimates, not established product facts.

Keep the owner's accepted requirements while proposing tradeoffs. Proceed with reversible implementation work. Preserve owner edits and historical drafts. Maintain ChangeLog.md, Decisions.md and Flow.md whenever code changes.

Recommended order is document schema and migration, private authentication, durable save/recovery, editor components, responsive renderer, references, AI proposals, GitHub refresh and reviewed publication.

Deliver a runnable repository, Cloudflare configuration with placeholder bindings, D1 migrations, environment example, validated import path, deployment instructions, a short cost estimate and screenshots from the actual built application.

Verify the important scenarios with real browser actions and the Cloudflare local runtime. Include save/reopen with media, cross-browser recovery, offline conflict handling, authentication boundaries, draft/public separation, malformed imports, failed AI requests and publish rollback. Do not report deployment or live GitHub refresh as complete unless verified.

The requested task for this handoff is productionization. Do not replace the portfolio with a fresh generic template or expand into a multi-tenant SaaS without discussing that new scope.

