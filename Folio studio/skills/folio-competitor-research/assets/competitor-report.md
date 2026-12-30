# Folio Studio competitor research

**As of:** YYYY-MM-DD · **Slug:** `<slug>` · **Ledger:** `research.json`
**Decision:** ...
**Segment / market:** ...
**Assumptions:** ...

## 1 · Executive answer

- **Answer to the decision:** ...
- **Top findings (3–5, each with evidence label + source IDs):**
  1. ...
  2. ...
  3. ...
- **Recommended actions:** ACT-1 (...), ACT-2 (...), ACT-3 (...)
- **Confidence:** high / medium / low — why.

## 2 · Direct, partial and watch competitors

### Direct set

| Competitor | URL | Segment | Directness | Why it is direct (specific) | What would change the ring | Source IDs |
| --- | --- | --- | --- | --- | --- | --- |
| | | | `direct` | | | |

### Partial / watch / adjacent

| Competitor | Class | Overlap | Difference | Trigger to revisit | Source IDs |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

## 3 · Market segment and positioning

| Competitor | Who it is built for | Entry motion | Price posture | Where Folio overlaps | Where Folio is distinct |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

**Positioning map notes:** describe clusters and whitespace. Tie claims to evidence; no hand-wavy market-size numbers unless sourced.

## 4 · Pricing comparison (normalized)

State FX assumptions and as-of date. Show raw price and normalized comparison. Mark unknown values clearly.

| Competitor | Plan | Raw price | Cadence / unit | Normalized monthly (USD) | Free/trial limits | Credits/usage limits | Hosting/domain/export gate | Watermark / badge | Source | Freshness |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | | | | |

**Pricing observations:** cheapest paid entry, free-tier generosity, credit pressure, annual discount, portability/hosting costs, white space. Suggested Folio pricing is a hypothesis, not a competitor fact.

## 5 · Feature matrix and distribution-proven features

### Product features

| Feature | Category (table stakes / differentiator / distribution) | Competitors shipping it | Evidence label | Folio relevance | Verdict (`adopt` / `test` / `skip` / `watch`) | Source IDs |
| --- | --- | --- | --- | --- | --- | --- |
| | | | | | | |

### Distribution mechanics

| Mechanism | How it acquires/distributes | Competitor(s) | Feature evidence | Usage/outcome evidence | Overall proof | Implication for Folio | Source IDs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | `observed` / `reported` / `inferred` / `unknown` | | |

Remember: a feature existing is not proof it drives distribution. Do not write "proven" unless the evidence supports it.

## 6 · UI / UX teardown

For each competitor with meaningful UI evidence:

### `<Competitor>`

- **Surfaces inspected (date, viewport, public/anonymous):**
- **Flow:** landing → entry → creation metaphor → AI handoff → responsive/phone → review/publish/export → paywall.
- **Patterns to adopt/adapt:**
- **Patterns to avoid / not copy:**
- **Accessibility / performance observations (only if observed):**
- **Screenshots:** kept private at `<path or not captured>` — never committed.

## 7 · Counter-positioning per direct competitor

### `<Competitor>`

- **Their promise in one line:**
- **Their real strength (with evidence):**
- **Their likely weakness relative to Folio's wedge:**
- **Folio's honest comparison:** what Folio does better, worse, or not at all today.
- **How to compete:** specific product/message/segment move.
- **What not to copy:**
- **How they could respond:**
- **Current status/disproof:** what would make this assessment wrong?

## 8 · Evidence gaps, conflicts and freshness

| Gap/conflict | Affected competitor(s) | Why it matters | How to verify | Blocking? |
| --- | --- | --- | --- | --- |
| | | | | |

Freshness: `<current/aging/stale counts>`; next refresh date: `YYYY-MM-DD`.

## 9 · Proposed actions

| ID | Type | Action | Hypothesis | Evidence | Confidence | Effort/Cost/Risk | Approval | Metric | Success / kill | Review date | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ACT-1 | A1 | | | | | | | | | | `proposed` |

### Action details

For each action, include the structured details from `assets/action-proposal.md` or point to `research.json`.

## 10 · Feedback and review plan

- **Next review/refresh date:**
- **Triggers to re-run research:**
- **Review log:** link to `reviews` in `research.json` and/or `review-log.md`.
- **Open questions for the owner:**

## 11 · Source log

| ID | Title | Publisher tier | Kind | URL | Accessed | Effective date (if shown) | Supports | Quote/note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | | official | pricing | | | | | |

## Validation

- Command: `python3 skills/folio-competitor-research/scripts/validate_research.py <path> --strict`
- Result: errors `0`, warnings `0` (or list remaining warnings and why acceptable).
