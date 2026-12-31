# 13 · Delivery milestones

The first release is a hosted authoring tool that produces a website the tester can host. Direct Folio website hosting and rollback form the next milestone. Technical sequencing inside each milestone is proposed. These are delivery gates, with no estimated dates or claims of implementation.

Start implementation sessions in [state.md](../state.md). Use the [ticket plan](../implementation-plan.md) for prerequisites, scope and completion evidence. T01–T40 cover implementation through the handoff before formal evaluation. The scenario passes below are later release gates. L01–L04 protect the separate founder migration. Guided sessions follow evaluation.

## Core product track · Website builder

D18 and D20–D22 make [visual outline plus feature brief](15-website-builder.md) the central product journey. The canvas is a simplified arrangement and feature-intent sketch for the creator and an agent, not the hosted website; the generated, validated responsive site is the output previewed, approved, reviewed and exported or (in M2) hosted. Two front doors share one pipeline: the in-web builder and a proposed external MCP agent. Both produce constrained proposals; Folio validates and deterministically composes; creators alone Discard or Apply after a checkpoint; agents never edit, apply, publish, mark checks or export.

The manual beta below proves the editor, review and delivery foundation. W01 and W02 supply a private planning interface and a separate local deterministic backend for editable portfolio proposals (no AI or provider key). W03 connects these through comparison, Discard, explicit checkpointed Apply, Undo and reopening; it adds no direct preview editing before Apply. W04 adds scoped project-list refinement. W05 exercises two briefs and three exports. T22c closes the failed thumbnail regression. B15 still requires independent evaluation before claiming the full product promise. W03 and the MCP-01 synthetic read client run locally. MCP-02 and MCP-02C cover a separate synthetic handoff. Hosted OAuth, connection controls, studio receipt adoption and optional later funded AI/BYOK/export tools remain unscheduled, and MCP-D1 funding and other open decisions remain open. Release placement, optional provider funding and provider/model choice remain open. D17 adds studio appearance to the manual beta.

## M1 · Hosted editor and independent website download

| Step | Work and dependencies | Completion evidence |
| --- | --- | --- |
| 1 · Preserve the baseline | Keep the local app usable. Document v1 examples, make synthetic fixtures and establish typed document and command invariants. | No prototype overwrite. Baseline source and expected migration results recorded. |
| 2 · Prove a complete path early | Build a minimal hosted staging path with two isolated accounts, one heading, one picture, save and reopen, a responsive review and a two-page static ZIP. | Both users can download their own working files. Neither can read the other's. No Folio runtime needed by the result. |
| 3 · Expand visual editing | Add Blank, Writing, the portfolio library, pages and links, placement guides, freeform groups, formatting, layers, history, independent copies, deliberate linking and phone overrides. | B02–B06, B13 and B16 pass. Demonstrate two distinctly different sites with the same tools. |
| 4 · Prove recovery and review | Complete local durability, media retry, cross-browser sync, version recovery, validation, privacy and download checks. Preserve migration bridge independently. | B01 and B07–B13 pass. B14 required before founder migration. Private backup works even with layout errors. |
| 5 · Observe the first cohort | Deploy verified staging configuration for 2–3 invited participants, with a feedback path and support owner. Conduct QA-03. | Record obstacles and hints, fix critical issues, repeat affected tasks and decide whether to expand. No speed target. |

The beta does not expose a Folio public-site URL, billing, open registration, a Hugo installer or source tools, AI suggestions, consumer-plan login, MCP/agent connections, externally paid generation, cloud deployment, live calendar refresh, custom domains, real-time collaboration or a phone authoring surface. Keep unfinished controls out of the primary flow. The local W02 path requires no provider key; optional BYOK or owner-funded capped DeepSeek trial (paid/prepaid, never promised free) requires a separate decision. Deliver configuration templates, schema migrations, environment instructions, backup and recovery instructions, screenshots and reproducible test evidence with the eventual implementation. No live credentials belong in the repository.

## M2 · Publish and roll back through Folio

Reuse the reviewed output contract from M1. Add a separate public origin, handle selection, public route and media projections, explicit release confirmation, release history, rollback, takedown and unpublish. Preserve the ZIP option. Verify switch races, failed deployments, zero draft leakage and correct deep links. No agent, MCP tool, proposal or background job may publish automatically; publication remains an explicit creator action. Re-estimate service cost against measured visitor traffic before wider rollout. M2 is the next milestone even if optional extensions remain unfinished.

## Later work

