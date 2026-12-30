# Method — research, validate, act, review

This reference is the operating manual for `folio-competitor-research`. Read it with the Folio baseline and action catalog before starting. The goal is not the largest competitor list; it is a defensible answer that can change a Folio decision and survive re-checking.

## Contents

1. Frame the decision
2. Discover and classify competitors
3. Collect evidence
4. Normalize pricing
5. Teardown UI and onboarding
6. Identify proven distribution mechanics
7. Validate and score
8. Synthesize the competitive answer
9. Design valid actions
10. Run the feedback loop
11. Failure modes and quality gates

## 1 · Frame the decision

Write down, before browsing:

- **Decision or question** — one sentence, such as "Should Folio lead with a free trial or a portable-ZIP promise at launch?" or "Which features from Gamma and Framer should influence W02/W03?"
- **Primary buyer / segment** — non-designer independent professional, student, creator, developer, small business, agency. Folio's baseline is non-coders who can arrange content like slides; do not silently switch to enterprise buyers.
- **Market and geography** — India, US/UK/CA/AU/EU or global; note currency and tax differences.
- **Time window** — as-of date; planning horizon (next launch, M2, next 90 days).
- **Competitor scope** — named competitors or default rings from `folio-baseline.md`; seed list is a starting point, not a closed universe.
- **Action authority** — what the user allows this run to do: research only, write files, update docs, draft tickets, or explicitly implement an approved action. Default: research and write the run folder only.
- **Constraints** — pricing not yet set, M1 has no direct hosting/billing, external AI calls deferred, hosting paused, weekly research budget/time.

If the user leaves details blank, state conservative assumptions in the report and keep going. Ask a clarifying question only if the answer changes the competitor set or whether an external action is permitted. Record assumptions in the ledger and report.

## 2 · Discover and classify competitors

### Candidate discovery

Use several routes so the set is not just the first search results:

1. Seeded rings in `references/folio-baseline.md`.
2. User-named competitors and direct alternatives mentioned in their communities.
3. Category and comparison queries (for example, "Gamma alternative", "Framer vs", "AI website builder for portfolios", "presentation to website").
4. Template galleries, public showcase pages, app marketplaces, launch communities and credible review sites for discovery only — verify facts at the primary source.
5. "DIY substitute" — an agent or coding tool that a motivated buyer might use instead (Claude Code, Codex, OpenCode), usually `partial` or `watch` unless it directly serves the same non-coder job.

Cap the deep-dive list to what the decision needs. A focused matrix of 4–8 competitors with verified evidence beats 20 shallow rows. Keep a short watchlist for candidates you deliberately excluded.

### Directness rubric

Score each candidate against four criteria. The classifier is a judgment, not a formula; the rationale is mandatory.

| Criterion | Question | Evidence to look for |
| --- | --- | --- |
| Job | Does it do the same job-to-be-done? | "Idea/outline/content → designed, working website" rather than only decks, only code, or only images. |
| Buyer / segment | Is it sold to the same person or buying context? | Landing page audience, pricing entry, templates, case studies, signup friction, self-serve vs sales. |
| Output / substitute | Can its output replace Folio's deliverable in the buyer's mind? | Editable site, responsive output, interactions, published site or exported site; not a static design mockup alone. |
| Consideration | Would a realistic Folio buyer compare it before choosing? | Same search terms, alternatives lists, community mentions, price band, similar use case. |

| Class | Rule of thumb | Folio example (verify at run time) |
| --- | --- | --- |
| `direct` | Same job, buyer and output; credible consideration substitute now. | Gamma (deck-like creation → website) and Framer (visual canvas + AI + hosted portfolio) are the closest baseline leads. |
| `partial` | Strong overlap on 2–3 criteria, but a materially different input, buyer or delivery model; or direct for one segment only. | Lovable/Bolt/v0 (prompt/code-first, developer-adjacent); Canva/Wix/Squarespace AI builders (template-first mainstream, hosted); a coding agent for a technical buyer. |
| `watch` | Not a current substitute, but evidence suggests it could move into the direct ring. | Hostinger Horizons, Durable, B12, Relume, OpenCode/Claude Code/Codex, a hosting platform adding an AI builder. |
| `adjacent` | Useful inspiration or component benchmark only. | Design-tool or CMS plugins, single-purpose mockup tools, portfolio hosts without the creator workflow. |

For every competitor write:

