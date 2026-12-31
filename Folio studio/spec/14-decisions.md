# 14 · Decision register

Updated 30 December 2026 with the app genre direction. D01–D23 are the owner's decisions. More recent answers refine earlier answers. Keep this record and the affected working requirements aligned. The [overview](00-overview.md) is the short scope summary.

## Confirmed answers and consequences

| ID | Decision | What it rules out or changes | Acceptance evidence |
| --- | --- | --- | --- |
| D01 | Commercial direction, hosted test with a few people first | Supersedes the handoff's single-owner production boundary. Public registration and billing remain outside the proposed trial. | B01, B11 |
| D02 | Reflow ordinary content and allow intentional freeform layers | A fixed 960 px desktop screenshot scaled down for phones cannot be the responsive output. | B03, B04 |
| D03 | Blank or suggested start, free page and section changes, links to both | Four pages belong to one existing portfolio. New sites can have one page or many. | B02, B06 |
| D04 | Direct reviewed publishing with desktop and phone review and rollback | Remains a product goal. D09 establishes its release order. | QA-04 |
| D05 | Testers should receive a working mockup they can host | The output has to run independently of the studio. | B10 |
| D06 | A Bear Blog–inspired option and access to Hugo Markdown and pictures | Keep the writing use case. D10 and D11 narrow the source and visual requirements. | B06, CMP-04 |
| D07 | Keep a layered composition when readable. Otherwise supply an editable stack until the creator arranges Phone. | Retain the original layout and content. Avoid a mandatory second design pass. | B04 |
| D08 | Placements independent by default. Linking is an extra action. | Supersedes the initial shared-record recommendation. Reusing image bytes does not share edits. | B05 |
| D09 | Hosted editor plus ready-to-host ZIP first, Folio publishing and rollback next | M1 has no public-site creation, handle reservation or live rollback. A third-party host controls its own copies. | B10, QA-04 |
| D10 | Hugo Markdown and images are additional features | Defer the exchange format. The working ZIP still includes all necessary display media. | B10, CMP-04 |
| D11 | Treat Bear Blog as loose inspiration | Use an original writing design. No visual clone, bundled third-party theme or Hugo build required. | B06 |
| D12 | Prioritize Blank, Writing, visual editing, phone layout, save and recovery and website downloads | The initial editing trial defers external model calls and live integrations. D18 establishes the core builder direction. Owner-only components do not dictate every new user's design. | B01–B13 |
| D13 | Show a live guide. Drop beside for columns or above and below for stacking. Select Freeform for overlaps. | A creator need not configure a grid before placing the first photo. | B03 |
| D14 | Desktop or laptop editing, including phone layout. Finished websites usable on phones. | Mobile authoring is outside M1. | B04, B13 |
| D15 | Block only confirmed breakage and explain the repair at its source | A design warning never blocks website export. Private recovery remains available. | B09, B12 |
| D16 | Guide 2–3 people and discover obstacles before setting a time goal | Replaces the suggested larger timed usability test. | QA-03 |
| D17 | Add dark mode to the studio. | Studio appearance is independent of portfolio styling. | B13 |
| D18 | Make visual structure plus a natural-language feature brief the inputs to a website builder. | Folio designs and implements a polished responsive site. Provider choice and delivery date remain open. | B15 |
| D19 | Expand the library with original portfolio starters informed by public website research. | Preserve Blank and Writing and add independent editable designs for different professions. | B16 |
| D20 | Treat the canvas as a simplified arrangement and feature-intent sketch, not the hosted website. The in-web builder and an external MCP agent are two front doors into one pipeline: sketch plus brief → constrained proposal → Folio validation and deterministic composition → private preview → creator Discard/feedback or checkpointed Apply → edit the real website → Review → ZIP. | Agents and future models generate only bounded proposals. Folio's deterministic website builder validates and composes execution; creators alone Discard or Apply. Apply requires a checkpoint and remains undoable. Agents never edit, apply, publish, mark checks passed or export. W03 has no direct pre-Apply preview editing; the clean path is Apply then edit, or feedback/regenerate; W04 adds targeted refinement. | B15, B17 |
| D21 | Use creators' own agents only through external MCP clients with their own provider plan; reject consumer-plan login, credential collection and token forwarding inside Folio. The in-web local W02 builder works without AI. Optional BYOK or an owner-funded capped DeepSeek trial are later, separate paths; the DeepSeek API is paid/prepaid, so no "free" promise is made and trial funding remains an open decision (MCP-D1). | No "Sign in with Claude/ChatGPT", token-paste fields, scraped cookies, shared consumer credentials or "free DeepSeek" acquisition wording. External agents use Folio OAuth for Folio access and never receive another provider's tokens. Paid processing requires explicit owner budget, caps and kill switches. | B17, MCP-A03, A08, A09, A11, A17 |
| D22 | Keep M1 portable ZIP first and M2 Folio-managed hosting with rollback next. Treat post-M2 creator-owned cloud deployment adapters as optional proposed direction only: likely Cloudflare Pages/Workers first, then Firebase Hosting/Google Cloud, a provider-neutral GitHub option and others later. Direct deployment is limited to final reviewed static sites; dynamic features remain unavailable. | M2 remains the next confirmed hosting milestone; no adapter is scheduled or approved for implementation. Any adapter requires explicit creator publish consent, least-privilege OAuth/credentials encrypted at rest and revocable and deleted on closure, an immutable artifact, rollback and history, provider billing to the creator and no agent auto-publish. No deployment route, cloud credential store or paid provider setup exists in M1. | B18 (future), QA-04 |
| D23 | Set the app genre as **Loud is the product genre; Quiet is the studio chrome** — “Quiet workbench, Loud result.” Follow through with Atmosphere inside portfolio templates, Character only in small brand or template touches, and Data only as supporting diagnostics. | The actual visual design — palette, typography, layout, components, illustration and motion — is not yet decided and will be decided later. Studio controls stay a quiet workbench while portfolio results carry the expressive outcome; provisional styles and historical screenshots are not a completed visual system. | UI-06, UI-08, UI-11; B15 (visual quality later) |
| D24 | Verify MCP authorization locally before app design. Use synthetic consent and an ephemeral CLI session with explicit demo approval. | Keep the 8791 fixture workflow for retries. Persistent real credentials and hosted client claims require separate review. | MCP-03, MCP-03C, B17 |