Separately evaluate the proposed external MCP agent path (MCP-01 local read-only proof alongside W03, then W03 preview/apply, then MCP-02 private structured proposal handoff, then MCP-03 OAuth/connection controls and optional later funded AI/BYOK/export tools), optional owner-funded DeepSeek trial or BYOK, live GitHub refresh, expanded motion and components, new template packs, Hugo Markdown and image exchange and public registration. Each needs a use case observed in the trial or an explicit product choice. Local MCP-03 and MCP-03C are implemented with synthetic identities. Hosted OAuth and later integrations remain unscheduled, and MCP-D1–D7 decisions remain materially open as recorded in [MCP.md](../MCP.md#10-open-owner-decisions-and-gates). Open decisions include paid trial funding/caps, client/OAuth compatibility, BYOK timing, provider terms review and the existing hosting pause.

Post-M2, optional creator-owned cloud deployment adapters ([PUB-07](09-publishing-and-export.md#pub-07--creator-owned-cloud-deployment-post-m2-proposed)) may deploy only final reviewed static sites, likely starting with Cloudflare Pages/Workers and later Firebase Hosting/Google Cloud, a provider-neutral GitHub option and others. They are proposed and unscheduled, with separate provider approval, explicit publish consent, least-privilege encrypted revocable credentials deleted on closure, immutable artifact, rollback/history, provider billing to the creator and no agent auto-publish. Dynamic features remain unavailable. Public visitor chat, commercial plans, team collaboration and custom-domain onboarding have no committed launch date.

## Prototype handoff feature assessment

Scores are engineering estimates for this product stage. Each scale runs from 1 to 5. Higher value means greater creator benefit. Higher effort, risk or cost means more work, greater reliability exposure or more ongoing spend. The feature numbers refer to [the handoff](../context.md), independently of chapter numbers.

| Feature | Value | Effort | Risk | Cost | Reasoning, dependency and timing |
| --- | --- | --- | --- | --- | --- |
| 1 · Visual editing | 5 | 5 | 4 | 1 | The basic product promise. Selection, undo and layout interact heavily, mostly on device. M1 after document commands. |
| 2 · Save and recovery | 5 | 5 | 5 | 3 | Lost work breaks trust. Concurrent edits and uploads require identity, durable storage and failure tests. M1. |
| 3 · Versions and templates | 4 | 4 | 4 | 2 | Restores prevent destructive changes. Cross-page references complicate snapshots and retain storage. M1 recovery and starter, richer upgrades later. |
| 4 · Private references | 3 | 2 | 4 | 2 | Useful for the founder. Small interface, meaningful privacy boundary and image storage. Preserve on import. Extend after M1. |
| 5 · Responsive preview | 5 | 5 | 5 | 1 | Phone quality determines whether output works. Font measurement and layered layouts are fragile, mostly client-side. M1 with shared renderer. |
| 6 · Optional selected-item suggestions | 2 | 4 | 4 | 4 | Optional convenience introduces validation, external data handling and metered inference. Later, after commands and quotas. |
| 7 · GitHub panel | 2 | 3 | 3 | 2 | Valuable for a subset. Calendar correctness and provider failures need testing. Preserve imported counts, defer scheduled calls. |
| 8 · Mascot | 2 | 3 | 3 | 1 | Distinctive for one design. Motion and hit areas need care, with little server cost. Preserve founder behavior separately. |
| 9 · Structured content | 4 | 4 | 3 | 2 | Writing and work samples help first-time creators. Record links, dialogs and media handling depend on the document and renderer. M1 basics, specialist blocks later. |
| 10 · Reviewed publication | 5 | 5 | 5 | 3 | Public delivery creates leakage and rollback risks and visitor traffic. Review in M1. Direct hosting in M2 after isolation and ZIP parity. |
| 11 · Import and export | 5 | 5 | 5 | 2 | Self-hosting is the first delivery path. Legacy conversion and archival integrity require validation and temporary storage. ZIP and backup in M1, migration before moving real work. |

Use [acceptance](12-testing-and-acceptance.md) to judge completion. High effort does not remove a confirmed requirement. The first simplification is to defer optional feature breadth while preserving a complete path from creation to a working website.

M1 step 2 depends on [isolated revision and image checks](12-testing-and-acceptance.md#focused-checks-before-evaluation). Verify the Images binding on authorized staging before admitting testers.

M1 recovery step 4 uses the [T25 protocol](08-data-and-sync.md#t25--checkpoint-and-restore-protocol). Verify the protected prior head and scoped cleanup with synthetic data. T26 and T27 supply the creator-facing controls.

M1 step 4 exercises [branch resolution](08-data-and-sync.md#t26--branch-resolution) before the broader backup and import checks.

M1 step 3 uses T24’s merged structural and seven-width browser findings and an explicit repair return. Step 4 still requires independent private recovery, even when website design checks fail. Focused ticket evidence does not score B09/B13 or authorize a guided trial.

T27 local recovery evidence covers checkpoint naming, preview/cancel, page-only restore with conflicting linked content, retry, undo and reload. Staging and the formal B08 evaluation remain separate gates.

**T28 · Local v2 recovery · 2026-12-29**

The local v2 backup service passed isolated Worker checks and a cross-account HTTP round trip. T29 covers browser export and restore, T30 covers storage and cleanup, and T31 covers quota recovery and workspace closure controls. Staging and formal B11 evaluation remain separate gates.

**T30 · Local workspace operations · 2026-12-29**

Local quota, cleanup and closure services passed isolated Worker checks. T31 adds the creator-facing controls. Before hosted use, verify fresh sign-in evidence and arrange a scheduled removal job. The local controlled-clock test does not establish a production schedule.

M1 recovery step 4 includes T29’s device/cloud backup, consent and staged new-design restore, with incomplete and segmented recovery visible independently of website eligibility.

D19 · T41 supplies the registry, T42 adds researched original templates and T43 provides discovery and preview. Exercise B16 against the integrated collection. W01 can use any resulting design as the outline for a private brief.