- `directness` and `whyDirect`: the concrete overlap or separation, not adjectives.
- `whatWouldChangeRing`: the event or observation that would move it in or out.
- `segment`: who it appears built for, and evidence for that view.

If evidence later contradicts the initial call, change the class and record why. Directness is part of the synthesis, not a one-time label.

## 3 · Collect evidence

Collect only what can be cited. Record each source once and reuse its ID.

### Source hierarchy

| Tier | Examples | Use | Caution |
| --- | --- | --- | --- |
| 1 — official primary | Pricing page, docs, changelog, official blog, public product UI, public published pages, official help center. | Prices, shipped features, limits, positioning, UI observations. | Marketing adjectives are still claims; feature existence is not actual usage. |
| 2 — credible external | Reputable press, public filings, app-store metrics, independent benchmarks, verifiable public counters. | Traction, funding, third-party pricing confirmation, independent comparisons. | Check date and whether the article is sponsored or recycled. |
| 3 — community / anecdote | Forums, social posts, reviews, videos, newsletters. | Discovery, user complaints, unverified pricing/launch leads. | Label `reported` or `inferred`; never the sole proof of a price when avoidable. |
| 4 — inference | Your own reasoning from tiers 1–3. | Hypotheses and ranking. | Label `inferred`; state assumptions. |

### Source record fields

Every source in `research.json` needs: `id` (e.g. `S1`), `url`, `title`, `publisher` (`official`, `third-party`, `community`), `kind` (`pricing`, `product`, `docs`, `changelog`, `site`, `community`, `report`, `other`), `accessed` date (ISO `YYYY-MM-DD`), and a short `quote` or precise note of what it supports. Store the page's effective date if visible (for example, "prices effective 12 Dec 2026"). Do not cite a URL you did not open.

For a UI flow, record the steps and URL/date observed. Keep screenshots in a private local folder when needed; do not commit them to the Folio repo and do not redistribute competitor assets. Prefer written notes about layout, hierarchy, controls, states and flow.

### What to collect per competitor

- **Pricing:** every public plan and free/trial state. Note currency, cadence (monthly, annual, one-time, usage/credits), unit (seat, workspace, site), included limits, paywall gates, hosting/domain/export/watermark restrictions, taxes and extra fees.
- **Product/features:** authoring metaphor, input, AI role, responsive controls, templates/library, interactions, review/preview, hosting/export, collaboration, integrations. Mark shipped vs "coming soon".
- **Segment:** audience language, template categories, example sites, case studies, signup steps, who is excluded.
- **UI design:** see section 5.
- **Distribution:** see section 6.
- **Evidence gaps:** what couldn't be seen without an account/payment and what that uncertainty means.

## 4 · Normalize pricing

Prices are only comparable after normalization. Record raw facts first, then derived comparisons.

1. Keep the **as-of date** and source on every price.
2. Record **raw**: plan name, amount, currency, billing period (month/year/one-time/usage), unit (per seat/workspace/site), what is included, and whether taxes are included.
3. Compute a common comparison label (for example USD per month, annualized or monthly-equivalent) using a dated FX rate when needed. Show the conversion assumption; do not bury it.
4. Include free tier and trial limits: credits/generations, watermarks, number of sites/pages, export restrictions, hosting limits, trial length, card required.
5. Include the **first-year realistic cost** for a representative Folio buyer (for example, one independent professional, one site, modest AI use). A cheap headline with metered credits can be more expensive than a flat plan.
6. Treat usage/credit pricing as a range: state the unit, typical included credits and overage price; don't compare credits directly across vendors.
7. For annual-only discounts, label both annual monthly-equivalent and monthly price if offered.
8. Never invent a price for Gamma/Canva/etc. from memory. `unknown` is acceptable; a guessed number is not.
9. Flag stale evidence: `current` ≤ 30 days, `aging` 31–90 days, `stale` > 90 days relative to the as-of date. Re-verify before acting on a stale price.

Useful comparison outputs: cheapest paid entry, free-tier generosity, credit/usage pressure, annual discount, cost of hosting/domain, cost of export/portability, and where Folio's proposed band would sit (clearly labeled hypothesis, not a competitor fact).

## 5 · Teardown UI and onboarding

The purpose is to learn patterns, not clone screens. Walk the public surface as a designer and as a first-time user. Record observations by flow stage:

