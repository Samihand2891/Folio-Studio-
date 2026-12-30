---
name: folio-competitor-research
description: Research Folio Studio's direct competitors and turn evidence into reviewed, valid actions. Use whenever the task involves competitor pricing, features, market segment, UI teardown, directness, counter-positioning, distribution-proven features, or deciding what Folio should build, price, or market next — even if the user only names a competitor or asks "how do we compete?" Also use before pricing, positioning, roadmap or launch decisions. Do not use for generic market research unrelated to Folio Studio.
metadata:
  author: Folio Studio
  version: "1.0.0"
---

# Folio Studio competitor research and action loop

This skill equips a research or action agent to investigate Folio Studio's direct competitors, separate observed facts from marketing claims, and convert the findings into reviewed, valid actions. It is designed to be handed to another agent: the workflow, evidence rules, templates and a deterministic ledger check live in this folder.

The output is decision-ready competitor intelligence, not a link dump. Every competitor claim must be dated and sourced, every "proven" distribution claim must state its evidence, and every proposed action must have an owner-approval gate, a metric and a review date.

## Read these first

Read these three references before starting a run:

1. `references/method.md` — the full research, validation, synthesis, action and review procedure, including the directness rubric, pricing normalization and distribution-proof taxonomy.
2. `references/folio-baseline.md` — Folio's current wedge, release boundaries, seeded competitor rings and seeded price leads. Treat the baseline as leads to verify, never as current truth.
3. `references/action-catalog.md` — which actions are valid, what approval and guardrails each needs, and what is forbidden.

Use templates from `assets/` when producing outputs:
- `assets/research-brief.md` — scope and decision intake.
- `assets/competitor-report.md` — final report structure.
- `assets/research-ledger.template.json` — machine-readable evidence, action and review ledger. A complete example is `assets/example-research.json`.
- `assets/action-proposal.md` — standalone action detail.
- `assets/review-entry.md` — feedback-loop review format.

`assets/example-research.json` uses fictional competitors and prices; use it only to understand the ledger shape or test the validator, never as evidence. Evaluation prompts for skill runs live in `evals/evals.json`.

## Non-negotiable boundaries

These come from Folio's owner decisions, `AGENTS.md` and the product specifications. Apply them even when the user only asks for research.

- **Do not deploy, publish, migrate, invite testers, change live pricing, send outreach or spend money** without explicit owner authorization. Hosting is paused until the owner finishes development/evaluation and signals go. Reading and drafting are allowed; external effects are not.
- **Valid action does not mean executed action.** The agent may write a proposal, an internal research note or a draft ticket. Only an explicit user instruction plus the approval named in `references/action-catalog.md` permits implementation or an external action.
- **Preserve concurrent work.** In the Folio repository, do not overwrite other sessions' changes or ledger claims in `state.md`. Read `state.md` first; update only your own row or append a handoff entry when authorized.
- **No credentials, real user data, private drafts or private screenshots in research outputs or commits.** Never copy `.dev.vars`, API keys, access tokens, invitation emails or private document content. Keep any UI screenshots in a private local working folder and do not commit them.
- **No copied competitor assets, code, brand identity or one-to-one UI clones.** Study patterns, hierarchy and mechanics; record links and original notes. Do not redistribute screenshots or competitor copy.
- **Respect access rules.** Use public pages and official documentation. Do not bypass logins, paywalls, robots rules or rate limits, and do not create fake accounts. If a price or flow is behind a login, label it `unknown` and describe the gap.
- **Never present an estimate or a competitor's marketing claim as fact.** Use the evidence labels below and include the source and access date.
- **Keep Folio provider and billing constraints intact.** External model calls are disabled in the manual beta; trial pricing, API keys and spend are not approved by research. Do not infer that a competitor's consumer-subscription login (for example claude.ai or ChatGPT) is usable inside Folio.

## Evidence labels

Use exactly these labels in the ledger, report and feature matrix:

