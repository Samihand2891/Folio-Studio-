# Review entry — feedback loop

Copy this into the run's review log and mirror the core fields in `research.json` → `reviews[]`.

**Date:** YYYY-MM-DD
**Reviewer / owner:**
**Scope:** `research refresh` or `action <ACT-ID>`
**Decision:** `approve` | `reject` | `defer` | `test` | `complete` | `stop` | `refresh` | `schedule`

## What was reviewed

- Evidence / source IDs:
- Assumption or hypothesis:
- Metric / result (if an action is being reviewed):
- Guardrails / complaints / cost / privacy check:
- Conflicts or missing evidence:

## Decision and rationale

Why this decision? What would change it?

## Next step

- Owner:
- Action / task:
- Budget cap (if any):
- Next review date:
- Updated ledger fields:
  - `asOf`:
  - `actions[].status`:
  - Report refresh needed? yes/no — what changed?

## Check

- [ ] The decision is recorded in `research.json` reviews with the same date and actionId (when applicable).
- [ ] No old evidence was silently rewritten; new evidence is appended with source/date.
- [ ] The action still has approval, guardrails, metric and kill criterion if it moves to `approved`/`testing`.
- [ ] Next research trigger is explicit.
