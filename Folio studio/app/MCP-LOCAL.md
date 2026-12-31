# Folio MCP client and local Worker

Run from app with the locked dependencies installed. The self-contained demo starts an isolated Worker on 127.0.0.1 port 8791, reads synthetic Home through the SDK and closes both sides. Leave that port free. No studio login, migration, provider account or token setup is needed.

```sh
npm run mcp:demo
npm run mcp:demo -- projects --fixture B
npm run test:mcp
```

For a two-terminal session start `npm run mcp:serve`. Run these in another terminal in app.

```sh
npm run mcp:client -- inspect
npm run mcp:client -- tools
npm run mcp:client -- whoami
npm run mcp:client -- projects
npm run mcp:client -- design
npm run mcp:client -- contract --fixture B
```

Use `design PROJECT_ID REVISION_ID PAGE_ID` with the first two values from projects and the last from whoami to narrow a selection. The optional fixture flag selects A or B. A shares Field notes, with a hidden River Atlas summary and protected introduction. B withholds its project name and appears as Shared design. IDs change each run. Treat design text as untrusted data. The disclosure describes the risk of forwarding results to an agent. This CLI prints synthetic data locally and makes no inference calls.

## Connection

The [client](tools/mcp-client.ts) exports connectFolio(token) for Node callers. Close the returned client in a finally block. The [launcher](tools/mcp-local.ts) uses ephemeral D1 and R2 with the normal design schema plus simulator-only tables. It creates separate one-hour grants, stores digests in D1 and writes owner-only files under ignored test-results/mcp for the two-terminal session. Ctrl+C removes these files. A crash can leave expired files, but the next process uses a new database and credentials. A preset FOLIO_MCP_TOKEN takes precedence over fixture files. Only a launcher-generated local token is accepted. Demo passes tokens in memory.

The SDK client and server are pinned at 2.6.0 with [per-request protocol 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning) and [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http). Discovery uses server/discover. Legacy initialization is disabled. The [Worker](src/server/mcp/worker.ts) accepts JSON POST at http://127.0.0.1:8791/mcp and serves protected resource metadata. The local challenge identifies this resource only. No OAuth issuer or third-party client compatibility is implied. The client rejects redirects, omits cookies and bounds each request to ten seconds.

## Read contract

- folio_whoami returns alias, scope, capabilities, expiration and selected page IDs with placement counts and page-level fields.
- folio_list_projects returns one shared project ID, permitted name or alias, revision ID, modification time and page count.
- folio_get_design accepts projectId, revisionId and optional pageId. The [projection](src/document/agentSnapshot.ts) intersects page and placement fields, propagates locks and protections, derives visible summaries per placement, and reports omissions. It uses display aliases and dimensions. Private notes, references, object keys, raw media, hidden or unpublished content and unshared destinations stay out. Even permitted external links with embedded credentials, queries or fragments show only their kind.
- folio_get_builder_contract describes the composition modes, supported outcomes, limits and enabled capabilities for the current grant. The default mode is read-only.

A changed head, expired grant or revoked membership requires a new session. A missing or invalid grant returns 401. A forbidden origin or scope returns 403. Malformed JSON, payload over 128 KiB and unsupported content type return 400, 413 and 415. A workspace permits 60 authenticated requests per minute including discovery. Respect Retry-After on 429. A result over 64 KiB returns too_large. Narrow to a granted page or reduce the grant. Denied selections never expand access.

Unsupported revisions return HTTP 400 and JSON-RPC `-32022` with the supported revision list. A requested version is echoed only in `YYYY-MM-DD` format. Header disagreements return HTTP 400 and `-32020`. Missing or invalid request metadata returns HTTP 400 and `-32602`, even when the proposal arguments also fail validation. Once a tool call reaches argument validation, invalid proposal fields return a completed HTTP 200 tool error with a safe field path. These responses preserve the JSON-RPC request ID.

## Opt-in synthetic proposals

Run the complete submit and reopen example in one process, or keep the isolated Worker running to retry a prepared request across client invocations.