| Stage | Look for |
| --- | --- |
| Landing / positioning | Promise, audience cues, example output, social proof, primary CTA, live demo vs signup. |
| Entry / onboarding | Signup friction, template vs prompt vs blank vs upload/import, time-to-first-result, required account/payment. |
| Creation metaphor | Slide/deck canvas, freeform canvas, block editor, chat/prompt, code, template editor; how much control is exposed and when. |
| AI handoff | Prompt/disclosure, plan or preview, editability, accept/reject/undo, failure states, whether AI is required for the core path. |
| Responsive / phone | How layout is previewed and adjusted; separate mobile mode vs automatic behavior; common breakpoints or simple preview. |
| Review / publish / export | Preview, review gates, publishing, custom domain, export/portability, watermark/badge, lock-in, rollback/versioning. |
| Paywall / upgrade | Where the limit lands, what is blurred or blocked, upgrade CTA, pricing framing, cancellation risk. |
| Accessibility / performance | Keyboard path, focus, contrast, labels, loading states, reduced motion — only what you actually observed. |

For each pattern, write: what it is, why it may work, what evidence supports it, whether it fits Folio's audience/metaphor, and what must **not** be copied (branding, exact layout, proprietary copy, dark patterns). Note if you could not inspect the logged-in product and only saw the public site.

## 6 · Identify proven distribution mechanics

Separate **a feature that exists** from **a mechanism that plausibly or demonstrably acquires users**. Fill both columns in the report.

| Mechanism | Examples to check | Evidence of it working (not just existing) |
| --- | --- | --- |
| Public output / watermark | "Made with X" badge, hosted subdomain, share link, public showcase. | Observed public pages and their traffic/backlinks; growth of hosted pages; ability to remove on paid plans. |
| Templates / SEO library | Template gallery, niche landing pages, example sites. | Indexed template pages, search-ranking evidence, public template counts, traffic estimates from credible tools (label inferred). |
| Free tier / credits | Free generation, free site, trial. | Conversion funnel evidence, retention claims, public sign-up/user numbers with dates. |
| Referral / virality | Referral credits, affiliate, team invites. | Program terms, public payout/tracking, third-party growth reports. |
| Community / remix | Gallery, templates, Discord, challenge or launch community. | Member counts, public remix counts, showcases, event participation. |
| Ecosystem / integrations | Marketplace, plugins, MCP, embeds, publishing to other channels. | Public listing counts, usage claims, integration announcements. |
| Education / creator programs | Student plans, ambassadors, tutorials, courses. | Program pages, cohort sizes, public campaigns. |
| Paid acquisition / partnerships | Ads, sponsorships, bundles, default distribution. | Ad libraries, disclosed spend, public partner deals, traffic reports. |

Rules:

- State the **mechanism** (how a new user arrives), the **feature** that enables it, the **evidence** label, and the **source**.
- `observed` means you saw a public artifact (for example, a gallery page, public badge, referral program page) — that still may not prove volume. Use "exists and is publicly visible" language unless you measured reach.
- `reported` requires an attributable source with a date. `inferred` explains the reasoning. `unknown` is normal; include what you would measure.
- "Proven" in a recommendation means the mechanism has evidence of acquisition/usage or a clearly working public loop, not just that a competitor markets it as viral. If the evidence is weak, say "candidate play to test", not "proven".
- Do not overgeneralize from a competitor's different market. A B2B sales-led competitor's "community" may not work for Folio's non-coder beta.

## 7 · Validate and score

Before writing the final answer:

1. **Source check:** each direct/partial competitor has sources; pricing claims cite a pricing/official source; no uncited numbers.
2. **Freshness check:** label stale prices and mark actions blocked on re-verification.
3. **Triangulation:** cross-check key prices and claims; if conflicting, show the conflict and the most trustworthy current reading instead of averaging.
4. **Label check:** every distribution claim and "proven" statement has a label; every inference is visibly an inference.
5. **Directness check:** verify the class against evidence; write the biggest counterargument.
6. **Gap check:** list what remains unknown and whether it blocks a decision.
7. **Confidence:** assign `high`, `medium` or `low` to key findings based on source tier, recency, corroboration and direct observation. High requires direct official evidence plus corroboration for material claims; low is inference or single weak source.
8. **Threat/opportunity:** score qualitatively or 1–5 with a stated reason. Do not use fake precision to make weak evidence look strong.

## 8 · Synthesize the competitive answer

Use `assets/competitor-report.md`. Keep these distinctions clear:

