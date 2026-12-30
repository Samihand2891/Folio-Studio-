# Folio Studio baseline for competitor research

**Snapshot date:** 2026-12-29. This is a seed for research, not certified current market data. Prices and competitor facts below are planning leads; open the official pages and record a fresh source before citing them in a report or action.

## Folio in one paragraph

Folio Studio turns a rough visual outline plus a plain-language feature brief into a polished, working website. A creator arranges content like a presentation on a visual canvas, describes what visitors should be able to do, then tries, refines and keeps an editable responsive site with real interactions. The M1 deliverable is a reviewed, self-hostable static website ZIP that works without a build, Folio account or Folio runtime. M2 adds Folio hosting and rollback.

The strategic wedge is **deck-like visual composition + AI generation of a validated, editable, responsive site with working interactions + a portable ready-to-host ZIP with no hosting lock-in**. The buyer is a non-coder creator — student, independent professional, designer, writer, developer who does not want to hand-code — who can author on a laptop/desktop and expect the finished site to work on phones.

## Non-negotiables and current boundaries

These constrain what a valid action can be:

- **Owner decisions D01–D19** govern. Key ones for competitive positioning: D05 testers receive a working ZIP they can host; D09 hosted editor + ZIP first, Folio publishing/rollback next; D12 prioritise manual editing before external model calls; D18 makes visual outline + feature brief the core builder direction; D19 expands the library with original portfolio starters informed by public research.
- **M1 scope:** private invited beta, Blank/Writing/portfolio catalog, visual editing, phone layouts, save/recovery, review, private backups and website ZIP. No public registration, billing, direct hosting, live integrations, custom domains or open signup.
- **Builder status:** visual outline planning (W01) exists; candidate generation (W02) is implementation work, not a shipped public capability. Actual generation quality is unproven until B15 evidence exists. Do not describe Folio as already generating finished sites when reporting current parity.
- **Hosting pause:** staging deployment, remote migrations and tester invitations are paused until the owner finishes development/evaluation and explicitly signals go with two Access test emails. Research must not deploy, publish or invite.
- **AI/budget boundaries:** the manual beta defers external model calls. Future DeepSeek use is server-side, bounded, privacy-reviewed, with a spending cap. Provider activation, trial budget, keys and paid plans require explicit owner authorization.
- **Portability and privacy:** exported sites contain only approved visitor content and local assets; private notes, references, drafts, briefs and credentials never enter public output. Research artifacts follow the same rule.
- **No copied third-party portfolio content.** Public references inform original starter structures only (D19). Do not bundle competitor names, contacts, assets or code into Folio.
- **Preserve concurrent work.** Read `state.md` first if working in the Folio repo. Do not touch other sessions' claims, app code or shared specs from a research task without explicit scope.

## Seed competitor rings (verify before relying on them)

These are starting hypotheses, not final classifications. Run the directness rubric in `references/method.md` against current evidence.

### Direct — study most closely

| Competitor | Seed hypothesis | Why it is in the first ring (to verify) | Questions to answer |
| --- | --- | --- | --- |
| **Gamma** | Direct/partial | Deck/presentation creation that also produces a hosted website from presentation-like content. Closest to "arrange like slides → get a site". | Does it produce real multi-page sites with working navigation/interactions? How editable/responsive is the site vs the deck? Pricing, free credits, export/portability, custom domains, watermark, audience (presenters vs web builders). |
| **Framer** | Direct | Visual canvas + AI assistance + responsive site building + hosting for portfolios and marketing sites; strong non-developer/designer community. | Current pricing and AI/wireframe limits, free-plan watermark/domain, export ability, template/SEO distribution, how its canvas metaphor compares to Folio's deck-like outline and feature brief. |

### Partial — direct for some buyers or segments

| Competitor | Seed hypothesis | Why partial (to verify) | Questions to answer |
| --- | --- | --- | --- |
| **Lovable** | Partial/direct | Prompt-to-app/site generation with editing and hosting; same "idea → working web thing" promise but app/code-first. | Buyer (founder/developer vs creator), pricing/credits, export/GitHub, website vs app focus, acquisition loop. |
| **Bolt** | Partial | Prompt-to-web-app in browser; code-oriented. | Output type, target buyer, pricing/credits, export, distribution. |
| **v0** | Partial | Prompt-to-UI/site with React/Next output; developer-leaning. | Where it overlaps a non-coder portfolio job; pricing (~$30/mo lead from prior notes — verify plan); export/hosting. |
| **Canva Websites** | Partial/direct | Non-designer template/page arrangement → responsive hosted site; huge distribution and template library. | Website editing depth, interactions, free/paid gates, export/portability, AI features, whether buyers consider it for portfolios. |
| **Wix ADI / Wix Studio AI** | Partial/direct | Mainstream AI website builders at accessible price points; strong brand/SEO distribution. | Entry pricing (prior note $17–$39/mo — verify tiers/cadence), free plan limits, AI onboarding, export, target segments. |
| **Squarespace Blueprint AI** | Partial/direct | Template/AI site builder for creatives with design credibility. | Entry pricing (prior notes: Basic $19/mo annual / $25 monthly; Core $29–$39 — verify), plan limits, export, portfolio fit, AI scope. |

### Watch / adjacent