### D23 · App genre and visual design status

**30 December 2026.** The owner adopted the five-genre framing from Buildercult's [“Why Your Vibe-Coded App Looks Cheap (And How to Make It Premium)”](https://youtu.be/w7k7Z-6Cg44): Quiet, Character, Atmosphere, Data and Loud. Folio Studio's genre is **Loud is the product genre; Quiet is the studio chrome** — “Quiet workbench, Loud result.” Follow-through: the editor, workspace, dialogs and settings stay a quiet workbench; portfolio results carry the loud, expressive outcome. Atmosphere belongs inside portfolio templates and rendered sites, not studio chrome. Character appears only in small brand or template touches. Data serves save, review and diagnostic feedback as supporting information, not as a decorative dashboard. **The actual visual design is not yet decided and will be decided later.** This entry records the genre and its boundaries only; palette, typography, layout, spacing, components, illustration and motion remain open and must not be treated as settled by the provisional UI notes or historical screenshots.

## Working recommendations for implementation

These are explicitly **proposed**. None requires a new decision to finish the specification. Test them with evidence before treating them as settled.

| Topic | Recommendation | Why and when to revisit |
| --- | --- | --- |
| Admission | Invite named testers to one isolated workspace each. Use Access with server checks. | Fits a small cohort. Revisit identity, support and costs before public signup. |
| Private designs | Allow five designs per workspace initially. Offer one public address per workspace in M2. | Lets people experiment safely. Confirm capacity using real draft sizes. |
| Phone behavior | Preview at 390 and 1440 CSS px and test intermediate widths. Keep Tablet controls optional. | Two primary choices are easier to understand. Add controls if actual layouts need them. |
| Export | Package one reviewed cloud revision, with relative links and a local opening path. | Makes public output reproducible. Check whether waiting for sync causes difficulty. |
| Recovery | Save locally first, keep private versions, compare conflicts, support a full backup. | A confirmed save must be recoverable. Verify retention and storage limits on staging. |
| Operations | Use the [budget and provisional limits](11-security-and-costs.md) until measured. | Real file sizes, account configuration and traffic may change the estimates. |

