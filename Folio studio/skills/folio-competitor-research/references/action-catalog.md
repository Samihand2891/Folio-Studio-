# Action catalog and guardrails

Research produces **proposals** unless the user explicitly authorizes a specific action. This catalog defines what counts as a valid action, which evidence justifies it, who must approve it and how it is reviewed. The ledger's `actions[].type` must use one of the IDs below.

## Rule of the house

An action is valid only if all of these are true:

1. It is linked to evidence (source IDs) and to a real decision or hypothesis.
2. It fits one of the action types below and states its exact change.
3. It respects Folio's current release boundary and owner decisions.
4. It names the required approval, cost/effort/risk and guardrails.
5. It defines a leading metric, success criterion, kill criterion and review date.
6. Its default status is `proposed`; it cannot become `approved`, `testing` or `done` without a matching review entry (and required approval) in the ledger.
7. It is reversible or time-boxed where possible; it never silently changes live pricing, publishes, deploys, migrates data, spends money or contacts people.

**External effects are opt-in.** The default research run writes only its own report/ledger in the allowed output folder. It does not edit `app/`, specs, tickets, `state.md`, pricing pages, emails, accounts or public posts without explicit scope and the appropriate approval. In the Folio repo, preserve other sessions' work and read `AGENTS.md`/`state.md` before any edit.

## Action types

| ID | Action type | When valid | Minimum evidence | Required approval | Default leading metric | Default review |
| --- | --- | --- | --- | --- | --- | --- |
| **A1** | Research memo / baseline update | Any research run; keeps the evidence ledger current. | Dated sources; confirmed facts distinguished from hypotheses. | `none` for the run folder; `owner` before changing shared repo docs or specs. | Decision clarity; validation errors = 0. | Next decision or scheduled refresh. |
| **A2** | Product spec / ticket proposal | A verified competitor pattern or user problem suggests a concrete Folio capability. | Observed workflow/feature evidence plus a clear gap in Folio's user journey; check against specs and D01–D19. | `owner` before adding/claiming a ticket or editing specs/code. | User-task success / prototype review pass. | Before implementation begins; recheck scope. |
| **A3** | UI / UX pattern prototype | A pattern appears across direct competitors or solves a demonstrated usability issue; original execution is expected. | At least one strong observed example, or two corroborating examples; explicit "do not clone" note. | `owner` before code; separate frontend ticket; no deployed experiment without approval. | Task time / error rate in local usability test. | After a time-boxed prototype/test. |
| **A4** | Template or portfolio-library expansion | Evidence of unmet segment or template/search opportunity; original designs only (D19). | Observed competitor gallery/SEO patterns or user requests; no copied assets/code/identity. | `owner` before catalog changes or public publishing. | Template adoption / qualified organic landings. | After a catalogue experiment or usage window. |
| **A5** | AI capability experiment | Bounded evidence that a generation/refinement capability matters; follows privacy/cost rules. | Observed competitor behavior + Folio feasibility gap; confirm current M1/W02 status. | `owner+security`; provider/privacy/spend decisions before any live call. | Task success, edit acceptance, cost per successful result. | Bounded eval; stop on privacy/cost failure. |
| **A6** | Pricing / packaging experiment | Billing/plans exist or an explicit willingness-to-pay test is approved; no uncapped spend or silent changes to existing users. | Verified competitor price/plan matrix + explicit hypothesis; current cost floor. | `owner+legal`; no live price changes without owner sign-off and migration plan. | Conversion / revenue / activation, guarded by churn and support load. | Pre-agreed test window; kill on guardrail breach. |
| **A7** | Distribution experiment | A distribution mechanism has at least a plausible evidence trail (usually candidate play) and respects privacy/anti-spam rules. | Observed/reported mechanism evidence; channel fit for Folio's buyers; explicit budget/time cap. | `owner+legal` before any public post, outreach, paid spend or tracking. | Qualified traffic / signups / activation from the channel. | Test window; stop if cost or complaints exceed guardrail. |
| **A8** | Content / comparison page or demo asset | There is a factual, useful comparison or explainer to test; claims must be sourced and dated. | Verified competitor facts with dates; fair comparison; no unverified negative claims. | `owner+legal` before publishing; draft only otherwise. | Search/referral traffic and assisted conversions. | After refresh cycle; re-verify facts. |
| **A9** | Integration / MCP / partnership proposal | A distribution or capability gap justifies a connector or partnership; security/terms review needed. | Observed ecosystem/marketplace evidence; compatibility/ToS check; no subscription resale without approval. | `owner+security`; legal review if using third-party trademarks/data. | Integration activation / qualified referrals / developer adoption. | After a technical spike or partner conversation. |
| **A10** | Monitoring trigger / re-research schedule | A price, launch, policy or metric could change the decision; keep research fresh. | Named triggers, owner and next-check date; no violating site terms or scraping behind login. | `none` for recording a trigger; `owner` before creating external automation. | Trigger freshness / time-to-detect material change. | At next scheduled date or event. |

