# 10 · Application architecture

**Confirmed D09–D12.** The hosted beta supports isolated creator workspaces, Blank, Writing and catalog designs, visual editing, phone layouts, save and recovery and ready-to-host ZIP downloads. Folio hosting and reviewed publication with rollback follow in the next milestone. The initial manual trial defers Hugo exchange, external model calls and live integrations. [D18](15-website-builder.md) defines the core website builder. **Inherited direction.** Use Cloudflare for application hosting and storage. Keep DeepSeek as the intended provider for a later assistant. **Proposed beta implementation.** Use one TypeScript codebase with separate studio and public route boundaries. The following is a design to validate in Workers. No deployment or tested dependency version is implied.

## ARC-01 · Runtime responsibilities

| Layer | Responsibilities | Boundary |
| --- | --- | --- |
| Studio | Astro shell with a hydrated React editor. Typed commands, undo, local recovery and an explicit sync queue. | Only a verified creator opens their workspace. Keep server credentials outside browser bundles. |
| Document library | Versioned Zod schemas, migrations, layout resolution, component definitions, validators and public projection. | Pure transforms over typed inputs. No ambient network or database access. |
| Renderer | Shared semantic components and styles for working preview, review, beta static export and direct publication when enabled. | Receive an explicit document or public projection. Only studio code supplies selection controls. No arbitrary site builds. |
| Worker | Astro server routes, auth middleware, scoped services, object streaming, conditional writes and private export assembly. Add public pointer resolution with hosting. | Enforce allowed hosts before dispatch. Public requests can only read approved material. |
| D1 | Identities, project heads, immutable revision metadata, links to assets, operation receipts, reviews and export state. Release history follows with hosting. | Authoritative for ownership, visibility, limits and state changes. |
| Private R2 | Immutable document bodies, imports, media, references and staged archives. | Address by server-generated keys through scoped services. Never expose a bucket listing or raw storage key. |
| Deferred integrations | DeepSeek requests through the studio API. Scheduled GitHub snapshots for opted-in connections. | Quotas, secrets, failures and retries stay outside the core save and publish paths. |

