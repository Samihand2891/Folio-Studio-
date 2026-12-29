# 14 · Decision register

Updated 29 December 2026 after the website builder and appearance request. D01–D19 are the owner's decisions. More recent answers refine earlier answers. Keep this record and the affected working requirements aligned. The [overview](00-overview.md) is the short scope summary.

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

W01 · Provisional privacy default. Keep plans only during the current editor session. Durable planning requires an explicit data model, recovery behavior and clear disclosure. D18 generation and B15 remain open.