| Label | Meaning | Required support |
| --- | --- | --- |
| `observed` | You directly saw the pricing page, product UI, public output or public counter. | Source URL + access date (+ private screenshot note if relevant). |
| `reported` | A named official or credible third party states it, but you did not independently verify every figure. | Source URL + access date + quoted/paraphrased claim + publisher tier. |
| `inferred` | A conclusion drawn from other evidence, such as a pricing gap or likely acquisition loop. | The evidence it follows from + explicit reasoning. |
| `unknown` | Not found or not verified. | State what is missing and how to check it. |

A `proven` distribution feature needs `observed` or strong `reported` evidence of a distribution mechanism working, not merely that a feature exists. Most "viral" claims are `inferred` until measured.

## Workflow

Follow this sequence. The detailed rules, rubrics and examples are in `references/method.md`.

### 0 · Frame the decision

Write a one-sentence decision or question, the target buyer/market, the time window, the competitor scope and the user's action authority. If the user omits a detail, state a reasonable default assumption and proceed; ask only when the answer would materially change the research. Do not start a competitor survey without a decision it serves.

Output: a completed research brief (in memory or `research-brief.md`).

### 1 · Build the competitor set and classify directness

Start from the seeded rings in `references/folio-baseline.md`, then add or remove candidates using the user's scope. For each competitor, test the four directness criteria:

1. Same job-to-be-done?
2. Same buyer/audience segment?
3. Same output or substitute (a working, editable website)?
4. Would the buyer realistically consider it instead of Folio?

Classify as `direct`, `partial`, `watch` or `adjacent`, and write a specific `whyDirect` sentence for every competitor. Explain what would move a competitor into or out of the direct ring. "Both use AI" is not a directness argument.

Output: direct, partial and watchlist sets with a directness rationale each.

### 2 · Gather evidence

For each direct and partial competitor, collect:

- **Pricing:** official plan names, prices, currency, billing cadence, per-seat/site/workspace unit, free tier or trial limits, credits/usage, hosting/domain/export fees, watermarks, taxes and typical year-one cost. Normalize before comparing and keep the source date. Mark missing prices `unknown`; never guess.
- **Features:** core authoring model, AI capabilities, responsive editing, interactions, templates/library, review/publish, export/portability, integrations, collaboration and paywall boundaries. Distinguish shipped features from roadmap or marketing claims.
- **Market segment:** who the product says it is for, who it actually appears to serve, entry price, self-serve vs sales, individual vs team, geography and evidence of traction where public.
- **UI design:** walk the public site and, where it can be done without an account or bypassing controls, the public product flow. Record the entry metaphor (canvas, deck, prompt, template, block), onboarding, template discovery, authoring controls, responsive/phone handling, preview/review, publish/export/paywall moments, information density and visible accessibility/performance observations. Take notes and private screenshots by date and viewport; do not publish or commit them.
- **Distribution mechanisms:** how the product gets discovered and passed on — templates/gallery, public pages, share links, watermarks or "Made with" badges, referrals/credits, community/remix, SEO pages, marketplace/integrations, education, launches and paid acquisition. For each, record whether the feature exists and whether there is actual evidence it drives acquisition/usage.
- **Counter-position:** where Folio can win, where it should not fight, and how the competitor could respond.

Use the source hierarchy and recording format in `references/method.md`. Prefer official pricing and documentation; use reputable third-party evidence for traction and independent comparisons.

### 3 · Validate before synthesizing

Before drawing conclusions:

- Cross-check every price and major claim against a second source or state the single-source risk.
- Flag stale evidence. Pricing and packaging older than 30 days is aging; older than 90 days is stale and must be re-checked before an action depends on it.
- Resolve or record conflicts; never average conflicting prices into a fake number.
- Re-test the directness call against the evidence.
- Record gaps, source ambiguity and freshness in the ledger.

### 4 · Synthesize

Produce the report using `assets/competitor-report.md`:

- Segment map and where Folio overlaps or is distinct.
- Normalized pricing table and whitespace map, including free-tier and credit mechanics.
- Feature comparison separating table stakes, differentiators and distribution-proven features.
- UI/UX teardown with patterns to adopt, adapt or avoid; note originality and accessibility constraints.
- Per-competitor counter-positioning: the honest comparison, Folio's wedge, what to copy/not copy and the likely response.
- Ranked distribution plays with evidence strength, not hype.