Choose a small typed reducer for the initial editor. Introduce extra infrastructure only after measuring a concrete problem. Use one private studio origin first. Add a separate public origin on the Worker for the hosting milestone. Split scheduled jobs into a second Worker if the selected adapter needs it. Recheck current [Astro adapter guidance](https://docs.astro.build/en/guides/integrations-guide/cloudflare/) and [Workers setup](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/) when pinning dependencies.

## ARC-02 · Identity and route isolation

Protect the entire studio origin, including its API, draft media and review responses, with Cloudflare Access. Use the [Access validation guidance](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) to verify signed identity, configured issuer, intended application audience, validity window and a nonempty human subject on the server. Reject missing or unverified identity. Ignore raw email headers as proof of identity.

Admit only invited accounts. Bind a verified invitation to an issuer and subject once. Enforce active workspace membership at every request and again at commit. Resolve scope from authenticated identity and the actual resource. A client-supplied owner field, copied document or public handle cannot grant permission. Scope asset reads, upload completion, usage records, import sessions, reviews and history as strictly as drafts. Reject write requests outside the studio origin and require a session-bound anti-forgery check. Use private, no-store responses for personalized data.

In beta, leave public routing and live mutations disabled. In the next milestone, serve visitor routes under the separate public origin in [PUB-02](09-publishing-and-export.md#pub-02--addresses-navigation-and-direct-visits). Only permit public reads and known static application assets. The public host exposes no studio endpoints, authenticated preview or upload service. Reject other hosts. Explicitly disable or protect alternative deployment and preview addresses. Check the [Workers routing guidance](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) for each environment.

## ARC-03 · Persistent relationships

Use opaque IDs with workspace-scoped foreign keys. Enforce scope in query predicates and database constraints. Index ownership lookups, project history by timestamp, active handle, expiring sessions and reverse asset references.

| Resource | Essential data and constraints |
| --- | --- |
| Accounts, invitations, workspaces | Unique issuer and subject, admission and suspension state, one creator per workspace. Hosting adds a unique normalized handle, nullable live release ID and increasing live generation. |
| Projects and revisions | Project title and draft head. Immutable revision with project, parent, schema version, body key, digest, byte count, creation time and origin. Separate checkpoint names and retention pins. |
| Assets and associations | Workspace, purpose, type, digest, private key, size, processing state and usage. Link every revision and release to all required assets. An attachment requires an allowed purpose and completed object. |
| Import sessions and receipts | Actor, workspace, operation, target, unique mutation ID, normalized request digest, outcome and resource ID. Retain compact success receipts through the supported retry window. Never silently execute an expired retry as new. |
| Reviews and downloads | Candidate digest, draft revision, renderer version, route manifest, review checks, packaging status, archive digest, creation and expiry times. |
| Hosting milestone | Destination, expected generation, immutable release and append-only publication transitions with actor, before, after and time. |
| Deferred integration records | Approved connection and source, dated GitHub snapshot and status, scoped AI reservations and actual usage. No secrets or private prompts in usage rows. |

Use the [data contract](08-data-and-sync.md) for document contents. Apply [resource limits](11-security-and-costs.md) before staging bytes and again at finalization. Reserve capacity for concurrent uploads. Verify media before binding to any document. Deduplicate only within the authorized workspace and purpose. Free abandoned reservations on expiry.

## ARC-04 · Atomic changes

An accepted save, restore, publish or rollback must cause exactly one visible transition even when a connection drops. Resolve previously accepted mutation IDs before evaluating stale state. Only return a prior outcome to an actor who still has access.

1. Stage immutable objects using unique private keys. Validate digests, referenced asset readiness, projection and quota. Storage writes may succeed before the database step. Keep these objects unreachable from public routes.
2. Use a [D1 transactional batch](https://developers.cloudflare.com/d1/worker-api/d1-database/) of prepared statements. Guard the first insert with the active owner, correct scope, expected head or live generation and valid candidate. Gate all subsequent statements on the unique winning operation record. A conditional update affecting zero rows is a logical conflict, so design guards to prevent orphan events or false receipts. Treat mismatched dependent row counts as a transaction failure through constraints. Test the actual batch in the Workers runtime.
3. Register dependencies and the new pointer, record the event where required and store the receipt in that same transaction. Publish, unpublish and rollback increment the live generation even if the destination had previously been live. This detects changes away from and back to the same release. Never advance a draft head as a side effect of publishing.
4. Read the committed outcome. For a lost response, retry with the same ID. On a concurrent duplicate, resolve the winning receipt. If another change won the race, return a conflict without altering either old state or newer state. Remove unreferenced staged objects through delayed cleanup.

## ARC-05 · API contract

Paths are relative to the studio origin. The proposed routes below describe semantic operations. All mutations use a scoped idempotency key and validated payload. Responses include a request ID for support. **P** stands for `/api/projects/:projectId`.

| Method and path | Inputs → outcome |
| --- | --- |
| GET `/api/session`, GET `/api/projects` | Verified identity → current workspace, relevant limits, private project summaries and recent export status. Add live source and generation with hosting. |
| POST `/api/projects`, GET `P` | Blank or starter choice → new private design. Read → authorized head, document and media manifest. |
| POST `/api/assets`, PUT `/api/assets/:id/parts/:part`, POST `/api/assets/:id/complete` | Purpose, sizes and digests → scoped upload, resumable chunks, verified immutable asset. GET `/api/assets/:id` streams authorized media. |
| POST `/api/imports`, POST `/api/imports/:id/confirm` | Staged source → inspected conversion with warnings → private project after confirmation. |
| PUT `P/revisions`, GET `P/revisions`, GET `P/revisions/:id` | Base revision, mutation ID, versioned document → acknowledged revision and digest. Reads list history or retrieve one retained revision. |
| POST `P/checkpoints`, POST `P/restore` | Name and selected revision → retention pin. Expected head, target revision and optional page selection → reviewed restore as a new revision. |
| POST `P/reviews`, GET `P/reviews/:id`, POST `P/reviews/:id/checks` | Cloud revision and output type, plus handle and expected generation only for publishing → immutable review, authenticated preview, recorded viewport checks and issues. |
| POST `P/exports`, GET `P/exports/:id`, DELETE `P/exports/:id` | Output type, source revision and review ID for website ZIP → private status, authorized verified download stream or cancel of a preparing job. Use distinct schemas for the website and private backup. |
| Hosting milestone · POST `P/publish`, GET `/api/releases` | Candidate ID, digest and expected generation → public address and release ID. Read → live pointer and retained history. |
| Hosting milestone · POST `/api/releases/rollback`, POST `/api/releases/unpublish` | Expected generation and confirmed target → new live generation and resulting pointer, possibly empty. |
| Deferred · POST `/api/assistant` | Optional selected scope, revision and request → validated proposal. No direct persistence authority. |

Use structured errors with stable code, human-readable action, optional field paths and retry hint. Use 401 for expired identity at the API, 403 for disabled access, 404 for inaccessible objects, 409 for conflicts, 413 for oversized payloads, 422 for invalid documents, 429 for request limits and 503 for transient service failure. An Access redirect or HTML login page during an API request is a reauthentication signal. Never parse it as a successful save.

## ARC-06 · Download assembly

Serialize an approved public projection once per reviewed revision, target and renderer version. For the website ZIP, generate static HTML and a bounded file manifest from trusted templates. Use only normalized relative archive paths, enforce uniqueness and forbid traversal. Disallow reserved device names and case-insensitive path collisions. Never interpolate untrusted filenames as archive paths. Stream verified assets from private storage. Avoid buffering the full package in Worker memory. Stage the complete archive privately, then verify its file list, internal destinations and digests before offering it. Record the revision, timestamp and output kind separately from short-lived bytes. Authorize the download against its workspace at retrieval time. A cancelled export cannot affect any project pointer.

A website ZIP must match [PUB-05](09-publishing-and-export.md#pub-05--downloadable-website-and-other-portable-output) when opening a local file in a browser and when served from a static host. The [original writing starter](04-components-and-templates.md) uses the same document and renderer as a blank site. No Hugo runtime, source import or Markdown package is required for beta. Private backups use the editable document and require an explicit private-data disclosure. No export can run supplied themes, execute imported code, contact an arbitrary build service or open a public route.

## ARC-07 · Integration and deployment checks

- **Deferred.** Refresh approved GitHub identities on a schedule only when live integration is introduced. Validate dates and contribution counts, store complete snapshots and swap only after success. Public reads resolve the active release's approved identity. A draft username change cannot redirect an existing feed. Keep the last successful snapshot and timestamp on failure. No visitor-triggered upstream request.
- **Deferred.** Route optional AI through [the assistant contract](07-ai-assistant.md). Keep provider credentials in Worker secrets and model settings in deployment configuration. Missing keys disable the integration and preserve core editing.
- Isolate local development, staging and production by host, credentials, D1 database and R2 bucket. Local test principals and fixtures must fail closed outside local development. Staging requires real identity checks and synthetic content. Use placeholder bindings in version control.
- Pin compatible dependencies and runtime configuration. Test migrations on a copy before rollout. Expand schemas before deploying writers, support retained documents and releases with compatible readers and verify rollback before removing old fields. Never silently rewrite an imported design on deployment.
- Before inviting testers, execute [acceptance scenarios](12-testing-and-acceptance.md) against the Workers runtime and repeat route, cache and sign-in checks on staging. Verify concurrent commits, interrupted storage writes, disabled integrations and restoration from backups. Record environment, build, commands and results. Distinguish local simulation from hosted evidence.

## Local implementation record

T01 uses [local commands](../app/README.md) and a loopback development check at GET `/api/smoke`. The Worker returns `{"build":"folio-m1-local"}` only during local development. Other requests receive 404. Check the original checksum and module boundaries on each build. See the [ledger](../state.md) for verified versions and remaining gates.

T02 local development uses [synthetic sessions](../app/README.md#local-identities). GET /api/session returns accountId, workspaceId, local, limits and csrf. Use the token as X-Folio-CSRF on same-origin writes. Bind the email invitation once to the signed issuer/subject pair. A revoked invitation fails both admission and the final read. On 401 sign in again, on 403 check admission. Never send proof tokens to the client. Validate the real issuer separately at T15.

T33 permits an unauthenticated GET /local only with the local fixture guard active. In that mode an empty browser visits / and receives a redirect to /local. The API still requires a verified session. All other hosts and release builds must reject /local.
T35 checks membership by issuer and subject first. Only pending invitations can bind. A repeat visit makes no membership update. The contract test checks locally signed JWT fixtures, and the Worker test suspends an isolated test invitation at first binding. Real Access remains a staging check.

T13 implements private export jobs and verified streaming ZIP assembly in [app/src/server/services/exports.ts](../app/src/server/services/exports.ts). The Worker uses Astro's request execution context for post-response packaging, D1 records progress, review/revision links and expiry, and R2 holds staged archives under workspace-scoped export keys. Lazy cleanup removes expired or cancelled bytes and revision pins; scheduled cleanup remains T30. The shared visitor projection now carries the display descriptors of used images and uses renderer version `folio-static-3`, so packaging rechecks frozen digests without contacting mutable source data. The [lightweight task record](../state.md) lists points for higher-end review. Local checks do not validate real Cloudflare binding behavior or latency.

T15 staging preparation lives in [the private staging procedure](../app/STAGING.md). Record the deployed version, Access policy, migration rehearsal, spending alerts and two-account evidence after an authorized staging run.

**T28 · Local v2 recovery · 2026-12-29**

The Worker delegates backup and import validation to `app/src/server/services/backups.ts`. Storage in `storage/imports.ts` binds an immutable R2 manifest to a D1 import session and pins verified media. The conditional creation batch in `storage/projects.ts` makes the import ID the creation key. Terminal cleanup removes staging bytes before marking cleanup complete, so a failed deletion can be retried without losing the receipt. See the [endpoint contract](../app/BACKUP-API.md).

**T30 · Local workspace operations · 2026-12-29**

The [workspace API](../app/BACKUP-API.md) derives scope from the verified session. Cleanup accepts continuation cursors for bounded passes. Only internal jobs supply maintenance clocks and process delayed removal. No production scheduler is installed. The service must retry interrupted object deletion before marking removal complete.

## ARC-08 · Website builder boundary

Resolve a private brief against a saved outline, propose a site plan and create a separate candidate. Bind the candidate to its source and validate it before preview and adoption. Keep generation behind a narrow interface so synthetic workflow tests and live generation evidence remain distinguishable. The same semantic renderer serves accepted designs, review and ZIP. See [WEB-05](15-website-builder.md).
