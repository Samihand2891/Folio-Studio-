# 00 · Folio Studio product specification

**Working draft · 29 December 2026 · hosted beta.** This set describes intended behavior. No production service, deployment, user test or migration is certified by these documents.

Folio turns a rough visual outline and a plain-language feature brief into a polished, working website. The canvas is a simplified arrangement and feature-intent sketch, not the website that gets hosted. Creators arrange content like a presentation, explain what visitors should be able to do, then try and refine an editable responsive site. Folio handles visual hierarchy, typography, navigation, interactions and mobile composition. The creator can protect intentional choices, revise a section and download a reviewed site for independent hosting. See [the website builder](15-website-builder.md).

The in-web builder and an external MCP agent are two front doors into one shared pipeline: sketch plus brief → constrained proposal → Folio validation and deterministic composition → private preview → creator Discard or checkpointed Apply → edit the real website → Review → ZIP. Agents propose; Folio executes and the creator alone decides. See [D20–D22](14-decisions.md) and the proposed [MCP service](../MCP.md).

**Genre direction · D23.** Loud is the product genre; Quiet is the studio chrome — “Quiet workbench, Loud result.” Atmosphere belongs inside portfolio templates, Character only in small brand or template touches, and Data only as supporting diagnostics. The actual visual design is not yet decided and will be recorded later; existing tentative interface notes are not a final visual system.