## Revisit after the trial

- **Which action required the most help?** Fix the first blocking step before adding more templates. Retest with the same task.
- **Did creators understand the output?** If they confuse a ZIP with publishing, show an extracted-site preview and clearer upload guidance before evaluating M2.
- **Did the freeform fallback preserve meaning?** If creators rebuild it repeatedly, improve the stack order and placement controls before adding animation.
- **Do people need Hugo source?** If they do, start with selected Markdown and images and a clear report of layout features that cannot transfer. Decide import separately.

For future changes append the date, decision ID, source of the choice, old behavior, new behavior, affected chapters and test IDs. Preserve superseded reasoning in this register. Keep active chapters free of obsolete instructions.

## Provisional implementation defaults

2026-12-27 · T05 · [Save protocol](08-data-and-sync.md#t05--local-revision-contract), B08 and B11. The implementation keeps compact receipts alongside immutable revision metadata and preserves the original result across later saves. This extends local project creation receipts to edits. Revisit receipt expiry with retention. These defaults do not change the confirmed decisions.

2026-12-27 · T08 · [Private image protocol](08-data-and-sync.md#t08--local-private-image-contract), B07 and B11. The local implementation retains the original for recovery and uses a separate orientation-correct WebP for visitor output. Earlier asset-free creation now accepts verified media when copying a design.
2026-12-27 · T04, T06, T07 · Provisional M1 implementation. A named Blank opens one Home. A recovery chooser retains unsent branches, with local and cloud status shown independently. See [interface](06-ui-design.md), [sync](08-data-and-sync.md) and B01/B07. These refine the proposed interactions without changing product scope.

2026-12-27 · T25 · B08. The [restore service](08-data-and-sync.md#t25--checkpoint-and-restore-protocol) requires a verified preview before commit. The implementation names the automatic checkpoint **Before restore** and retains copies of changed shared content when restoring a single page. These are working implementation choices.

2026-12-27 · T26 · B07 and B08. [Comparison controls](06-ui-design.md#t26--resolve-competing-edits) favor keeping both versions over replacing one. Replacing local work requires a complete private download and confirmation. Revisit wording after guided testing.

2026-12-28 · T16 · D03 and D08, B02. In the [structure controls](02-editor-and-canvas.md) page order and menu order are independent. A parent deletion previews its descendants and explains how to move them first. A duplicate remains a private draft until included. These are provisional interface choices.

2026-12-28 · T23 · D03, D11, D12 and B06. [Writing v1](04-components-and-templates.md#t23--writing-v1) uses nested article pages and an index derived from parentage. Samples require explicit inclusion even after editing. The initial reading width and palette are provisional.

2026-12-28 · T24 · D15, B09/B13. Provisional measured review defaults: scan seven QA widths, report the first failing width and use a conservative confirmed/uncertain distinction. A solid CSS face fully covering meaningful headings or actions proves obstruction; unknown image transparency and decorative outlines do not. Fix returns to the selected object and Return to Review saves a fresh candidate. See chapters 03, 06, 09 and 12. This supplements the structural server gate without changing confirmed scope.

2026-12-29 · T27 · D12, B08. History defaults to restoring the current page when present in the selected save. A preview shows dependency changes before confirmation; pending local work must sync first. Retry an ambiguous confirmation unchanged. Considered automatic replacement and raw JSON differences; retained the visual page preview and readable change list. Integration audit also applies saved site alignment through the shared theme renderer, alongside inherited spacing.

**T28 · Local v2 recovery · 2026-12-29**

Implementation choice pending hosted validation. Use one file for small backups and a manifest with individually verified originals for larger sets. A single large JSON payload would increase memory pressure. Replacing the open design would put existing work at risk, so confirmation creates a new design. Retain a compact receipt after staging cleanup so retries cannot create duplicates. See the [recovery API](../app/BACKUP-API.md).

**T30 · Local workspace operations · 2026-12-29**

Reserve the maximum archive size during preparation to avoid simultaneous exports consuming the same allowance. Estimating compressed size could admit more jobs but risks failure during completion. Require signed authentication time for hosted closure. Token issuance alone could accept an automatic refresh without the creator signing in again.

2026-12-29 · T29 · D12/D15, B07/B09/B11. Provisional private recovery UI uses a centered dialog, explicit private consent and a separate-design confirmation. Device recovery remains usable without cloud Review. Segmented files are individually verified; Download requested is distinct from creator-confirmed saved files. A leave-without-cancelling path preserves escape from an unreachable import service and explains staging expiry. See chapters 06/08/09/12/13.

W01 · Provisional privacy default. Keep plans only during the current editor session. Durable planning requires an explicit data model, recovery behavior and clear disclosure.

W02 · 29 December 2026 · Provisional implementation choices under D18. Use local English rules for the first private portfolio proposals. Compare with an external model only after disclosure, funding and provider choices. Generate editable operations on the saved design instead of independent HTML, so links, styling and record sharing survive ordinary editing. Prefer a full-width lead, an optional equally weighted pair or compact rows to a fixed template. Link a detail placement to its original record to prevent diverging summaries. Preserve existing navigation and add return links instead of filling the menu with details. Require confirmation of contact through an included link. Keep proposals transient. See [chapter 15](15-website-builder.md) and [the API](../app/WEBSITE-API.md). B15 remains open.

29 December 2026 · Post-W02 review adopted as provisional implementation direction for D20/D21. W02 generates internally and stores no candidates or receipts; its endpoint is not an external-agent write API. External proposals later require a dedicated consent-filtered projection (traverse only granted pages/placements and derive record fields per placement so a linked hidden body cannot leak through another page), constrained structured choices rather than arbitrary document patches initially, a private expiring handoff bound to grant/project/exact head/contract version, and rechecking W01 protections against current editor state before Apply. W03 adds comparison, explicit checkpointed Apply, Discard, Undo and reopening for the existing in-web W02 backend; it does not add direct pre-Apply preview editing, which belongs to Apply-then-edit or later W04 refinement. See [MCP.md](../MCP.md), [MCP-review.md](../MCP-review.md) and chapters 06, 10, 11, 12 and 15. At that review no MCP ticket was queued. The open decisions in MCP.md §10 remain open.

30 December 2026 · Provisional choices under D20 and D21. W03 uses one switchable interactive canvas and grouped outcomes, with both proposed sizes inspected before Apply. MCP-01 uses a terminal client with isolated one-hour synthetic grants and explicit design-name permission. See the [alternatives](../design-decisions.md). Neither local path enables external submissions, a paid provider or hosted credentials.

30 December 2026 · Implementation choices under D20–D21. Scope refinement to compact rows or cards on a selected list and reuse W03 recovery. For the [local client](../app/MCP-CLIENT.md), use pinned per-request discovery and opt-in synthetic proposal grants. Separate preparation, submission and receipt retrieval. The simulator stores private typed changes and limits reads to bounded receipts. These choices confer no hosted consent, deployment, model funding or third-party client compatibility. See [alternatives](../design-decisions.md).

30 December 2026 · Local implementation under D20–D23. Stop at discovery when the pinned protocol or tools capability is missing. Keep credential-shaped strings out of CLI tool arguments and printed results. Preserve authored image proportions and alternative descriptions when a thumbnail fails. These are protocol and layout safeguards. The final visual system remains undecided.
