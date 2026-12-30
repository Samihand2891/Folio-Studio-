# Folio MCP after W02

**Local implementation update · 30 December 2026.** [MCP-01](app/MCP-LOCAL.md) and [W03](app/WEBSITE-API.md) now run separately. The SDK client reads isolated synthetic selections. With explicit proposal access it can [prepare, submit and reopen a receipt](app/MCP-CLIENT.md). The studio adopts locally generated proposals and can refine a selected list. The simulator uses a separate ephemeral database. Consent UI, hosted OAuth and opening externally submitted proposals in studio remain future work.

**Original design review · 29 December 2026.** This reviews [MCP.md](MCP.md) against the [working portfolio API](app/WEBSITE-API.md). No MCP ticket was scheduled at review time. No server, grant, provider connection or deployment was created.

**Status after owner decision.** The owner confirmed the shared two-front-door pipeline, the constrained-proposal/creator-approval boundary and M1 ZIP → M2 Folio hosting → optional post-M2 creator-owned deployment direction as D20–D22 in the [decision register](spec/14-decisions.md). The post-W02 findings below were adopted as provisional implementation direction under D20/D21; code, tickets and funding remain unchanged and open decisions remain open.

## Recommendation

Build a local, read-only MCP proof alongside W03. Make **Try website** useful in Folio without requiring creators to install an agent. Offer **Connect your agent** as an optional way to direct that same workflow. Keep approval, saving and website downloads in Folio.

For a first end-to-end demo, let a creator share Home with their agent and say “Feature Transit Study, give each project a page and keep my introduction.” The agent sees just the selected content and available actions. It returns a proposal that Folio checks. The creator compares the phone and desktop versions in Folio, opens a detail, returns to the project list, and chooses Apply or Discard. Apply requires a checkpoint first. The old version remains recoverable. A request for live booking stays visibly unavailable.

The local read proof can proceed without a funding decision. The complete demo also needs W03 and a private way to hand a proposal from the agent to the studio.

## What changed since the proposal

| Assumption to revisit | What the local code does | Consequence for MCP |
| --- | --- | --- |
| W02 can accept arbitrary candidate operations | The [service](app/src/server/services/website/index.ts) accepts a plan and generates changes internally. [Composition](app/src/server/services/website/composition.ts) enforces protections while building. The [replay helper](app/src/document/candidate.ts) lacks a grant or scope parameter. | Treat external changes as untrusted. Start with constrained design choices. Compute outcomes inside Folio. |
| Candidate IDs can be listed or reopened | W02 uses deterministic IDs and stores neither candidate nor receipt. A changed plan gives a different candidate even with the same request ID. | Define a separate handoff with retry, expiry, authorized retrieval and deletion. W03 needs a studio entry point for received proposals. |
| One existing projection can serve an agent | The [plan map](app/src/document/websitePlan.ts) can include private layer labels. The [visitor projection](app/src/document/visitor.ts) omits locks and can include a public email address. | Produce a dedicated, permission-aware projection before returning anything to the MCP client. |
| A studio route can directly admit an MCP client | [Middleware](app/src/middleware.ts) admits studio sessions. [Session admission](app/src/server/services/session.ts) protects writes with the studio origin and CSRF proof. | Keep a separate transport entry point. Resolve a verified grant to the original actor, issuer and workspace. Recheck active membership and selected project on every call. |
| A funded builder must precede connection settings | W02 generates locally, and an external client can perform its own reasoning. | Split connection, disclosure and revocation from optional billing controls. No DeepSeek or creator API key is needed to prove the core flow. |

## A specific privacy edge case

A synthetic two-page check showed that Home can hide a linked project summary while Work displays it. The site-wide visitor record correctly retains the body for Work. If an MCP tool selects Home but sends that shared record unchanged, the agent still receives Work’s text.

Start from the explicitly granted pages, traverse only allowed placements, and derive fields per placement before combining records. Show the author exactly what will leave Folio. Default to included structure, visible titles, visible summaries and effective protection flags. Represent an image by dimensions and an alias, and an email link by its kind unless the destination itself is shared. Omit private notes, hidden bodies, draft and sample copy, original media, credentials, internal layer labels, object keys and unshared destinations. Represent omitted content with counts when useful. A client requesting more detail cannot enlarge the grant.

W01's extra protections live in the open editor. An agent reading a saved revision cannot recover them. Bind any creator-selected protections to the sharing handoff, and check them again against the current editor state before Apply.

## First proposed implementation sequence

The first two local steps have since been implemented. Under D20 the order is: MCP-01 local read-only proof alongside W03 → W03 studio comparison/checkpointed Apply for existing W02 output → MCP-02 private structured proposal handoff → MCP-03 hosted OAuth and connection controls → later optional funded AI/BYOK/export tools only after separate decisions. Post-M2 creator-owned cloud deployment adapters are separate optional work under D22, not an MCP capability.

