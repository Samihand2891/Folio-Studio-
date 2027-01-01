# Try the Folio proposal client

Run from `app/` after installing the locked dependencies. This example uses only synthetic fixtures in a disposable Worker. Close any existing launcher on port 8791 before using the single-command demo or running the tests.

```sh
npm run mcp:demo -- --proposals roundtrip transit
```

The client reads the saved Home selection, chooses Transit Study as the lead in an editorial layout, requests no new detail pages and preserves the protected introduction. It submits the choices, opens the resulting private receipt by ID and checks that both responses match. Look for `"reopened": true`. Check the status and outcomes separately. Reopening proves retrieval, not that every feature is available. When the command ends the isolated database is gone.

## Keep a proposal open and retry it

Start the launcher in one terminal.

```sh
npm run mcp:serve -- --proposals
```

In a second terminal in `app/`, use the following commands. Leave FOLIO_MCP_TOKEN unset when using the launcher’s fixture files. The default identity is A. Identity B remains read-only. Use one session for the entire example because IDs and grants change on restart.

```sh
npm run mcp:client -- whoami
npm run mcp:client -- contract
npm run mcp:client -- design
mkdir -p test-results/mcp
npm run --silent mcp:client -- prepare orchard > test-results/mcp/request.json
cat test-results/mcp/request.json
npm run --silent mcp:client -- submit < test-results/mcp/request.json > test-results/mcp/receipt.json
cat test-results/mcp/receipt.json
npm run mcp:client -- proposal "$(node -p "require('./test-results/mcp/receipt.json').proposalId")"
```

- **Prepare** creates a fresh mutation ID without submitting anything. Omit the placement ID to use transit on the synthetic fixture. The request pins the project, saved revision, selection and version. Check the entire file before submission.
- **Submit** reads a single UTF-8 JSON object up to 128 KiB from standard input. The protocol envelope also counts toward the Worker’s limit. Invalid structured choices fail before transmission. The Worker independently checks visibility, authorization, quota and the current source.
- **Retry** by submitting the same file again if a reply is lost. The proposal ID stays the same. Editing the file and reusing that mutation ID causes a replay conflict. To request a different proposal, prepare a new file, edit its choices and submit it once.
- **Inspect** a receipt using its proposal ID before expiry, while still authorized. The receipt exposes a summary of changes, server outcomes and validation findings. It cannot be used to apply, export or publish. Press Ctrl+C to stop the launcher. The two JSON files you redirected stay in the ignored test-results folder.

## Choices and limitations

Use only the versioned [submission schema](src/document/mcpProposal.ts). The layout can be editorial or compact. Choose none or linked-pages for details. Use an explicit project placement for the lead. Preserve can add protections. Server-side protections remain mandatory even if the array is empty. Service requests are limited to booking, messaging, payments and live-data. Such requests remain unavailable. An expired or revoked grant, stale revision or changed fixture requires a fresh inspection.

The default [read-only demo](MCP-LOCAL.md) still works with no write option. The client refuses ambiguous explicit fixture and environment-token combinations. No provider key, paid inference, hosted OAuth or access to a real studio workspace is involved. Receipt retrieval here is separate from opening and adopting an external proposal in the studio.

## Verification

Stop the launcher first. Run these individually so each check can use the isolated loopback port.

```sh
npm run test:mcp-wire
npm run test:mcp
npm run test:mcp-proposals
npm run test:mcp-client
```

The [client test](tests/workers/mcp-client.ts) starts real CLI subprocesses and checks standard input, output, exit codes, denied access, exact retry, conflicting reuse and unchanged source. The Worker tests cover transport and lifecycle policy separately.

## Protocol and failure handling

The client connects only to `http://127.0.0.1:8791/mcp` using SDK 2.6.0 and revision 2026-07-28. It discovers the service, reads the catalog including subsequent pages and calls only a single matching tool with an output schema. Success requires structured data. Receipt validation also checks the project and saved revision after submission and the requested ID on retrieval. There is no automatic downgrade or retry on interruption.

The [wire suite](tests/workers/mcp-wire.ts) uses a simulated HTTP peer and includes a ten-second transport timeout. The real Worker suites use JSON replies. Event streams and redirects are simulated in the wire suite. For transient errors retry the exact saved JSON. If the proposal expired or the grant changed, start from a fresh inspection. If access is denied, check the launcher, grant and fixture before changing the request. The one-hour grant and launcher lifetime take precedence over the 24-hour proposal retention limit.

### When a call stops

Discovery must advertise revision `2026-07-28` and tools. Older-only peers and peers without tools stop before a catalog request. A header mismatch or malformed reply fails the command. For HTTP 429 from the local minute window, wait a minute and retry the same file. CLI output stays empty on failure. The client refuses local credentials embedded in tool arguments or results. A submission receipt must name the prepared project, revision and selected page. Retrieval must return the requested proposal ID.

A replacement grant cannot read a previous grant’s receipts, even on the same saved head. A new head invalidates the grant and its pending receipts. Inspect again and prepare a new request after either change. Reusing the same choices under a new grant starts a separate proposal.

## Try OAuth locally

From `app/`, use the locked Node dependencies and OpenSSL with port 8792 free. Each command starts a fresh HTTPS sandbox with synthetic Home. No running studio, real account, provider key or existing token is needed.

```sh
npm run mcp:oauth
npm run mcp:oauth -- --approve-demo inspect
npm run mcp:oauth -- roundtrip transit
npm run mcp:oauth -- --approve-demo roundtrip transit
```

Without the flag, inspect the proposed fields and snapshot. The client then denies the request and exits without exchanging a code. The flag explicitly approves the same synthetic selection in a new session with new IDs. Read commands include inspect, whoami, projects, design, tools and contract. Only roundtrip requests proposal access. Choose transit (default), river or orchard. Look for `"reopened": true` and inspect the receipt status. No edit is applied. Use the persistent 8791 launcher above for manual file retries across commands.

The fixture acts out the studio browser leg with a signed test identity. It checks the callback Location directly without listening on 8793. Discovery, authorization, exchange and SDK calls use HTTPS with the temporary certificate. The client never asks for offline access. On failure, release any competing local test on 8792 and start a fresh session. No connection or proposal survives shutdown. This is a local protocol exercise. Hosted sign-in, external client compatibility and the studio inbox need separate verification.

Run `npm run test:mcp-oauth` followed by `npm run test:mcp-oauth-client` for the Worker and command checks.

For the full creator journey, run `npm run test:mcp-studio` from `app/`. It verifies browser consent, connection management, and received-proposal adoption in a separate disposable sandbox. See the [studio walkthrough](MCP-LOCAL.md#studio-walkthrough-mcp-05).
