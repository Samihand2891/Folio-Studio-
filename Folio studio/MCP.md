# Folio Studio · MCP service and agent connector

**Local implementation and proposed hosted service · 31 December 2026.** This document proposes Folio's MCP service under the owner's finalized direction D20–D22 in the [decision register](spec/14-decisions.md) and the [post-W02 review](MCP-review.md). The [local MCP-01 client and Worker](app/MCP-LOCAL.md) and [W03 studio comparison](app/WEBSITE-API.md) were implemented on 30 December. The [MCP-02C CLI](app/MCP-CLIENT.md) exercises MCP-02 on synthetic fixtures. The [MCP-03C OAuth demo](app/MCP-CLIENT.md#try-oauth-locally) uses the MCP-03 HTTPS Workers with signed synthetic identities and fixed public clients. The hosted consent flow and studio receipt inbox remain proposals. Existing [specifications](spec/00-overview.md), [decisions](spec/14-decisions.md) and [agent instructions](AGENTS.md) govern. Read [state.md](state.md) first.

Nothing here authorizes a Cloudflare deployment, a paid provider call, a top-up, use of a real user's data, or collection of a Codex/Claude/ChatGPT/Claude.ai consumer-plan credential. Hosting remains paused until the owner finishes development and evaluation and explicitly signals `go` with two Access test emails. D20–D22 confirm the shared two-front-door pipeline and boundaries below; only synthetic loopback grants exist, and open decisions in §10 remain open.

## 1. What to build and what not to build

Folio has two front doors into one shared pipeline: sketch/canvas plus feature brief → constrained proposal → Folio validation and deterministic composition → private preview → creator Discard/feedback or checkpointed Apply → edit the real website → Review → ZIP. The canvas is a simplified arrangement and feature-intent sketch, not the hosted website. Folio's deterministic website builder executes validation and composition; "an internal agent finishes execution" is not the current design.

```text
External MCP client (creator's own Claude Code, Codex, OpenCode, etc.)
  reasons with the creator's own provider plan; Folio never receives provider tokens
        │ Streamable HTTP + Folio OAuth (MCP-03 local proof)
        ▼
Proposed Folio MCP host — read-only consent-filtered projection + constrained proposal submission
        │ validated private expiring proposal handoff (MCP-02)
        ▼
Studio comparison → creator Discard or checkpointed Apply (W03 first for W02)
        │
        ▼
Edit real website → Review → ZIP (M1) / Folio hosting (M2) / optional creator-owned adapters (post-M2)

In-web path — W02 deterministic local builder (no AI or provider key)
  sketch + private brief → constrained proposal → same studio validation/approval pipeline

Optional later generation — owner-funded capped trial or BYOK only after separate funding decisions
  server-side model behind the same proposal/validation/approval gate; never replaces Folio composition
```

Both front doors end at the same reviewed, validated website-builder contract in [chapter 15](spec/15-website-builder.md) and the same editor/review/ZIP pipeline. W02 generates internally and stores no candidates or receipts; its endpoint is not an external-agent write API. An external agent never edits Folio storage directly, never applies, publishes, marks checks or exports, and Folio never uses an agent-plan credential to run inference. The deterministic in-web builder works without AI; optional paid generation is a separate later path.

| Path | Who performs reasoning | Who pays for inference | Direction |
| --- | --- | --- | --- |
| **In-web deterministic builder** (W02 now; W03 studio comparison/Apply) | Local SQL-free English rules; no model | None | Working path now; no provider or key required. |
| **Connect your own agent** (Claude Code, Codex, OpenCode, etc. via external MCP client) | Creator's existing MCP client and agent plan | Creator's provider under its own plan | Recommended first external path. The creator's own plan is used outside Folio through the client; no consumer-plan login or token forwarding inside Folio. |
| **Included DeepSeek trial** (optional later only if funded) | Folio's server-side builder using `deepseek-flash` | Folio owner, from prepaid DeepSeek credit, capped per workspace and globally | Build only behind an explicit owner funding decision and hard cap (MCP-D1). Call it an included trial, never free or unlimited. |
| **Creator's own DeepSeek API key** (BYOK, optional later) | Folio's server-side builder | Creator, directly to DeepSeek | Optional later slice only after separate approval. Encrypt at rest; never return or log the key. |
| **Consumer-plan login inside Folio** ("Sign in with Claude/ChatGPT to build") | Folio would use the consumer credential | Consumer plan provider | **Do not build.** See §2 and D21. |

### Plain answer on "free DeepSeek"

The DeepSeek API is **paid/prepaid**, not free. On 29 December 2026, official pricing lists `deepseek-flash` at $0.15 per 1M cache-miss input tokens and $0.60 per 1M output tokens off-peak, and $0.30/$1.20 at peak; off-peak is half the listed peak rate. Prices and peak hours can change. Folio's free OpenCode-style promotion is not an embeddable Folio credential.

Therefore "DeepSeek is the default free path" can only mean one of these:

1. **Included trial funded by the owner** — no charge to the creator, but real cost to the owner, bounded by an owner-approved budget and caps. This is an optional later path, not a promise. It is not literally free.
2. **Creator-supplied key** — no owner inference cost, but the creator must pay DeepSeek or another provider.
3. **Creator's own agent plan through MCP** — no Folio inference cost; the creator uses their existing agent subscription/allowance.

If the owner will accept **zero inference spend**, the default cannot be a Folio-funded DeepSeek API call. The default must then be the external-agent path, BYOK or the local deterministic W02 builder. This is an unresolved owner decision recorded in §10 (`MCP-D1`); implementation must not silently pick "free" funding or describe DeepSeek as free.

## 2. Why Codex/Claude plans are connected through MCP, not through Folio login

**Supported approach — "Connect your own agent".** The creator adds Folio's remote MCP endpoint to their own MCP-capable client, signs in to **Folio** through Folio OAuth, and lets that client's existing plan/account do the reasoning. Folio receives bounded tool calls and returns validated results. Folio never receives, stores, proxies or refreshes OpenAI, Anthropic or other provider account tokens.

Current client documentation checked on 29 December 2026 shows both major clients support remote MCP over Streamable HTTP with OAuth:

- [OpenAI Codex MCP](https://developers.openai.com/codex/mcp) supports Streamable HTTP servers and OAuth login. Its `chatgpt` auth option is for trusted first-party ChatGPT origins; use ordinary OAuth for Folio, never plan-token forwarding.
- [Claude Code MCP](https://code.claude.com/docs/en/mcp) supports remote HTTP servers and OAuth. Hosted Claude custom connectors have their own availability and callback requirements; verify the current client and plan requirements during implementation.

**Rejected approach — consumer-plan login or token forwarding inside Folio.** [Anthropic's legal and compliance guidance](https://code.claude.com/docs/en/legal-and-compliance) says third-party developers may not offer Claude.ai login in their own applications, route requests through Free/Pro/Max plan credentials on behalf of users, or collect/store/intermediate Claude.ai credentials or session tokens. OpenAI's consumer-plan and MCP authentication rules likewise do not make a general third-party inference API. A partner agreement or provider-supported billing flow would be a separate owner/legal/security decision. Do not implement "Sign in with Claude", "Sign in with ChatGPT", scraped cookies, token-paste fields, browser automation, or shared consumer-plan credentials.

**Product wording —** use **"Connect your agent"** or **"Use your own Claude Code, Codex or other MCP client"**, not "Connect your Claude/ChatGPT account". Say that the creator's provider charges or plan limits apply. Folio cannot verify another provider's plan eligibility and should not imply partnership.

## 3. Actors, origins and trust boundaries

| Actor | Allowed | Must fail |
| --- | --- | --- |
| Invited creator | Use the studio normally; authorize MCP clients for selected content in their own workspace; narrow/revoke grants; review, Discard or apply proposals after a checkpoint; choose an optional funded/BYOK mode only if separately approved | Access another workspace, grant publish/apply rights, bypass consent, accept consumer-plan credential flows |
| External MCP client/agent | Call enabled tools within the grant for one workspace; read the consent-filtered projection; submit constrained structured proposals; request an optional funded build only when granted `folio:build` after separate approval | Read private notes/references, hidden/draft/sample/unshared content, original media, internal labels or storage keys; supply arbitrary HTML/CSS/JS, document patches or storage paths; edit/apply/publish/deploy/roll back, mark review checks passed or export; delete workspace; learn provider keys or consumer-plan tokens; enlarge the grant |
| Folio MCP resource server (`/mcp`) | Authenticate bearer tokens, enforce grant/scope/selection, validate tool inputs, return consent-filtered projections and validate/store constrained proposals | Accept studio Access cookies, query-string tokens, foreign-audience tokens, arbitrary upstream URLs or direct storage/model-provider access |
| Folio OAuth authorization server | Register/authorize MCP clients for one workspace and selected content grant; show consent through verified creator login; issue/rotate/revoke audience-bound Folio tokens | Approve without verified membership/content consent; issue tokens to a different origin/workspace; collect, store or forward consumer-plan provider tokens |
| Studio origin | Existing Access-protected editor/API, consent UI, proposal comparison/Discard/Apply UI, agent settings/revocation and (post-M2 optional) deployment connection controls | Serve MCP protocol on an Access-bypassed path without review; allow an agent to write drafts directly |
| Builder provider (DeepSeek, optional later) | Receive the minimal bounded build request defined by chapter 07/WEB-05 and MCP-D1/MCP-D4 decisions | Receive private notes/references, secrets, other workspaces, whole raw backups or consumer-plan tokens by default |
| Beta operator | Disable MCP/build/deployment features, inspect aggregate usage and opaque request IDs, revoke a compromised client if needed | Read designs, briefs or proposals as routine support; impersonate creators |
| Cloud deployment adapter (post-M2, proposed) | Upload one explicitly confirmed immutable reviewed static artifact to the creator's provider; retain least-privilege encrypted credentials, history and rollback | Deploy drafts, dynamic code or proposals; exist in M1/M2; be callable by an MCP agent/background task; act as a general provider proxy |

Cloud deployment adapters (post-M2, proposed) are separate from MCP. No agent or MCP tool receives deployment tools, credentials or publish rights. See [PUB-07](spec/09-publishing-and-export.md#pub-07--creator-owned-cloud-deployment-post-m2-proposed).

### Origin and route isolation

The studio origin remains protected on every route by Cloudflare Access as required by [ARC-02](spec/10-architecture.md#arc-02--identity-and-route-isolation). MCP clients cannot complete an interactive Access login for every JSON-RPC request, so do not expose `/mcp` by bypassing Access on the studio origin.

Recommended shape:

- A **dedicated MCP hostname** (for example `mcp.<folio-host>`; no real hostname is reserved here) serves only `/mcp`, OAuth authorization-server endpoints and required `/.well-known/*` metadata. It is served by the same Worker or a separate Cloudflare Worker; reuse the existing D1/R2 bindings rather than creating unnecessary new infrastructure.
- The studio host rejects MCP/OAuth token routes; the MCP host rejects `/`, `/local`, `/api/projects`, studio HTML and all other application routes. There is no general storage proxy.
- Interactive sign-in/consent delegates to a verified studio identity (Cloudflare Access on the studio origin, or an equivalently reviewed sign-in on the MCP host). Access cookies are never accepted as MCP authorization. The consent handoff is short-lived, one-time, bound to the requesting client, redirect URI, PKCE challenge, audience, selected content grant and workspace, and must map to the same account/workspace. It shows selected pages/placements/fields leaving Folio, that the agent's provider receives them under its terms, omitted content and scopes.
- Local development/testing uses an explicitly local-only MCP route and synthetic fixture grant/token guard, exactly like existing local identities. It must fail closed in any nonlocal build (`import.meta.env.DEV` plus exact loopback origin). No hosted bypass or synthetic production identity.

Suggested implementation starting point: Cloudflare's [remote MCP server guide](https://developers.cloudflare.com/agents/guides/remote-mcp-server/) and [Workers OAuth Provider](https://github.com/cloudflare/workers-oauth-provider), or the current official MCP SDK with a reviewed OAuth implementation. Verify current package compatibility with the pinned Astro/Cloudflare adapter and Workers runtime before adopting either. Do not hand-roll OAuth cryptography or copy a provider template blindly.

## 4. MCP protocol, OAuth and scopes

### Protocol and transport

**Local compatibility boundary.** Pin client and server SDK 2.6.0 to revision 2026-07-28. Follow [versioning](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning), [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) and [tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools). The CLI discovers the server and lists tools before calling them. Each request is a JSON-RPC POST with protocol version, client identity and capabilities in request metadata. Mirror version and method in headers and the name on tool calls. Accept JSON or event streams. The simulator answers in JSON. No legacy session negotiation, redirect, browser cookies or automatic fallback to a different revision. Preserve request IDs, completion type and server metadata on sanitized tool errors. Reject method, version or name disagreements with -32020. Return supported revisions with -32022. An unknown method yields -32601. A missing advertised tool or malformed structured result fails locally.

**Hosted design requirements**

- Endpoint: **Streamable HTTP** at `/mcp` on the MCP origin. Use a stateless per-request MCP server factory with a pinned current official MCP SDK/Agents SDK handler if compatible with the Worker runtime. No Durable Object is required for stateless tool calls; add one only if concrete streaming/session needs prove it.
- Pin and record the negotiated MCP protocol revision at implementation time. Re-check the current [MCP specification](https://modelcontextprotocol.io/specification/) and authorization chapter; support per-request version negotiation current clients require, and keep a legacy `initialize` handshake only for revisions that use it. Support discovery metadata, OAuth 2.1 Authorization Code + PKCE (S256), resource indicators, and current client registration rules (Client ID Metadata Documents and/or dynamic registration). Verify actual client flows before claiming compatibility.
- Validate `Origin` where a browser supplies it, require `Content-Type: application/json`, reject oversized request bodies (proposed 128 KiB), reject malformed JSON/unsupported content-type without storage mutation, use cancellation and rate limits, and return `429` with retry guidance. Never put tokens in URLs.
- Unauthenticated requests return `401` with `WWW-Authenticate` pointing to RFC 9728 protected-resource metadata. Invalid/expired/foreign-audience tokens return `401`; valid token lacking a scope returns `403`. Never forward or accept another service's token.

### OAuth resource and authorization server

Use the current MCP authorization specification, which builds on OAuth 2.1, RFC 8414, RFC 9728, RFC 8707 and PKCE. Minimum invariants:

- **Resource/audience binding.** Tokens are issued for the canonical MCP resource URI and validated on every `/mcp` request. Reject tokens for the studio origin or another environment.
- **One workspace and one content grant.** Consent names the account, workspace, client display name, selected design/pages/placements/fields, mandatory protections and scopes. The token resolves identity/workspace/grant server-side, never from tool arguments. A token for A cannot touch B or enlarge its selected content; the agent may add protections only.
- **One-time short-lived codes.** Authorization codes expire quickly (for example 10 minutes), are stored hashed, are single-use and are bound to client, exact registered redirect URI, PKCE challenge, resource, workspace and content grant. Redirect URIs must be registered; allow HTTPS and loopback HTTP redirects only, with no wildcards. Follow current client callback rules (Claude Code uses loopback ports; verify exact current callback/registration requirements).
- **Token handling.** Prefer opaque random access tokens stored only as hashes, or short-lived signed access tokens with revocation checks. Proposed access-token lifetime 15 minutes; rotating refresh tokens with reuse detection for up to 30 days. Store refresh tokens hashed/encrypted as required, never in browser bundles or logs. Never store or proxy another provider's plan tokens.
- **Revocation and lifecycle.** Show connected clients, selected content grant, scopes, last-used time and a Revoke action in Folio settings. Revoke immediately on suspension, workspace closure (T30 path), client revocation or grant change; token exchange checks current membership. Rotate on refresh and invalidate the prior refresh token. No offline access unless the client requests it and consent displays it.
- **Consent page.** Display Folio client/agent name, target workspace, selected design/pages/placements/fields that will leave Folio, omitted content, requested scopes, which tools can read the consent-filtered projection, which can submit/stage a private proposal, and which can spend an optional funded trial budget. Explain that the agent's provider receives the shared content under its own terms. Require explicit Approve/Deny. Denying returns an OAuth error without creating a grant. Do not hide `folio:build` inside a read consent. Never ask for or accept Claude/ChatGPT consumer-plan login, token-paste or cookies.
- **Local fixtures.** A local-only fixture token/grant helper may exist for automated MCP tests behind the local guard. It must never be accepted on staging/production or from a non-loopback host.

### Scopes

Scopes are always bounded by the grant's selected workspace, design content, pages, placements and fields. Even `folio:read` returns only the consent-filtered projection for that selection.

| Scope | Allows | Notes |
| --- | --- | --- |
| `folio:read` | `folio_whoami`, `folio_list_projects` (only shared designs), `folio_get_design` (consent-filtered projection), `folio_get_builder_contract`, `folio_get_proposal` status/receipt metadata | Default read consent. Excludes private notes/references, hidden/draft/sample copy, internal labels, original media, storage keys, unshared destinations and secrets. |
| `folio:write` | `folio_submit_proposal` (external agent's constrained structured proposal) and reading its own receipt within the same grant | Validates and stores only a private expiring proposal; never edits the saved draft, applies it or publishes. Normally granted with `folio:read`. |
| `folio:build` | Optional later `folio_build_proposal` and `folio_get_build` using an approved funding source | Paid/server-funded inference only after MCP-D1/MCP-D4 approval. Requires separate explicit consent and consumes workspace/global budget. Not part of the deterministic W02 path or first external proposal slice. |
| `folio:export` | Optional later `folio_prepare_website_zip`, `folio_get_export` | Later slice only; requires an already frozen review whose two device checks were completed in the studio UI. Never grants apply, publish or deploy. |

No `apply`, `publish`, `deploy`, `rollback`, `admin`, `keys`, `checks` or arbitrary-storage scope exists. Provider API keys and optional deployment credentials stay in the studio UI and are never exposed as MCP tools. Consumer-plan credentials or tokens are never accepted or stored.

## 5. MCP tool contract

The table describes the hosted target. Locally, identity contains an alias, permissions, expiry and sharing summary only. Four tools are available by default. The explicit proposal switch adds both proposal tools to synthetic A only. The receipt is readable only in the same proposal grant. There is no external receipt adoption UI. The Worker returns structured tool errors for rejected choices and replay conflicts. Invalid credentials, changed heads invalidating a grant and transport errors can end a call before tool dispatch.

All tools are grant-scoped and bounded by the selected content grant. Tools return machine-readable `structuredContent` plus a short text fallback for clients that only render text. Keep schemas explicit, versioned and bounded. Use stable error codes; paginate or return scoped guidance rather than silently returning cut JSON. Response cap proposed at 64 KiB of text/structured data per call; designs/selections above that return a `too_large` result naming the page or narrower selection to request. Do not return image bytes/base64, raw private backups, private notes/references, internal labels, storage keys, provider credentials or consumer-plan tokens.

| Tool | Scope | Writes? | Purpose |
| --- | --- | --- | --- |
| `folio_whoami` | `folio:read` | No | Confirm connection; return connection identity alias, workspace ID/title, effective content-grant summary (shared designs/pages/placements/fields and omitted counts), granted scopes, feature flags and optional trial availability (no secrets or consumer-plan tokens). |
| `folio_list_projects` | `folio:read` | No | List only designs explicitly shared with this grant: project IDs, titles, saved head revision IDs, page counts and updated times. Never includes another workspace or unshared design. |
| `folio_get_design` | `folio:read` | No | Return a bounded consent-filtered projection of a saved revision for the selected content. Optional `pageId` narrows within the grant; it can never enlarge the selection. |
| `folio_get_builder_contract` | `folio:read` | No | Return the versioned website-builder contract: allowed constrained choices, supported layouts, destination rules, feature-outcome vocabulary, limits and current capabilities. Describe only actions the client can actually take. |
| `folio_submit_proposal` | `folio:write` | Private proposal only | Accept an external agent's constrained structured proposal (layout choice, selected IDs/aliases, requested detail routes/outcomes) against one exact saved revision. Folio resolves aliases through shared composition functions, validates and stores a private expiring proposal. No Folio model call; no direct draft edit/apply. |
| `folio_get_proposal` | `folio:read` | No | Read status/receipt, affected page/node IDs, server-derived outcomes and findings for a proposal in the same grant/workspace. Never returns another workspace's proposal, raw conversation or unscoped brief. |
| Optional later `folio_build_proposal` / `folio_get_build` | `folio:build` | Optional proposal + budget reservation | Only after MCP-D1/MCP-D4 decisions and separate approval: ask an approved server-side builder to generate a proposal against one exact saved revision with server-chosen provider/model and bounded request. Never accepts provider URL/model/key, raw document or budget override from the caller. Not part of the local W02 path or first external-agent slice. |
| Optional later `folio_prepare_website_zip` / `folio_get_export` | `folio:export` | Export job only | Later slice only: start/read an export for an already-passed review using the normal T13 contract and idempotency. Cannot set checks, mark them passed, apply, publish, deploy or create a handle. Ready result returns an authenticated resource link/instructions, not base64 bytes. |

Not exposed in this service: edit/save/apply proposal, raw document PUT, publish, deploy, rollback, unpublish, delete project/workspace, membership/auth changes, provider/deployment keys, arbitrary SQL/HTTP/shell, asset uploads or URL fetching, private notes/references, hidden/draft/sample/unshared content, marking review checks passed, consumer-plan login/token exchange or credential forwarding. Adding any later requires a separate approved specification; do not stub them as "coming soon" tools.

### `folio_get_design` privacy and shape

Begin with the explicitly granted pages and placements, traverse only allowed placements, and derive record fields per placement before combining record values. A linked record may be hidden on one page and visible on another; the shared page must not leak the hidden body. Return only what an agent needs to build: saved revision ID, allowed site/page/navigation/theme outline, included/draft state, allowed section/node hierarchy with IDs and layout/content fields, fields needed for public content, effective interaction/lock/protected flags, image dimensions and alias (not bytes or storage keys), and whether a link is a mail/contact kind unless its destination itself is shared. Exclude document `private` (notes, private references, instructions), draft/unadopted sample content, hidden or unshared fields, internal layer labels, original media, object/storage keys, ownership/auth fields, other workspaces and raw backup data. Label included/excluded/sample state accurately; never treat samples as approved public content. Report omitted content counts when useful. If a design/selection is too large, return a summary plus narrower selection guidance; never silently drop nodes while claiming completeness. A client request cannot enlarge the creator's grant.

External agent providers will receive whatever this tool returns. The consent/setup UI and tool description must state that connecting an agent sends selected Folio design content to that agent's provider under that provider's terms. Keep redaction server-side; do not rely on client prompts. Bind W01 open-editor protections to the sharing handoff and recheck them against current editor state before Apply; they cannot be recovered from a saved revision alone.

### `folio_submit_proposal` (external agent builder path)

This is the key zero-Folio-inference proposal path. W02 generates internally and stores no candidates or receipts; its replay helper lacks grant/scope authority. Do not fork W02 validation or treat its route as this write API. For the first external submission, accept a small constrained structured request rather than general document patches. Resolve aliases/IDs inside Folio and translate choices into the same internal composition functions used by W02. Do not concatenate the choices into a second English prompt or trust agent assertions of outcomes.

Version 1 uses the [strict submission schema](app/src/document/mcpProposal.ts). This example illustrates the schema. Generate current IDs with `prepare` in the [client guide](app/MCP-CLIENT.md). Choose editorial or compact on one fully shared project list, optionally naming a lead and extra protections. Choose none or linked-pages for details. Optional `services` can request booking, messaging, payments or live-data, all reported unavailable. A linked detail without usable content stays unresolved.

```json
{
  "contractVersion": 1,
  "projectId": "1940ea2e-e81f-4ebd-98e5-e18e4b76ece4",
  "baseRevisionId": "788c8861-7882-4379-80e3-63ad30211d02",
  "mutationId": "2b045e34-96f0-4e79-beb6-14ef8bad4d79",
  "selection": "home",
  "layout": "editorial",
  "lead": "transit",
  "details": "linked-pages",
  "preserve": ["intro"]
}
```

Server obligations for hosted integration follow. HTTP-style conflict labels below describe application semantics. In the local implementation, a conflicting mutation ID returns a completed tool error with code `replay` and a safe field path.

1. Authenticate the token, require `folio:write`, resolve workspace and content grant from server state, verify current membership, grant selection/expiry/revocation and project ownership. Foreign projects, revoked/expired grants and out-of-grant selections return `404`/`403` without mutation.
2. Verify `baseRevisionId` is the exact saved source contract requires; if the head moved, return `stale_revision` with the current head ID and preserve the source. Never target a newer head automatically.
3. Validate `mutationId` idempotency scoped to actor/operation/target/request/grant/contract: an identical retry returns the original proposal receipt; an altered replay returns `409 replay`.
4. Validate only the allowlisted constrained choices for the declared contract version against the grant maximum, mandatory protections, agent-added protections/locks, scope, node/page/route/size limits, no raw HTML/CSS/JS, no arbitrary document patches, no unknown fields/kinds, no new asset IDs/URLs/facts/testimonials/metrics unless the contract explicitly permits. Reject the whole batch on any invalid field (`422`/tool error with field paths); store nothing.
5. Resolve IDs and apply the valid choices through shared Folio composition/materialization on a copy of the exact private source. Compute `FeatureOutcome` entries server-side using only the shared vocabulary (`layout`, `lead`, `detail`, `return`, `contact`, `service`, `destination`, `request`; `ready`, `needs-input`, `unavailable`). Required unresolved features remain visibly unresolved; an agent cannot claim success for an unavailable form/database/payment/booking/live service or invent facts/links/metrics. W02/shared validation remains authoritative.
6. Store a private proposal bound to owner, workspace, grant, project, exact source revision and digest, brief/request scope, contract version, generation method, affected page/node IDs, server-derived outcomes, findings, expiry (proposed 24 hours), status and retry receipt. Never store a raw conversation, provider response body or unscoped prompt. Count retained proposal bodies/receipts toward workspace quota and make cleanup retryable on discard/expiry/revocation/closure.
7. Return a short receipt, proposal ID, status, affected pages, outcomes and findings. Never advance the draft head, create a review or checkpoint, mark device checks, trigger export/deploy or expose private content. Keep request/brief private like W02's candidate brief: exclude from logs, public output, ordinary diagnostics and default backups. Do not leak it in errors to other actors.

Creators review proposals in the studio, where W03 (first for existing W02 output, and later a separate frontend ticket for external proposals) compares the proposal with the outline/current draft, offers Discard or feedback, and requires a checkpoint before one undoable Apply. Agents have no apply/edit tool. If later designs require general patches, validate both each operation and the complete before/after result against scope, ancestor locks, shared records, global theme, visibility, destinations, limits and disclosure limits; a well-formed v2 document alone cannot establish those permissions.

`folio_build_proposal` (optional later) would pass the same bounded request to an approved server-side builder with server-side funding selection. It may not accept provider URL, model, API key, raw document or budget override from the agent; provider selection and budget follow §6. The deterministic W02 path and external-agent proposal path make no model calls.

### Errors

Use structured MCP tool errors with short safe messages and stable codes, for example: `unauthenticated`, `forbidden_scope`, `not_found`, `feature_disabled`, `stale_revision`, `invalid_proposal`, `protected_target`, `limit_exceeded`, `replay`, `proposal_expired`, `grant_revoked`, `rate_limited`, `budget_exhausted`, `provider_unavailable`, `too_large`. Include actionable fields where safe (field path, current revision ID, remaining allowance, retry-after seconds). Never include tokens, keys, private note text, hidden body text, raw provider bodies or another workspace's identifiers. A failed validation, expiry or budget check must leave existing drafts, proposals, reviews or exports unchanged.

## 6. Funding, budgets and provider controls

The deterministic W02 in-web builder and the external-agent proposal path require no Folio-paid model call. Optional paid generation is a separate later path. D21 rejects consumer-plan login and token forwarding inside Folio; DeepSeek is paid/prepaid, never promised free. Any included trial or BYOK feature needs separate owner approval and fails safely if absent.

### DeepSeek included trial (optional later, only if funded)

- Use the existing bounded builder/privacy contract from [chapter 07](spec/07-ai-assistant.md) and WEB-05/WEB-07, not a raw "send the whole document to the model" proxy. Optional model output remains a constrained proposal validated and composed by Folio; it never executes or bypasses creator approval. The local deterministic builder works without AI and remains available if paid features are off.
- Configure `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL` and `DEEPSEEK_API_KEY` server-side as Worker secrets/config. Never expose them to a client, MCP tool result, log or repo. Verify current models, request modes, prices and data terms when enabling; require a server-side dated price table and fail closed if missing/stale rather than hardcoding prices in logic.
- Start with the existing proposed **$2 monthly global allowance** from AI-04 and add an explicit **per-workspace allowance** (proposal: small capped number of included trial builds and/or a per-workspace dollar cap; owner must set the actual value). Reuse the atomic reservation/settlement design: reserve worst-case request cost before dispatch, reconcile provider-reported token usage, keep ambiguous timeouts charged until reconciled, reject if the bound is unknown or exceeds remaining budget, and never auto-retry or auto-switch provider. Use the UTC month of dispatch.
- Bound requests as in AI-04 (proposed 4,096 input including instructions, 1,024 output, one in-flight per creator, request rate limits) or tighter if needed. Use opaque IDs and metered units only in operational records; no prompts, design text, provider responses or keys in logs.
- Feature flags/kill switches: `MCP_ENABLED`, `BUILDER_TRIAL_ENABLED`, separate config for BYOK if later. Disabling builder/provider preserves manual editing, saves, recovery, the local deterministic builder, MCP reads, proposal review/Apply and exports. If the prepaid balance is empty/unknown, fail closed with `budget_exhausted`/`provider_unavailable` and direct the user to their own agent or key. Set owner alerts below the cap and on provider errors; do not enable automatic top-ups.
- Funding decision `MCP-D1` remains open. If the owner requires zero inference spend, no included trial runs and the default is the external-agent path, BYOK or local deterministic builder.

User-facing copy rules:

- Included trial: **"Included trial — no charge to you"** with named provider disclosure, remaining allowance and a link to limits. Never "free unlimited", never "free DeepSeek", and never hide who pays.
- External agent: **"Uses your own agent plan; your provider's limits and charges apply. Folio does not receive your agent credentials."**
- In-web deterministic builder: state that it uses local deterministic rules and needs no provider key or AI allowance.
- BYOK: **"Billed by DeepSeek to your account."** Show key status (never the full key) and a delete/rotate action.

No charging creators through Folio, subscriptions, credits or card collection are part of this design. If the owner wants paid plans later, that is a separate product and billing decision.

### BYOK (optional later slice)

If approved, accept a creator's DeepSeek API key only in the Access-protected studio UI over HTTPS, validate format/minimal live check with clear disclosure, and encrypt at rest using AEAD (for example Web Crypto AES-GCM with a Worker-secret key-encryption key and per-record nonce). Store ciphertext/iv/key version only in D1; never in R2 public paths, browser storage beyond submission, logs, backups or MCP responses. Decrypt only in the Worker immediately before a provider call. Delete/rotate on workspace closure, client revocation or creator request. No provider key management tool is exposed over MCP. Never accept consumer-plan tokens or cookies as BYOK. If this adds too much risk for the first slice, defer it: external-agent MCP already avoids owner inference spend.

### Model call disclosure

Before the first funded build in a workspace/agent session, show what will be sent to DeepSeek (bounded outline, brief/protected choices, relevant theme/layout fields; no private notes/references or unrelated workspaces) and require consent. External MCP clients already disclose selected design content to their provider when they call read tools; the setup screen must explain that clearly. Optional paid generation never runs the deterministic W02 builder route or sends whole backups. For any future creator-owned cloud deployment adapter (post-M2, separate from MCP), provider billing belongs to the creator and requires its own explicit consent as in PUB-07; no agent can publish or deploy.

## 7. Privacy, security and abuse boundaries

- Follow [SEC-01](spec/11-security-and-costs.md#sec-01--who-can-do-what) through SEC-05 and [AI-02](spec/07-ai-assistant.md#ai-02--bound-the-request). Server-side authorization is derived from the validated OAuth token and content grant; client-supplied account/workspace/owner fields are ignored or rejected. No agent grant or token can be used by another workspace.
- Use the dedicated consent-filtered per-placement projection in §5, not the visitor projection, plan map or full document. Traverse only granted pages/placements and derive fields per placement so a linked hidden body cannot leak through another page. Show the creator what leaves Folio, omit private/draft/sample/internal/unshared/original content and keep redaction server-side. The agent may add protections, never enlarge the grant.
- Treat all document text, template copy, briefs, tool results and external agent inputs as untrusted data. Prompt injection inside a design cannot grant scopes, bypass validation, trigger network fetches, expose another workspace or cause writes outside the declared tool. Tools enforce policy; model instructions are not a security boundary. Agents never edit, apply, publish, check, export or set credentials; constrained proposal validation runs in Folio.
- W01 protections live in the open editor. Bind them to the sharing handoff and recheck against current editor state before Apply; current head and local draft must match the proposal source. Apply requires a checkpoint and stays one undoable edit. Discard leaves the source untouched; stale/revoked/expired/foreign opens fail and preserve work.
- Proposal handoff storage is private, bounded and expiring (proposed 24 hours), with idempotent receipts, quota accounting and retryable cleanup on discard/expiry/revocation/closure. Store no raw conversation or provider response body; keep brief/proposal request fields out of logs, diagnostics and default backups. No candidate inbox is added to W02.
- No cross-origin wildcard CORS. MCP is an HTTP API, not a browser-session API: reject studio cookies/CSRF as MCP auth, and never put Access JWTs or tokens into tool output. Enforce exact host allowlists and reject unapproved `Host`/`Origin`.
- Rate-limit per token/grant and workspace (proposed: read/query 60/min, proposal writes 6/min, one funded build in flight when later enabled, bounded tool size per SEC-03), plus global circuit breaker. Return retry guidance without discarding work. Use D1-backed counters or an existing proven mechanism; add KV/Queues/Durable Objects only if measurements require it (see ARC-01).
- Operational logs: opaque request ID, token/client ID (not token secret), tool name, status, latency, byte counts and billed units. Never log request bodies, design text, briefs, provider keys, Authorization headers, OAuth codes/tokens, proposal contents, consumer-plan tokens or private notes. Retain for the existing proposed 14 days. Reuse SEC-04 incident response: disable MCP/builder or revoke tokens first; never drop pending edits.
- No consumer-plan login, token-paste, cookie scraping or provider token forwarding. Only Folio OAuth tokens are accepted by `/mcp`; no provider credential is accepted, stored, proxied or logged. DeepSeek/API keys remain studio secrets if a funded/BYOK path is later approved.
- No media uploads or remote URL fetches in MCP v1/first slice. A request needing new media, a form/database, payments, auth, booking or live data remains `needs-input`/`unavailable`; do not invent capabilities or silently substitute links.
- Apply workspace closure (T30) to revoke MCP tokens/grants, clear pending proposals, delete optional BYOK material/deployment credentials and retain only opaque audit metadata. Foreign workspace/proposal IDs return 404, not an existence oracle. Creator-owned cloud deployment (post-M2, proposed) is separate from MCP: agents have no deploy/publish tool or credential access.

## 8. Proposed module, data and route layout

Adapt names to the actual W02 implementation and pinned Astro adapter; preserve the handler → service → scoped storage boundary from [ARC-05](spec/10-architecture.md#arc-05--api-contract). Keep MCP protocol formatting separate from storage and builder logic. A thin adapter under `app/src/server/` fits the existing import-boundary contract; a top-level `app/src/mcp/` module would need an explicit import-boundary decision first.

| Area | Suggested location | Responsibility |
| --- | --- | --- |
| MCP protocol adapter | `app/src/server/mcp/` (new; boundary-reviewed) | Streamable HTTP handling, tool schemas, argument parsing, structured result formatting, protocol revision negotiation. No direct D1/R2/builder-provider imports. |
| MCP services | `app/src/server/services/mcp/` | Auth/grant context, scope and content-selection enforcement, consent-filtered per-placement projection, constrained proposal handoff, proposal receipts, budget dispatch only for optional later path. |
| MCP storage | `app/src/server/storage/mcp.ts` plus OAuth/grant/proposal tables | Workspace-scoped grants and expiring proposals/receipts, token usage/limits, optional encrypted BYOK record only if later approved. W02's route stores no candidate inbox; do not add one. |
| Routes | `/mcp` on MCP host; OAuth endpoints / `/.well-known/*`; studio consent/settings/proposal routes | `app/src/pages` or Worker entry per adapter. Keep studio host and MCP host paths disjoint. |
| Migration | next unused number after checking current migrations | Do not assume a specific number; W02 or concurrent work may have claimed it. Add only new tables/indexes/triggers needed for grants/proposals/OAuth later. |
| Studio UI (later ticket) | new settings/connection/proposal component + tests | Connected clients/selected content/revoke, MCP setup snippets (verify current client syntax), proposal review/Discard/Apply reuse of W03 patterns, optional trial/BYOK consent. No consumer-plan login UI. |

Builder integration must call the W02/shared document validation and composition functions rather than importing model SDKs into tool handlers. W02 is Done locally and generates internally without storing candidates or receipts; confirm its exact interfaces before MCP-02 and never fork its validation. Tests use synthetic revisions and a deterministic fake provider/builder for optional paid-path checks; a real DeepSeek call is a separate, explicitly authorized smoke test, never part of default runs. If a required W02 or W03 interface is missing or claimed, stop and report rather than guessing or borrowing it.

Reuse existing wrangler bindings (`DB`, `BUCKET`) and add only server-side config/secrets as needed in the actual (non-committed) environment files. No production values, account IDs, API keys, OAuth secrets, deployment credentials or `.dev.vars` belong in this repository or MCP.md. Do not deploy or create remote resources as part of a coding ticket.

## 9. Delivery slices and future proposals

MCP-01, W03 and the MCP-02/02C simulator run locally. Remaining tickets are proposed for the [B15/website-builder track](spec/15-website-builder.md), after the manual M1 gates that already exist. They do not change M1/M2 scope, the W02 result, W03/W04 readiness or staging gates. Add them to [implementation-plan.md](implementation-plan.md) and [state.md](state.md) only when an owner/coordinator schedules them; keep backend and frontend work in separate tickets.

| Proposed ID | Lane | Needs | Deliverable / exit condition |
| --- | --- | --- | --- |
| **MCP-01** | Backend | T02, T03 (may proceed alongside W03) | Local-only Streamable HTTP MCP endpoint with read tools `folio_whoami`, `folio_list_projects`, `folio_get_design`, `folio_get_builder_contract`; loopback-only fixture identity/grant; consent-filtered per-placement projection including linked hidden-body leak test; strict redaction, schemas, limits and protocol tests. No OAuth, proposal writes, paid provider or deploy. |
| **W03** (existing frontend; not an MCP ticket) | Frontend | W02, T24, T27 | Studio comparison, Discard, explicit checkpointed Apply, Undo and reopening for existing local W02 proposals; W01 protection recheck before Apply; no pre-Apply preview editing. |
| **MCP-02** | Backend | MCP-01, W02, W03, T12, T25/T28 as relevant | Private structured proposal handoff: `folio_submit_proposal`, `folio_get_proposal` with constrained structured choices resolved through the shared composition functions; owner/workspace/grant/project/exact-head/contract binding, idempotency, private expiry/cleanup/quota, server-derived outcomes, zero Folio model calls; tests with synthetic revisions. Apply/Discard remain studio actions. |
| **MCP-02C** | Protocol client | MCP-01, MCP-02 for acceptance | Discover schemas and prepare, submit, retry and reopen a scoped private receipt. Verify wire behavior and CLI against the Worker. |
| **MCP-03** | Backend/Ops | MCP-01, MCP-02, T35, T37 | Dedicated MCP host/origin isolation; Folio OAuth resource+authorization server flow with verified studio identity consent handoff, selected-content grant, PKCE/audience/rotation/revocation, connected-client list/revoke service; client compatibility verified separately. Local/loopback tests only; no deployment without owner `go`. |
| **MCP-04** | Backend | MCP-02, MCP-03, owner funding decision MCP-D1/MCP-D4, chapter 07/11/14 updates | Optional later: approved server-side builder path with deterministic fake provider first; included-trial atomic budget/caps, fail-closed price config, kill switches, usage records; optional encrypted BYOK only if separately approved. No live paid call in default tests or consumer-plan credential flow. Not part of the core MCP-01–03 path. |
| **MCP-05** | Frontend | MCP-02, MCP-03, W03 | Access-protected agent connection/setup/consent/revoke UI plus studio review/Discard/Apply entry for received external proposals (reusing W03 comparison/checkpoint patterns, W01 recheck); show selected content leaving Folio and scope limiting; no consumer-plan login UI. May split into connection UI and received-proposal UI when scheduled. UI references [UI-06](spec/06-ui-design.md#ui-06--visual-and-accessibility-checks), [UI-10](spec/06-ui-design.md#ui-10--agent-proposals-and-connection-controls-proposed-not-m1), Editor.png, PPT.png and Work.png where relevant. |
| **MCP-06** | Backend | MCP-02, MCP-03, T13/T14 | Optional later export tools bound to a stored passed review and T13 export job; never set review checks, apply, publish, deploy or create a public handle. |

Order: **MCP-01 alongside W03 → W03 comparison/Apply in studio → MCP-02 → MCP-03 → MCP-05 → optional MCP-04 and MCP-06 later only after separate decisions.** This is a proposal, not a commitment to any date. No part of MCP blocks manual M1 evaluation or authorizes M2 hosting. Post-M2 creator-owned cloud deployment adapters are separate, optional and unscheduled; no MCP tool or agent can publish or deploy.

## 10. Open owner decisions and gates

Do not treat these as approved. D20–D22 confirm the shared pipeline, rejection of consumer-plan login/token forwarding, paid DeepSeek not being free, and the M1 ZIP → M2 Folio hosting → optional post-M2 creator-owned deployment order. Continue unaffected design/build slices; stop at any decision the ticket actually requires.

| ID | Question / tradeoff | Recommendation | Status |
| --- | --- | --- | --- |
| MCP-D1 | What funds the optional included DeepSeek trial? Included trial costs the owner real money; zero-spend means zero funded trial (external agent, BYOK or local deterministic W02 only). | If owner accepts a small capped cost, fund a visible included trial from prepaid credit with the existing $2/month global cap plus a per-workspace allowance and hard kill switch. If owner requires zero spend, make "Connect your agent"/BYOK/local deterministic builder the default and do not promise funded DeepSeek. | **Open.** Owner must approve budget, cap, prepaid source and wording; no top-up authorized; DeepSeek is never called free by Folio. |
| MCP-D2 | Should Folio support using an existing Codex/Claude plan? | Yes, only as "Connect your own agent" through standard external MCP/OAuth, with inference on the user's own client/provider plan. No consumer-plan login, token collection, cookie scraping or credential forwarding inside Folio. | **Direction confirmed by D21.** Exact client UI copy and supported client list still require verification. |
| MCP-D3 | Which client(s) and OAuth registration method to verify first? | Verify standard remote Streamable HTTP + OAuth using an MCP test client and actual current Codex/Claude Code docs; support current client registration rules (CIMD and compatibility registration). Hosted claude.ai custom connector availability is a separate provider/plan check. | **Open verification.** Do not claim compatibility until tested. |
| MCP-D4 | When, if ever, to store creator DeepSeek keys (BYOK) or run an owner-funded trial? | Defer both; the deterministic W02 builder and external-agent path need no provider credential. If later approved, use envelope encryption, UI-only entry, delete/rotate and closure deletion; external-agent path still stores no provider key. | Proposed deferral; privacy/funding spec update required if approved. |
| MCP-D5 | May an MCP agent edit or apply a proposal to the draft automatically? | No. Constrained proposal submission only; comparison, Discard/feedback, checkpointed Apply, Undo and Review remain creator actions in the studio (W03). Any later apply/edit tool needs a fresh decision, explicit user confirmation and server verification. | **No confirmed by D20.** |
| MCP-D6 | When may MCP host/deploy or any creator-owned cloud deployment adapter ship? | MCP hosting requires owner `go`, two Access test emails, security/OAuth tests and a dedicated staging origin/binding review. Post-M2 cloud deployment is separate optional direction under D22, needs its own approved adapter/spec, provider review and explicit creator consent; no agent may publish/deploy. Code can be built and locally tested before `go`; no hosting or deployment until signaled. | **Blocked by existing hosting pause; deployment adapters unscheduled.** |
| MCP-D7 | Provider terms/privacy review | Re-check Anthropic/OpenAI terms for any user-facing "plan" wording, DeepSeek terms/pricing for optional paid paths and any cloud provider's terms/limits before an approved deployment adapter; no partner relationship implied. | Must be reverified before launch or adapter approval, not a legal opinion here. |

## 11. Acceptance checks

Use synthetic identities A/B, synthetic design content and private markers. Run protocol/service checks in the local Workers runtime and browser/UI checks only when the frontend ticket exists. Record exact commands, environment and artifacts; do not report hosted behavior, client compatibility or real provider generation without evidence.

| ID | Check | Required result |
| --- | --- | --- |
| MCP-A01 | Discover/connect | Unauthenticated `/mcp` returns 401 with resource metadata; a valid local grant uses server/discover on revision 2026-07-28 and lists only enabled tools with schemas; unknown tool/method gives a safe protocol error. |
| MCP-A02 | Origin isolation | Studio host stays Access-protected and rejects MCP routes; MCP host rejects studio pages/API/local routes and accepts only its stated paths; no Access cookie works as bearer auth. |
| MCP-A03 | OAuth security | Wrong PKCE verifier, redirect URI, audience, expired/reused code/token, modified client and missing scope all fail; consent denial creates no token; refresh rotates and reuse revokes; revocation/suspension takes effect immediately. |
| MCP-A04 | Workspace isolation | A's token lists/reads only A's granted content; B's project/revision/grant/proposal/export IDs return 404; A's private unique markers never appear in any tool result, error or log. |
| MCP-A05 | Read privacy | Consent-filtered projection omits private notes, references, hidden/draft/sample copy, internal labels, ownership fields, storage keys, backup data, unshared destinations, original media/bytes and other users; oversized selections return narrower-scope guidance, not silent truncation. |
| MCP-A06 | External agent proposal | `folio_submit_proposal` validates constrained structured choices against the exact base, grant and contract, computes outcomes server-side and stores one private proposal without changing head/review/live state; arbitrary patches, unknown fields, raw HTML/CSS/JS, locked/protected targets, scope enlargement and feature-service fakes are rejected atomically with field paths. |
| MCP-A07 | Replay/race | Identical retry returns the same proposal receipt; altered replay, stale base, foreign/revoked/expired proposal and concurrent conflicting submits fail cleanly without corrupting work or creating duplicate live changes. |
| MCP-A08 | No hidden inference or credential forwarding | A full read + submit-proposal test with fake/forbidden provider fails if any provider call is attempted; no OpenAI/Anthropic/DeepSeek consumer-plan token or credential is required, accepted, stored, proxied or logged. No consumer-plan login/token-paste/cookie flow exists. |
| MCP-A09 | Optional funded trial caps | When a funded path is separately approved: with fake provider, concurrent builds reserve atomically and never exceed per-workspace or global cap; exhausted/disabled/stale-price/unknown-balance fails closed; timeout stays reserved until reconciled; no silent provider/key switch; zero dispatch when disabled. Until then, no trial path or "free DeepSeek" claim exists. |
| MCP-A10 | Outcome honesty and no direct actions | Proposal outcomes preserve `needs-input`/`unavailable` for missing content, forms/payments/booking/live services; agents cannot edit, apply, publish, deploy, roll back, mark review checks passed or export an unpassed/stale review. |
| MCP-A11 | Key handling (if BYOK approved) | Key is never returned by API/MCP/error/log, stored only encrypted, absent from ordinary backups/exports; delete and workspace closure remove it and revoke tokens. Consumer-plan credentials are never accepted as keys. |
| MCP-A12 | Limits/abuse | Payload/tool/output caps, rate limits, `too_large`, `rate_limited`, `proposal_expired`, cancellation and retry behavior work; no cross-origin wildcard; malformed JSON or unsupported content does not touch storage. |
| MCP-A13 | Legacy boundaries | Manual editing, saves, backup, review and ZIP still work with MCP/builder/proposal handoff disabled or provider unavailable; no public/shareable state or deployment is created by any MCP tool. |
| MCP-A14 | Real-client evidence (later) | Only after local pass and authorized staging: record actual current Codex/Claude Code (or chosen) MCP client version, auth flow, tool call transcript summary without secrets and exact result. Label untested clients/plans clearly. |
| MCP-A15 | Consent-filtered grant and linked hidden content | Creator selects pages/placements/fields; consent shows what leaves Folio and omitted counts; client cannot enlarge the grant. Sharing Home while a linked record's body is hidden there but visible on Work does not send the hidden body; private notes/draft/sample/internal labels/storage keys/original media/unshared destinations are absent. W01 protections are bound to the sharing handoff. |
| MCP-A16 | Private proposal handoff lifecycle | Valid proposal is bound to owner/workspace/grant/project/exact head/source digest/contract/method, stored privately with expiry (proposed 24h), idempotent receipt and workspace quota; no raw conversation/provider body stored; discard/expiry/revocation/closure/workspace switch make it inaccessible and clean up retryably; no draft/review/live change; zero model calls on the external path. |
| MCP-A17 | Creator approval, recovery and no consumer-plan boundary | Studio shows method/source, affected pages/links, server outcomes, blockers and desktop/phone preview; W03 allows no pre-Apply preview editing. Discard leaves source untouched; Apply rechecks current head/local draft and W01 protections against current editor state, requires a recoverable checkpoint, performs one undoable validated edit preserving omitted private/excluded content, invalidates old review and never changes a live release/deployment; Undo/version history recover; failed checkpoint preserves proposal. Confirm no consumer-plan login/token-paste/cookie collection/forwarding and no "free DeepSeek" claim anywhere in the flow. |

## 12. Copy-paste subagent build brief

Use one ticket per subagent session, following [AGENTS.md](AGENTS.md). Do not ask one subagent to combine server, browser UI, deployment and paid-provider smoke testing. Read [state.md](state.md) immediately before claiming; preserve all concurrent work. W02, W03 and MCP-01 have local evidence. The original MCP-01 brief below is historical. Consult the ledger for MCP-02 and MCP-02C evidence before resuming a later ticket. Replace the ticket line only after its prerequisites in §9 are Done and the coordinator has added/claimed it.

### Orchestrator instructions

1. Read [state.md](state.md), [MCP.md](MCP.md), [AGENTS.md](AGENTS.md), [context.md](context.md), all numbered specs in order, [Decisions.md](Decisions.md), [ChangeLog.md](ChangeLog.md), [Flow.md](Flow.md) and [implementation-plan.md](implementation-plan.md).
2. Confirm no MCP ticket is already Active and check `state.md` for W03, W04 or other overlapping paths. W03 owns studio comparison/Apply; MCP-01 is isolated and read-only.
3. If the owner has approved scheduling, add the single chosen ticket to [implementation-plan.md](implementation-plan.md) and claim it in [state.md](state.md) before editing; otherwise treat it as an explicitly authorized non-ticket planning/prototype task and do not mark Done. Never overwrite concurrent ledger rows.
4. Give the subagent the prompt below with the chosen ticket ID and the exact paths it owns. Require it to append a handoff entry with commands, outcomes and blockers.

### Prompt for the first subagent (MCP-01)

```text
You are implementing Folio Studio ticket MCP-01 from MCP.md in the repository at <absolute repo path>.

First read, in full: AGENTS.md, state.md, MCP.md, context.md, every file under spec/ in numbered order, Decisions.md, ChangeLog.md, Flow.md, and implementation-plan.md. Check state.md immediately before editing and do not touch any concurrent claim (see the current ledger). If MCP-01 is not already claimed by the orchestrator, do not overwrite another claim; report that you need a claim entry first.

Scope: MCP-01 only — local read-only MCP server foundation.
Deliver:
- A stateless Streamable HTTP MCP endpoint for local development using an official/pinned MCP SDK or Agents SDK handler compatible with the Workers runtime (verify current versions; document the chosen protocol revision and package).
- Tools: folio_whoami, folio_list_projects, folio_get_design, folio_get_builder_contract, with explicit input/output schemas, versioned builder-contract content grounded in app/src/document/candidate.ts, app/WEBSITE-API.md and the actual current document schemas, bounded outputs and structured safe errors.
- A loopback-only fixture identity and deny-by-default content grant guard; any local-only fixture helper must fail closed outside import.meta.env.DEV on exact loopback.
- Dedicated consent-filtered per-placement projection: start from granted pages/placements, derive fields per placement before combining records so a linked hidden body cannot leak through another page, exclude private notes/references, draft/sample copy, hidden/unshared content, internal layer labels, ownership/auth fields, storage keys, raw backups, original media/bytes and other workspaces; show omitted counts and require a narrower request above output limits. Bind W01 protections to the sharing handoff where relevant.
- Module layout and tests under app/ appropriate to existing conventions; tests for protocol revision negotiation/tools list, schema rejection, origin/host rejection, consent-filtered redaction including linked hidden body, cross-workspace/unshared denial, oversized output behavior and disabled/unauthenticated paths.
- Focused documentation updates allowed by the orchestrator (app/README or a new focused note if appropriate); do not rewrite shared specs/histories unless explicitly assigned.

Do NOT:
- Deploy, run wrangler deploy, change Cloudflare resources, add paid services, top up credit, add real keys, call live DeepSeek/OpenAI/Anthropic endpoints, or write .dev.vars/production config.
- Implement production OAuth, consumer-plan login/token forwarding, BYOK, budget spending, proposal writes, apply, publish/deploy or MCP-02/03/04/05 features in this ticket.
- Treat W02's internal generator/route as a proposal or candidate write API; if a needed interface is missing, stop and report.
- Create fake "generation" claims or modify index.html or unrelated user changes.

Checks required before handoff:
- app/ npm run typecheck, npm test, npm run build and npm run smoke as applicable on local Node 24/npm per app README.
- Local Worker + MCP test client script proving MCP-A01 partial (init/list per chosen revision), MCP-A04/A05/A15 projection/redaction/workspace checks, invalid tool calls and local guard fail-closed. Use synthetic fixture data only.
- Verify root index.html checksum unchanged and local spec links where you edited docs.

Stop and report instead of guessing if: a product/funding decision is required, a dependency needs network install beyond approved lockfile workflow, a shared ledger/path is claimed, W02/W03 interface is missing, or credentials/deployment would be needed. End with changed files, exact commands/results, blockers, and one concrete next action; append the handoff entry to state.md if authorized to edit the ledger and preserve all other entries.
```

### Follow-up subagent prompts

Use the same reading/guardrail/check format, changing only the ticket scope:

- **MCP-02** — after W02, W03 and MCP-01: add the private structured proposal handoff (`folio_submit_proposal`, `folio_get_proposal`) using constrained choices resolved through shared composition/validation, owner/workspace/grant/project/exact-head/contract binding, idempotency, expiry/cleanup/quota, server-derived outcomes and isolation tests; zero model calls; no raw conversations. Apply/Discard remain W03/studio actions.
- **MCP-03** — after MCP-01, MCP-02, T35 and T37: implement and test the dedicated MCP origin, OAuth 2.1/MCP discovery+PKCE+audience+registration/refresh/revocation flow with server-verified studio identity consent and selected content grant, and connected-client revocation. Keep it local/staging-untested until the hosting gate; no production deploy; no consumer-plan credential collection.
- **MCP-04** — optional later only after owner decides MCP-D1/MCP-D4 and AI-04/spec/11/14 updates are approved: add server builder dispatch with a deterministic fake provider first, atomic budgets/caps/kill switches/usage records; BYOK only if separately approved; never make live paid calls in defaults or describe DeepSeek as free.
- **MCP-05** — frontend ticket after MCP-02/MCP-03 and W03: Access-protected connection/settings/consent UI plus received-proposal comparison/Discard/Apply entry reusing W03 patterns and W01 recheck, client setup snippets verified against current client docs, scope/content/omitted/limit disclosures and revoke controls; inspect Editor.png, PPT.png and Work.png plus UI-06/UI-10 before coding; no consumer-plan login, token-paste, cookie collection or provider token forwarding fields.
- **MCP-06** — optional later after separate approval: export tools bound to a stored passed review and T13/T14 job; never set checks, apply, publish, deploy or create a public handle. Creator-owned cloud deployment adapters remain separate post-M2 work and are never MCP tools.

## 13. Sources and terms checked

Checked 29 December 2026; recheck before enabling paid calls or claiming client support:

- [Cloudflare remote MCP server guide](https://developers.cloudflare.com/agents/guides/remote-mcp-server/) — stateless Streamable HTTP handler guidance, authentication via Users OAuth Provider, MCP Inspector/client testing.
- [Workers OAuth Provider](https://github.com/cloudflare/workers-oauth-provider) — candidate OAuth authorization-server library; compatibility still requires verification.
- [MCP specification](https://modelcontextprotocol.io/specification/) and [authorization](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization) — OAuth 2.1, PKCE, RFC 8414, RFC 9728, RFC 8707, dynamic registration/audience binding/token handling.
- [OpenAI Codex MCP](https://developers.openai.com/codex/mcp) and [Codex authentication](https://developers.openai.com/codex/auth) — Streamable HTTP/OAuth support and plan boundaries.
- [Claude Code MCP](https://code.claude.com/docs/en/mcp) and [Claude Code legal and compliance](https://code.claude.com/docs/en/legal-and-compliance) — remote HTTP/OAuth support; prohibition on third-party Claude.ai login, plan credential routing and credential collection/intermediation.
- [DeepSeek API pricing](https://api-docs.deepseek.com/quick_start/pricing/) — prepaid/paid model pricing and peak/off-peak hours for `deepseek-flash`; not free, subject to change.
- [Folio security and costs](spec/11-security-and-costs.md), [AI safeguards](spec/07-ai-assistant.md), [website builder](spec/15-website-builder.md), [architecture](spec/10-architecture.md) and [decision register](spec/14-decisions.md) — governing local requirements and open questions.