### 5 · Design valid actions

Propose at most five prioritized actions using `references/action-catalog.md` and `assets/action-proposal.md`. Every action needs:

- evidence linked to source IDs;
- the target segment and the specific change;
- a testable hypothesis, leading metric and success/kill criteria;
- effort, cost, risks and guardrails;
- the required approval (`none`, `owner`, `owner+legal`, or `owner+security`);
- a review date and a default status of `proposed`.

Only external, code, spend, pricing or publishing actions require implementation or publication — the research agent proposes them; it does not execute them unless the user explicitly authorizes that exact action and the approval gate is met. Keep the Folio M1 boundary in mind: a proposal that requires M2 hosting, billing, external model calls or deployment is explicitly marked blocked on that prerequisite.

### 6 · Run the feedback loop

1. **Quality review:** re-read the report against the quality checklist below and the method's failure modes. Ask what evidence would change the recommendation. Record unresolved conflicts.
2. **Decision:** the reviewer accepts, rejects, defers or approves a time-boxed test. Record it in the ledger's `reviews` array with date, decision and rationale. Do not mark an action `approved`, `testing` or `done` without a matching review entry and the required approval.
3. **Outcome review:** at the action's review date, compare the metric to the success/kill criteria and record whether to scale, iterate or stop. Update the baseline and matrix; never rewrite the historical evidence.
4. **Re-research triggers:** competitor price or packaging change, significant launch or funding, a new direct substitute, a major shift in Folio's own wedge/constraints, after every action review, and at least a monthly refresh while a pricing/positioning decision is active.

Keep the ledger append-only for reviews and dated evidence. State the next refresh date and owner.

### 7 · Deliver and validate

When writing files, put the run in a dedicated folder — default `research/competitor-intel/<YYYY-MM-DD>-<slug>/` if the user wants repo artifacts — with at least `research.json` and `report.md`. Keep generated research out of `app/` and do not mix it into product source.

Validate the ledger before delivery:

```bash
python3 skills/folio-competitor-research/scripts/validate_research.py \
  research/competitor-intel/<date>-<slug>/research.json --strict
```

If the skill lives elsewhere, use the absolute path to `scripts/validate_research.py`. Fix all errors before presenting the report; explain any remaining warnings. The validator checks schema, dates, source links, pricing support, distribution labels, action guardrails and review-loop consistency. After changing the validator or ledger rules, run `python3 skills/folio-competitor-research/scripts/test_validate_research.py` to confirm the bundled fixture and regression cases still pass.

## Output contract

Always return or save these sections (the report template gives the exact shape):

1. Decision and scope (with as-of date and assumptions)
2. Executive answer and top recommended actions
3. Direct competitor set with directness rationale
4. Market segment and positioning
5. Normalized pricing comparison
6. Feature matrix with distribution-proof column
7. UI/UX teardown
8. Counter-positioning per direct competitor
9. Action proposals (IDs, approval, metric, review date)
10. Evidence gaps, confidence and freshness
11. Source log and review history

Do not end with only a narrative. Include the structured facts, sources and actions.

## Quality checklist

Before finishing, confirm:

- [ ] The research serves a named decision; assumptions are explicit.
- [ ] Every direct/partial competitor has a concrete directness rationale, not a vibe.
- [ ] Every price has a plan, unit, cadence, currency, date and source; missing prices are `unknown`.
- [ ] Every distribution claim states whether the feature exists and whether there is evidence it works.
- [ ] UI observations are from the public surface; no private screenshots are committed or copied.
- [ ] Recommendations respect Folio's wedge and current M1/M2 constraints; blocked dependencies are labeled.
- [ ] Every action has evidence, guardrails, approval, metric, kill criterion and review date.
- [ ] `validate_research.py --strict` passes; any remaining warning is reported.
- [ ] No credentials, personal data, copied assets or competitor code are included.
- [ ] The report leaves a re-check date and next trigger.

If the user only wants a quick answer, give the concise answer and offer to produce the full ledger/report; still apply the evidence labels and guardrails.