- **Table stakes:** features buyers expect (responsive output, templates, basic editing, publishing/hosting/export). Missing them loses deals; adding them doesn't differentiate.
- **Differentiators:** features that change the buying decision (Folio's deck-like visual input + plain-language feature brief → validated editable working site + portable ZIP; no hosting lock-in).
- **Distribution features:** features that acquire users (templates/SEO, public showcase, watermark, referral, community, exports). Evaluate separately from product value.
- **Folio wedge:** what Folio does that the direct ring does not do well or at all; where to focus the roadmap; what to deliberately not copy (hosting lock-in, generic AI prompt chat, code-first developer UI, bloated pricing tiers).
- **Counter-positioning:** for each direct competitor: their one-line promise, their real strength, their likely weakness relative to Folio, Folio's honest comparison sentence, where Folio should not fight, and the most likely competitive response. Avoid disparagement and unverified negative claims.
- **Market segment:** who buys each competitor, which segment Folio can serve first, and why. Tie back to Folio's beta audience and M1/M2 boundaries.
- **Pricing:** normalized comparison + whitespace. If Folio price is not decided, present hypotheses/ranges as open questions, not facts.
- **UI:** summarized patterns, lessons and risks; link private notes to date/viewport, not committed screenshots.

## 9 · Design valid actions

Use `references/action-catalog.md` for valid types and gates. For each proposed action:

1. Link it to a finding and source IDs.
2. State the change and the evidence-based hypothesis (what behavior changes and why).
3. Choose the smallest reversible experiment that tests the hypothesis.
4. Set effort/cost/risk and named guardrails.
5. Define the leading metric, success criterion, kill criterion and review date.
6. Set approval level and default status `proposed`.
7. Check dependencies against Folio M1/M2 (for example, a public signup test depends on hosting/billing readiness; do not propose publishing as if it exists now).
8. Prioritize by evidence confidence × expected impact ÷ effort; prefer 1–3 strong actions over five weak ones.

## 10 · Run the feedback loop

The loop has two tracks.

### Research quality loop

Frame → gather → validate → synthesize → independent re-read. If a reviewer or a second pass finds an unsupported claim, missing price date, wrong directness call or unlabeled inference, fix the ledger and re-run validation. The report is not done until the quality checklist passes.

### Decision and action loop

Proposal → review (approve/reject/defer/test) → approved implementation/test → measure → update → next review. Record every transition in `reviews[]` with date, actor, decision and evidence. Do not edit old evidence to match a new conclusion; add a new source or review entry and change the current state.

Cadence and triggers:

- **Event-driven:** competitor pricing/packaging changes, launch/feature announcement, funding/acquisition, new direct substitute, major Folio decision, pricing/positioning change, or a cluster of user questions.
- **Scheduled:** refresh the matrix before any pricing/positioning/launch decision and at least monthly while active; re-check stale prices before acting.
- **After each action:** compare metric to success/kill criteria within the action's review window; decide scale, iterate, stop or defer.
- **Ownership:** name the owner for each action and review; an agent can propose and validate, but a human owner approves external effects.

When an action is done or rejected, keep the record. The next run should see what was tried, the result and the current baseline, not start from zero.

## 11 · Failure modes and quality gates

| Failure mode | Gate / fix |
| --- | --- |
| Stale or guessed prices | Date + source on every price; re-check >30 days; `unknown` over memory. |
| Marketing claims treated as proof | Evidence label + independent corroboration for high confidence. |
| "Proven distribution" from feature existence | Require observed/reported usage evidence; otherwise call it a candidate play. |
| Generic listicle with no decision | Start with decision/segment; every competitor must affect the answer. |
| Directness by AI keyword | Write concrete `whyDirect` and `whatWouldChangeRing`. |
| Copying competitor design/brand/assets | Patterns only; no screenshots/code/assets committed; no one-to-one clone. |
| Action without guardrails or metric | Schema validates evidence, guardrails, approval, metric, kill criterion, review date. |
| Action treated as permission | Default `proposed`; review entry + required approval before approved/testing/done. |
| Paywall/credit/fee hidden in comparison | Normalize first-year realistic cost and free/tier limits. |
| Privacy/security leak | No secrets, real user data, private drafts, or authenticated screenshots in repo/output. |
| Hosting/deployment creep | Mark M2 dependencies and owner approval; hosting remains paused until explicit go. |
| Over-research | Time-box; stop when the decision can be made and gaps are recorded. |

The deterministic validator enforces the mechanical parts; the quality checklist and human review enforce judgment.