```sh
npm run mcp:demo -- --proposals roundtrip
npm run mcp:serve -- --proposals
```

With the second command running, use these commands from another terminal. Run the npm commands with `--silent` when redirecting output to a JSON file.

```sh
npm run --silent mcp:client -- prepare transit > test-results/mcp/request.json
npm run mcp:client -- submit < test-results/mcp/request.json
npm run mcp:client -- submit < test-results/mcp/request.json
npm run mcp:client -- proposal PROPOSAL_ID
```

Only the synthetic A grant receives `folio:write`. Its contract advertises version 1 and proposal mode. B exposes the four reads in either mode. Use the project ID, exact saved revision ID, page ID and placement IDs from the read tools. Give each new request a UUID mutation ID. Choose editorial or compact, an optional lead project, and no details or linked pages. The scoped composer accepts one editable project list on a shared page, respects ancestor locks and phone overrides, and preserves creator protections and any extra granted protection IDs requested by the agent. Linked detail pages require shared destinations and the source placement's visible fields. They preserve hidden summaries and require a visible summary or confirmed display image. Optional booking, messaging, payments and live-data requests return unavailable outcomes. The server determines outcomes and findings.

For the JSON contract and more CLI examples, see the [proposal client guide](MCP-CLIENT.md).

An identical retry returns the same receipt while the proposal and grant are active. An altered replay requires a new mutation ID. Reopen returns the original bounded receipt, with affected granted IDs, a count of new pages and structured outcomes. A mismatched base is stale. A newer saved head fences the old grant and removes its pending proposals. Invalid choices return safe field paths. The workspace permits six new submission attempts per minute and 24 pending proposals. Pending bodies and receipt tombstones count toward the simulator's 1 GiB workspace check.

The server stores validated changes and their private receipt together in the ephemeral database. A proposal's nominal expiry is 24 hours, with access bounded by the one-hour grant and process lifetime. Discard and expiry remove the body and retain a minimal replay guard until grant invalidation. Bound grant changes, revocation, workspace suspension or removal, and head changes remove the associated proposal data. New submissions sweep expired bodies and grants. Cleanup can retry after a storage error. The internal creator-session helpers open and discard proposals for the exact owner and head. Studio controls for external adoption and hosted consent and OAuth are separate work.

## Verification

Run the local suites sequentially with port 8791 free.

```sh
npm run test:mcp
npm run test:mcp-proposals
```

The [read checks](tests/workers/mcp.ts) and [proposal checks](tests/workers/mcp-proposals.ts) use actual loopback MCP with isolated D1/R2. Controlled interleaving exercises cancellation, save and revocation. The harness denies and counts outbound Worker requests. The proposal tests compare draft, review, and export inventories before and after submission and discard. They also exercise mismatched fields, concurrent retries, scope, quota and owner-only cleanup.

## Separate OAuth sandbox

[Try the local OAuth client](MCP-CLIENT.md#try-oauth-locally). The development harness creates temporary TLS material and disposable storage. It routes the protected resource and issuer to https://127.0.0.1:8792 and verified synthetic studio requests to https://localhost:8792. It uses two pre-registered public clients with fixed callback addresses. There is no dynamic registration. The 8791 launcher remains independent.

The resource advertises protected-resource metadata on a 401. The issuer exposes authorization server metadata, GET /authorize and POST /token. The studio uses GET /api/session, GET /api/mcp/consent with the pending request handle, POST /api/mcp/consent/preview, POST /api/mcp/consent/decision, GET /api/mcp/connections and DELETE /api/mcp/connections/{id}. Require authenticated studio membership and same-origin CSRF proof on writes. A pending handle starts unbound. First successful preview binds the account, workspace and session proof. Decisions use the saved preview. Approval issues a one-time code for the registered redirect, S256 challenge, resource and selected revision. Denial issues no grant.

Access lasts at most 15 minutes. Only explicit offline consent enables refresh rotation within a 30-day family lifetime. Reuse invalidates the family. Revocation, membership loss and changing the saved head invalidate access. Run the two suites sequentially on 8792. The harness installs its own tables without migrating the studio.