Hostinger Horizons, Durable, B12, Relume, Readymag, Cargo, Adobe Portfolio, OpenPage, and DIY coding agents (Claude Code, Codex, OpenCode).

- **Watch** candidates are not current direct substitutes for a non-coder portfolio builder, but a launch, agent feature or pricing move could bring them into the ring. Record the trigger.
- **Adjacent** tools (single-purpose mockup tools, pure presentation tools, portfolio hosts without creation workflow, pure CMS) are useful for UI or feature inspiration; do not pad the direct matrix with them.
- **DIY coding agents** matter as a substitute for technical buyers and as a possible future distribution channel (Folio as an MCP server or BYOK tool). Mark the buyer mismatch clearly.

## Seed pricing leads (prior planning notes — verify all)

The following figures appeared in earlier planning discussion. They are **not verified offers** and lack full plan/tax/usage details. Do not cite them without opening official pricing pages and confirming date, currency, cadence, units and limits.

| Competitor | Lead to verify | Status |
| --- | --- | --- |
| Framer | $10–$30/mo annual; $15–$45/mo monthly (plan tiers) | Unverified lead — check official pricing. |
| Squarespace | Basic $19/mo annual, $25/mo monthly; Core $29–$39/mo depending on cadence | Unverified lead — check plan names/limits. |
| Wix | Entry plans around $17–$39/mo | Unverified lead — check tiers and cadence. |
| Lovable | Pro around $25/mo | Unverified lead — check credits/included usage. |
| v0 | Around $30/mo | Unverified lead — check plan/usage. |
| Gamma, Canva, Bolt, others | No reliable figure recorded here | Do not invent. Research current official pricing. |

Also track free tiers/trials, generation credits, export/hosting restrictions, watermarks, custom-domain rules, per-seat/site/workspace units and annual vs monthly differences.

## Prior planning hypotheses (validate or discard)

- **Pricing direction (not approved):** free manual editor/templates plus two trial generations; India ₹199–₹399/mo or ₹99 for 10 generations; US/UK/CA/AU/EU $15–$25/mo or $9 for 10 generations. Treat as an open hypothesis to test against competitor pricing, willingness-to-pay and cloud/AI costs — not a commitment.
- **Trial economics:** capped marketing spend of roughly $0.02–$0.10 per user for two generations; prepaid DeepSeek cap, email/invite gating and lifetime limits. Verify current provider rates before quoting.
- **Model/provider direction:** built-in owner-funded capped trial, user-supplied API keys (BYOK) encrypted at rest, and Folio as an MCP server for users' own coding agents. Do not assume consumer subscription login (claude.ai/ChatGPT) is permissible or available.
- **Positioning:** compete on visual outline + feature brief → editable working site + portability, not on matching Gamma's presentation breadth, Framer's site-builder depth or Canva's template volume head-on.

## Distribution mechanisms to investigate

For each competitor, check both existence and evidence of acquisition impact:

- Public hosted pages / share links / "Made with" badge or watermark; free-plan subdomain.
- Template galleries and SEO landing pages; niche or profession-specific templates.
- Free tier, free credits, educational plans and referral/affiliate programs.
- Public showcase/community, remixable templates, launch events, creator programs.
- Integrations/marketplaces (for example, Figma, CMS, ecommerce, social publishing) and embed/widget loops.
- AI prompt sharing or generation galleries; publishing to a hosted subdomain.
- Paid acquisition, sponsorships, creator partnerships and default distribution through an existing suite (for example, Canva).
- For Folio specifically: original portfolio starters (D19), portable ZIP and future MCP/BYOK story. No dark-pattern "viral" features; no fake showcase content.

Record `observed` / `reported` / `inferred` / `unknown` for each. A feature existing is not proof it drives distribution.

## UI comparison baseline

Folio's current public/editor references are root `Editor.png`, `PPT.png`, `Work.png`, plus the specs in `spec/06-ui-design.md` and `spec/15-website-builder.md`. Its pattern is a desktop visual editor with page thumbnails, a canvas, an inspector, a feature-brief dialog and a review/ZIP flow, not a chat-only prompt box.

When comparing competitor UI, record patterns across: landing → signup → template/prompt/blank entry → creation canvas → AI interaction → phone/responsive controls → preview/review → publish/export/paywall. Note both what makes the first result fast and what limits creator control later. Do not commit competitor screenshots to the repository.

## Open questions for most runs

1. Which competitors are truly in the same consideration set for a non-coder building a portfolio/small site in 2027?
2. What does each charge in practice in year one, including credits, hosting, domain and export?
3. Is export/portability genuinely available, or is the business model hosted lock-in?
4. Which features are table stakes vs differentiators vs distribution engines?
5. What does AI actually do in each product today — generate, restyle, restructure, write copy, generate interactions, or just suggest text?
6. Where can Folio's deck-outline + feature-brief + validated editable site + portable ZIP wedge be demonstrated in a five-minute trial?
7. Which actions can Folio take in M1 (research/spec/local prototype) vs only after M2 hosting/billing?
8. What evidence would change the current competitor rings or pricing hypothesis?

## Useful source types

Open these official surfaces first for each competitor: pricing page, product/docs pages, help center, changelog/release notes, template gallery, public showcase/community, security/privacy pages, and public site examples. Use discovery search to find them; verify every URL before citing. For market context, use dated, named third-party reports rather than undated listicles.
