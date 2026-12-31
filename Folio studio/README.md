# Folio Studio

A visual website editor for people who don't write code. Creators start from a blank page or a writing starter, compose responsive pages by dragging and typing, preview desktop and phone, save and recover drafts, and download a ready-to-host static website ZIP.

> **Status:** M1 in development — hosted editor plus portable website ZIP. Direct Folio hosting and rollback are M2. No public deployment yet; access is invite-only. See [state.md](state.md) for the current task ledger.

## Stack

- **App:** Astro + React + TypeScript (`app/`)
- **Runtime:** Cloudflare Workers with D1, R2, Cloudflare Images, KV and Cloudflare Access
- **Checks:** contract tests, local Worker integration scripts, Chromium browser journeys

## Repository layout

| Path | Purpose |
| --- | --- |
| `app/` | Implementation, tests, migrations and local run guide |
| `spec/` | Product requirements, behavior and acceptance specifications |
| `index.html` | Original local prototype (preserved, separate from the app) |
| `state.md`, `implementation-plan.md` | Current ledger and ticket acceptance criteria |
| `context.md`, `Decisions.md`, `ChangeLog.md`, `Flow.md` | Handoff and project history |

## Run locally

Requires Node 24 and npm 10+. From `app/`:

```bash
npm ci
npm run migrate
npm run seed
npm run typecheck
npm test
npm run build
npm run dev
```

Add `LOCAL_FIXTURES=on` to `app/.dev.vars` before running dev, open http://127.0.0.1:4321 and pick a synthetic local account (A/B/C). Stop with `npm run dev -- stop`.

Focused browser checks run individually against the local Worker (for example `node tests/browser/workspace.mjs`). See [app/README.md](app/README.md) for the full check list and fixtures, and [app/STAGING.md](app/STAGING.md) for the private staging procedure.

## Boundaries

- Never commit credentials, `.dev.vars`, real user data or private drafts.
- `index.html` and the founder's local browser drafts are preserved; no silent template reset or migration.
- Remote deployments and migrations require explicit owner authorization.