### 1 · MCP-01, local reads

Use a separate loopback-only Worker entry with disposable identities, a deny-by-default fixture grant and no live provider. A thin adapter under `app/src/server/` fits the [existing module boundaries](app/tests/contracts/boundaries.test.ts). Keep protocol formatting separate from storage. A top-level `src/mcp` module would also require an explicit import-boundary decision. Cloudflare documents a [stateless Worker handler](https://developers.cloudflare.com/agents/model-context-protocol/guides/remote-mcp-server/). Confirm the chosen SDK and protocol work together before committing a dependency.

| Tool | Smallest useful response |
| --- | --- |
| `folio_whoami` | Connection identity alias, effective scopes and enabled capabilities. |
| `folio_list_projects` | Only designs explicitly shared with this grant and their saved heads. |
| `folio_get_design` | Selected revision and allowed page, redacted hierarchy, effective locks and omitted-content counts. Require a narrower selection above the output limit. |
| `folio_get_builder_contract` | Supported layouts, destination rules, limitations and version. Describe only actions the client can actually take. |

Pass the proof when two isolated synthetic clients can discover tools, read only their selected design, narrow a large response and see access end immediately after revocation. Test wrong host, invalid origin, missing grant, cross-workspace IDs, private markers, linked hidden text and production refusal of fixture identities. Confirm no design, review, export or provider call changed. These checks map to MCP-A01–A05, A12–A15 and A17 in MCP.md; W03's checkpointed Apply, Discard and W01 recheck are covered by B17/MCP-A17 once implemented.

### 2 · W03 and a private proposal handoff

Prove the existing W02 result through studio comparison, explicit checkpointed adoption, Undo, reload, Review and ZIP first. The original W02 ZIP tests replayed a separate copy. W03 now covers the editor journey through an extracted ZIP.

For the first external submission, prefer a small structured request over general document patches. An agent could choose a layout, point to saved IDs and request detail routes. Resolve aliases inside Folio. Translate these choices into the same internal composition functions used by W02. Do not concatenate them into a second English prompt or accept agent assertions of success.

Illustrative input only, with synthetic aliases. This is **not** a working W02 request.

```json
{
  "project": "shared-design-1",
  "baseRevision": "saved-head-7",
  "mutationId": "2b045e34-96f0-4e79-beb6-14ef8bad4d79",
  "selection": "home",
  "layout": "editorial",
  "lead": "transit",
  "details": "linked-pages",
  "preserve": ["intro"]
}
```

The grant supplies the maximum scope and mandatory protections. The agent may add protections only. Return a short receipt, affected pages and server-derived outcomes. Store a private, expiring proposal only after validation. Bind it to the owner, workspace, grant, project, exact head and contract version. An identical retry returns its receipt. An altered retry fails. Use a short expiry such as 24 hours as a trial default. Reject stale, revoked, expired or foreign opens. Clear pending entries on discard, revocation or closure. Retention and quota accounting need explicit implementation. Never store a raw conversation.

If later designs require general patches, validate both each operation and the complete before/after result against scope, ancestor locks, linked records, global theme, visibility, destinations and disclosure limits. A well-formed v2 document alone cannot establish those permissions.

### 3 · MCP-03 and connection controls, then optional services

Keep the hosted MCP resource on its own origin and the existing studio protected. Use Folio OAuth, consent for the named client and selected design, audience checks, protected-resource metadata, revocation and narrowly scoped grants. The [MCP authorization specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) favors Client ID Metadata Documents and keeps dynamic registration for compatibility. Verify real clients before promising support. Both [Codex](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) and [Claude Code](https://code.claude.com/docs/en/mcp) document remote OAuth connections. Neither client was connected here.

MCP-A01 now tests the protocol revision chosen for the SDK. The [2026-07-28 versioning rules](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning) use per-request versions and server discovery. Test the legacy initialize exchange only for revisions supporting that handshake. Include invalid-origin and cancellation behavior from the [Streamable HTTP binding](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http). Record the actual supported revision and tested client versions.

Keep paid generation, API key storage and MCP export tools optional and separately gated; DeepSeek is paid/prepaid and never promised free, and consumer-plan login/token forwarding inside Folio is rejected (D21). A creator can keep using the manual studio and local deterministic W02 builder if the connection is unavailable. No agent tool should edit/apply a proposal, overwrite a draft, mark device checks passed, delete a workspace, export an unpassed review, set credentials or publish/deploy. Post-M2 creator-owned cloud deployment adapters (D22, PUB-07) are optional separate work with explicit creator consent, least-privilege encrypted revocable credentials, immutable reviewed static artifact, rollback/history, provider billing to the creator and no agent auto-publish; they do not belong to M1/M2 or MCP tickets.