## Approval matrix

| Approval value | Use for | What must be true before status leaves `proposed` |
| --- | --- | --- |
| `none` | Internal research memo (A1 in run folder), recording a monitoring trigger (A10). | Nothing external happens. If the action writes to shared repo files, use `owner` instead. |
| `owner` | Product/spec/ticket changes (A2), prototypes (A3), library changes (A4), scheduling automation (A10 when automated). | Owner explicitly approves the action (recorded in `reviews[]`), scope and any ticket ownership. |
| `owner+legal` | Pricing/packaging tests (A6), distribution experiments (A7), public content/comparison pages (A8). | Owner approval plus legal/privacy/claims review where relevant; for experiments, budget, guardrails, user impact and exit plan are recorded. |
| `owner+security` | AI capability/provider work (A5), integrations/MCP/partnerships (A9). | Owner approval plus privacy/security review; no credentials in logs/artifacts; data-flow and cost bounds documented. |

The approval field is a requirement, not a permission token. A review entry records who approved and what was approved; the status changes only when that evidence exists.

## Forbidden actions and practices

Never do any of these as part of this skill, even if a competitor does:

- Deploy, publish, migrate remote data, invite testers, change DNS, create accounts or send invitations/outreach/spend money without explicit authorization.
- Change live prices, plans, billing, trial limits or spend limits without owner authorization and the controlled process.
- Scrape logged-in areas, bypass paywalls/robots/rate limits, create fake accounts or automate abusive traffic.
- Copy competitor code, templates, assets, copy, brand elements or produce a pixel-for-pixel clone.
- Fabricate pricing, usage numbers, testimonials, benchmarks, URLs or "proven" distribution claims.
- Commit secrets, `.dev.vars`, API keys, cookies, real user data, private drafts, private notes or authenticated screenshots to the repository or reports.
- Add dark patterns (forced backlinks, deceptive trials, hidden cancellation, fake urgency) or recommend them.
- Use consumer AI subscription login (claude.ai/ChatGPT) inside Folio or resell rate limits without partner approval.
- Treat a competitor's marketing page as independent proof of traction or quality.
- Edit another session's ledger claim, code or uncommitted work; overwrite `state.md`; reset fixtures; run remote migrations.
- Change Folio provider/model keys or budgets from a research task.

## Action priority and selection

Use this lightweight ranking only to order decisions, not to invent precision:

- **Evidence confidence** — high / medium / low from section 7 of `method.md`.
- **Expected impact** — 1–5 on the named metric, with one-sentence reasoning.
- **Effort / risk** — S/M/L or 1–5, including approval and dependency cost.
- **Sequence** — action order should respect M1/M2 prerequisites (for example, no live pricing test before billing exists; no public distribution experiment before the site/claim is ready and approved).

Keep at most five actions. Prefer one to three. Every action needs a source link and an explicit outcome that would change the plan. Include blocked/deferred actions only when they explain a dependency or priority decision.

## Review loop contract

Reviews live in the ledger's `reviews[]` array and `assets/review-entry.md`. Each review records:

- date (ISO), reviewer/owner and decision (`approve`, `reject`, `defer`, `test`, `complete`, `stop`, `refresh` or `schedule`);
- the `actionId` when reviewing an action (optional for research refreshes);
- what was reviewed (evidence/approval/metric), and the rationale;
- resulting next step and revisit date.

Rules the validator enforces:

- An action with status `approved`, `testing` or `done` must have a matching review entry with an approve/test/complete decision.
- An action with status `rejected` or `deferred` must have a matching review entry with reject/defer.
- A review's `actionId`, if present, must exist; reviews and action IDs are append-only references.
- A research refresh with no action does not need an action review, but the ledger must still update `asOf` and the report when facts change.

## Feedback cadence

- **Before delivery:** quality review only; no external action. Run the validator, address warnings and state assumptions.
- **On a decision:** owner records approve/reject/defer/test; if approved, the action gets an owner and implementation/experiment start date.
- **At the review date:** compare measured result to success/kill criteria; record `complete`, `stop` or a new `testing` review entry. Update the baseline and recommendation. Never erase the earlier evidence.
- **Recurring:** re-check direct competitors, stale prices and trigger events at least monthly while positioning/pricing is active; immediately on a major competitor launch or price change.