**Local implementation status.** W01 supports private planning. The separate [W02 API](../app/WEBSITE-API.md) can generate a portfolio proposal from a saved design using local deterministic rules, with no AI or provider key. W03 connects this API to Try website and checkpointed adoption. [MCP-01](../app/MCP-LOCAL.md) provides isolated synthetic client reads. W04 and W05 cover scoped layout refinement. The [thumbnail fallback](03-layout-and-responsiveness.md#t22c--missing-thumbnail-fallback) keeps the authored frame stable on load failure. The [MCP-02C client](../app/MCP-CLIENT.md) can submit and reopen private receipts in a separate synthetic Worker. Importing these proposals into studio and independent B15 evaluation remain open. Hosted agent access and deployment adapters remain deferred.

## What the owner has decided

| ID | Commitment | Consequence |
| --- | --- | --- |
| D01 | Host the product so a small group can try it before wider commercialization. | Protect each tester's work from every other tester. Continue to support the owner's existing local work. |
| D02 | Let ordinary content reflow and support deliberate overlap inside freeform groups with phone adjustments. | Let the creator see what a drag will do. Never shrink an entire desktop site to fit a phone. |
| D03 | Offer a blank start or suggested template. Let creators freely manage pages, sections and links to either. | Remove fixed page indexes and hard-coded menus from the general product. |
| D04 | Let a creator review desktop and phone, publish directly from Folio and roll back. | In the hosting milestone, creators can go live within Folio. D09 sets the order. |
| D05 | Testers receive a working mockup to host themselves. | Provide a complete website ZIP that works without a build or Folio account. |
| D06 | Offer a simple writing starter and consider access to Hugo Markdown and images. | D10 and D11 refine what belongs in beta. |
| D07 | Keep layered compositions when they fit, otherwise use an editable mobile stack. | Keep the creator's original design and any custom phone arrangement. |
| D08 | Every placement is independent by default. | Offer a separate, explicit Link content action. |
| D09 | Hosted editor and ZIP first. Direct Folio hosting and rollback follow in the next milestone. | Download is the beta finish line. An export never changes a live site. |
| D10 | Treat Hugo file handling as an extra. | Defer imports and exports of Hugo source. |
| D11 | Use Bear Blog loosely. Design independently. | Build an original writing template with editable parts. No pixel-match requirement. |
| D12 | Prioritize blank and template starts, visual editing, phone layout, save and recovery, and self-hosting. | The initial editing trial defers external model calls and live integrations. D18 establishes the core builder direction. |
| D13 | Guide every drop. Beside creates columns, above or below stacks, Freeform permits overlap. | Preview the placement before committing it. |
| D14 | Author on a laptop or desktop, including phone layout adjustments. | The finished website works on phones. Mobile authoring is outside beta. |
| D15 | Block confirmed breakage, explain and jump to the problem. | Design warnings allow export. Private backup remains available. |
| D16 | Begin with 2–3 guided testers. | Record obstacles and hints before considering time targets. |
| D17 | Add dark mode to the studio. | Studio appearance is independent of portfolio styling. |
| D18 | Make visual structure plus a natural-language feature brief the inputs to a website builder. | Folio designs and implements a polished responsive site. Provider choice and delivery date remain open. |
| D19 | Expand the library with original portfolio starters informed by public website research. | Preserve Blank and Writing and add independent editable designs for different professions. |
| D20 | Treat the canvas as a sketch of arrangement and feature intent, not the hosted website. Two front doors—the in-web builder and an external MCP agent—share one constrained-proposal, Folio-validation, private-preview and creator-approval pipeline. | Agents and future models propose only; Folio composes and validates; creators alone Discard or Apply. Apply requires a checkpoint and stays undoable. Agents cannot edit, apply, publish, mark checks passed or export. W03 has no direct pre-Apply preview editing. |
| D21 | Use creators' own agents only through external MCP clients and their own provider plan. Reject consumer-plan login and token forwarding inside Folio. The in-web deterministic builder works without AI; optional BYOK or an owner-funded capped trial come later, and DeepSeek is not promised as free. | No consumer-plan credentials or agent-plan tokens enter Folio. Paid trial funding and caps remain open decisions; no model call occurs on the local deterministic path. |
| D22 | M1 ships portable ZIP first and M2 adds Folio hosting with rollback. Optional post-M2 creator-owned cloud deployment adapters are proposed and unscheduled; only final reviewed static sites qualify. | Any future adapter needs explicit publish consent, least-privilege encrypted revocable credentials deleted on closure, immutable artifacts, rollback/history, provider billing to the creator and no agent auto-publish. Dynamic services remain unavailable. |
| D23 | Set the app genre to Loud product with Quiet studio chrome — “Quiet workbench, Loud result.” | Atmosphere lives inside portfolio templates, Character is limited to small brand or template touches, and Data is supporting diagnostics only. The actual visual design remains to be decided later. |

**First trial.** One tester starts blank, adds a gallery, moves it to Home, draws a layered portrait, reviews the phone result and downloads the site. A second creator chooses the writing starter and edits a dated post list. Each reopens their own work and can upload the extracted files to an ordinary static host. Neither sees the other's drafts.

**Next milestone.** Let creators publish to a Folio address and switch back to a previous release while keeping newer edits. Only Folio-hosted releases are under Folio's control. Creator-owned cloud deployment adapters remain a later, optional proposal; see [publishing](09-publishing-and-export.md#pub-07--creator-owned-cloud-deployment-post-m2-proposed).

## How to read this set

- **Confirmed** means D01–D23 or an explicitly approved later decision in the [decision register](14-decisions.md).
- **Inherited** means a compatible direction from the [handoff](../context.md), such as preserving local drafts, keeping reference notes private and using Cloudflare. The new audience supersedes its single-owner boundary. Owner preferences stay with the owner's design.
- **Proposed** covers remaining design details, schedules, numerical limits, estimates and implementation choices, even when written as requirements or acceptance tests. They make the draft testable. They are open to revision. A preselected answer or silence never counts as approval.
- **Deferred** preserves a capability outside the proposed first release. **Observed** describes evidence from the local prototype or a reference, never a promise about the hosted app.

Read the files in order for a full change review. Resolve conflicts in the decision register and affected chapters together. See [agent instructions](../AGENTS.md).

| File | Decision or behavior it owns |
| --- | --- |
| [01 Product requirements](01-product-requirements.md) | Personas, beta journey, scope, evidence and benchmarks |
| [02 Editor and canvas](02-editor-and-canvas.md) | Author actions, commands, selection and undo |
| [03 Layout and responsiveness](03-layout-and-responsiveness.md) | Placement, inheritance, fallback and screen widths |
| [04 Components and templates](04-components-and-templates.md) | Editable building blocks, content identity and starters |
| [05 Interactions and motion](05-interactions-and-motion.md) | Visitor behavior, presets and reduced motion |
| [06 UI design](06-ui-design.md) | Workspace structure, controls and feedback |
| [15 Website builder](15-website-builder.md) | Core product journey from visual outline and feature brief to a finished, editable site |
| [07 AI assistant](07-ai-assistant.md) | Optional author requests and validated proposals |
| [08 Data and sync](08-data-and-sync.md) | Document, local durability, revisions and migration |
| [09 Publishing and export](09-publishing-and-export.md) | Release review, delivery, rollback and portability |
| [10 Architecture](10-architecture.md) | Runtime boundaries, interfaces and environments |
| [11 Security and costs](11-security-and-costs.md) | Trust boundaries, limits and operating budget |
| [12 Testing and acceptance](12-testing-and-acceptance.md) | Cross-feature scenarios and evidence |
| [13 Milestones](13-milestones.md) | Delivery order, dependencies and release gates |
| [14 Decisions](14-decisions.md) | Confirmed choices, open questions and recommended answers |

The root [MCP service proposal](../MCP.md) and its [post-W02 review](../MCP-review.md) are separate proposed design notes, not an approved spec chapter, schedule or implementation claim.

## Vocabulary

A **workspace** is one creator's private boundary. A **site project** is an editable website design. A **portfolio project** is a work sample, such as a hardware build, shown within that design. A **page** has its own address. A **section** has an anchor inside a page. A **view** displays content, for instance a featured row or card. A **theme** supplies style choices. A **starter** supplies editable structure and optional examples.

A **draft** is work in progress. A **revision** is an immutable saved state. A **checkpoint** is a retained revision the creator can recognize. A **proposal** is an untrusted suggested change from an agent or builder relative to an exact saved revision; Folio validates and previews it privately, and it does not touch the draft until the creator explicitly applies it after a checkpoint. A **release** is the approved public rendering of a particular revision. The **live pointer** chooses which release visitors see. Saving, restoring a revision and changing the live pointer are separate actions. A **website ZIP** is a portable copy of reviewed visitor files. A **Folio backup** is private editable material. Neither implies the website is online.

M1 local implementation defaults for [revision retries](08-data-and-sync.md#t05--local-revision-contract) and [private images](08-data-and-sync.md#t08--local-private-image-contract) support D01 and D12. Check the ledger for separate staging and evaluation gates.

T25 makes [checkpoint and restore](08-data-and-sync.md#t25--checkpoint-and-restore-protocol) available to the private editor. Compare before replacing a draft and preserve its current head. This is part of D12 recovery, independent of M2 release rollback.

The [comparison dialog](06-ui-design.md#t26--resolve-competing-edits) preserves both versions after a stale save. D12 recovery remains separate from website delivery.

T24 adds a [repair loop](06-ui-design.md#t24--measured-review-and-repair) to M1 Review. Confirmed clipping and inaccessible labeled actions block website preparation; uncertain overlap and external destinations warn. Private recovery remains independent of these checks.

T27 exposes retained history and named checkpoints with a visual restore preview, cancellation and one-step undo. Restoring Home preserves unrelated pages and downloaded websites; see UI design and B08.

**T28 · Local v2 recovery · 2026-12-29**

A creator can recover a private design without a website review. The local Worker exports an editable v2 backup and restores it into a new design. The [recovery contract](../app/BACKUP-API.md) is separate from visitor ZIP delivery. Legacy imports and publishing remain outside this flow.

**T30 · Local workspace operations · 2026-12-29**

Creators can check workspace usage, see which retained items occupy space and request cleanup. Private backups remain available at capacity. See [safeguards and closure](11-security-and-costs.md) before testing account removal.

T29 provides explicit private device/cloud backups and new-design v2 restore, independent of Review. Segmented sets retain verified originals separately. Incomplete sources remain labeled and cannot justify discarding device recovery.

### Local connector status

[MCP-03 and MCP-03C](../app/MCP-CLIENT.md#try-oauth-locally) exercise local OAuth and a private proposal roundtrip with synthetic designs. Only the creator can adopt work. Studio receipt integration, external clients and hosting remain separate from the M1 ZIP.
