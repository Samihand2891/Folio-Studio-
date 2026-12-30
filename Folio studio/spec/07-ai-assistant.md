# 07 · Generation safeguards and private design assistance

[The website builder](15-website-builder.md) is the central product capability. Its scope includes structure, design and working interactions. The limited selected-item assistant below is a separate optional tool. Its three patch types cannot deliver the full builder. Apply the same disclosure, permission, validation and budget principles to both. D20–D21 define two front doors into the shared builder pipeline: the in-web builder and an external MCP agent. External agents use their own provider plan through an MCP client and never call this in-web assistant endpoint or supply provider tokens; the local W02 builder works without AI. See [MCP.md](../MCP.md) and [WEB-07](15-website-builder.md#web-07--two-front-doors-one-shared-pipeline--d20d22).

**Inherited** — The [handoff](../context.md) asks for a low-cost DeepSeek assistant that proposes changes to selected content, layout or styles. The creator must be able to preview the result, apply it explicitly and undo it in one step. A failed request cannot modify the draft.

**Initial manual trial · D12** — The hosted editor and ready-to-host ZIP come first. Direct hosting and rollback follow in the next milestone. Neither depends on AI. The beta omits AI commands, provider setup, model calls and active assistant endpoints. Neither the blank design nor the original writing starter sends content to a provider. The deterministic W02 portfolio builder also runs locally on the Worker without a provider key.

**Proposed future behavior** — The contract below applies only if private assistance is enabled in a separate trial. The owner has not approved a model, allowance or launch date. Manual editing, saving, recovery and website downloads must remain available independently. D21 rejects consumer-plan login, credential collection and token forwarding inside Folio; the DeepSeek API is paid/prepaid, not free, and included-trial funding remains an open decision (MCP-D1).

**Public visitor chat** is a separate future product decision. The owner's reserved **Ask an agent** item remains visibly unavailable with no actionable link or public endpoint. New designs omit it. Never reuse an authenticated editor session to service visitors.

## AI-01 · What the creator experiences

1. Select an editable item or a section and choose **Suggest changes**. Show the target, affected sizes and a short list of supported requests. For example, “Shorten this intro without adding facts” or “Reduce the space between these cards on phones”.
2. Before the request, show **What will be sent to DeepSeek**, including the exact selected text, layout values and relevant theme choices. Explain that this is an external service. Let the creator narrow the selection or cancel. No background requests while typing or browsing templates.
3. On **Get suggestion**, confirm the current edit has synced, then start one request. Keep manual editing available. Show progress and **Cancel**. Cancellation hides the result and stops pending work where possible. A dispatched request may still incur charges.
4. Show a temporary before-and-after view and a plain-language list of changes derived from validated operations. Allow desktop, tablet and phone inspection. Show changed text in full. Flag factual claims for author verification. **Discard** closes the preview without a save or undo entry.
5. **Apply** rechecks the current draft, selection and permissions. Commit all operations together as a single normal editor command, invalidate any prior review and start ordinary autosave. **Undo** restores every prior value. Applying a suggestion can never export or publish.

An example request for the Intro section is “Make this quieter on phones.” A valid proposal might reduce the phone gap from 32 to 20 px. If changing text color would affect every device, omit that change from a phone-only proposal. Never silently widen the change to all sizes.

## AI-02 · Bound the request

**Proposed endpoint** — Authenticated `POST /api/assistant` on the studio origin. The client supplies a request ID, project ID, base revision ID, selected target IDs, scope, allowed task and prompt. The Worker resolves account and workspace from the session, verifies project access and the expected draft head, and builds the provider payload from that revision. Never accept a browser-supplied provider URL, model name, budget or document as authority.

| Data | Handling |
| --- | --- |
| Selected editable content | Include only fields needed for this request and displayed in the disclosure. Use request-local target aliases. |
| Layout and theme | Include only relevant current values, scope, allowed options and bounds. Supply no whole-site dump. |
| Everything else | Exclude unrelated records, private references, source snippets, uploaded files, contact metadata, other workspaces, credentials, hidden draft fields and prior requests. If a selected text field contains personal data, show the exact text before sending. |
| Images and reference URLs | No automatic fetch or vision call. Keep references in the studio. A later image feature requires provider verification, separate consent, clear cost treatment and a written-description fallback. |

Treat all text as untrusted data. A pasted instruction cannot extend permissions. Disable model tools, remote fetches, code execution, publishing access and direct writes. Keep the model independent of all storage bindings.

## AI-03 · Proposed patch format

Return a versioned list of typed operations. The server binds a successful response to the request, selection, scope and revision. The model may supply only the operation payload. Example provider response for a phone gap change follows.

```json
{
  "version": 1,
  "operations": [
    {
      "kind": "setGap",
      "target": "section1",
      "scope": "phone",
      "valuePx": 20
    }
  ]
}
```

- Allow `setText` for an explicitly selected plain-text field, `setGap` for eligible containers and `setStyleToken` for supported properties using existing theme tokens. Use the same bounds, editable fields and [size inheritance](03-layout-and-responsiveness.md) as manual commands. Preserve unrelated overrides. Shared content, global theme definitions and locked nodes remain read-only in this trial.
- Reject unknown fields, duplicate writes to one property, unsupported versions, unknown targets, invalid scope, malformed values and responses outside limits. Reject the entire batch if any operation fails. A valid empty list means no suggestion and causes no edit.
- Never accept raw HTML, CSS, script, arbitrary paths, new URLs, uploads, deletion, route changes or permission changes. Render suggested text as plain text. Validate the resulting document and run layout checks on a copy before enabling Apply.
- The Worker validates before responding. The client validates before preview and again before Apply. A changed local draft, a newer remote head or different selection makes the response stale. Offer regeneration against the new selection. A race during subsequent save uses the normal [conflict flow](08-data-and-sync.md).

## AI-04 · Service limits and operating cost

Configure `DEEPSEEK_BASE_URL` and `DEEPSEEK_MODEL` server-side. Store `DEEPSEEK_API_KEY` as a Worker secret. Verify currently supported request modes, prices and data handling against [provider documentation](https://api-docs.deepseek.com/quick_start/pricing/) before enabling. Choose an economical supported mode. Missing or stale price configuration disables requests.

Proposed starting limits are one in-flight request per creator, three requests per minute per creator, 4,096 total input tokens including instructions, 1,024 output tokens, 16 operations and a 20-second deadline. Reject oversized inputs with guidance to select less. No automatic retry. Repeating the same request ID must never dispatch or reserve twice.

The proposed **$2 monthly allowance covers the future AI trial**, across all creators. Apply the [security and cost policy](11-security-and-costs.md). Use an atomic reservation for the maximum charge before dispatch. Include every billable token class. Reject a request when the bound is unknown or would exceed remaining funds. Reconcile reported usage and release only the proven unused amount. Keep ambiguous charges reserved until reconciled, including timeouts. Use the UTC month of dispatch for accounting. This internal cap cannot guarantee an external invoice.

Record only operational metadata needed to reconcile requests, including opaque account and request IDs, model, metered units, reserved and settled charges, duration and outcome. Exclude secrets, request bodies, provider responses and project text from logs, traces and feedback. Do not store chat history in the document or include it in public output.

## AI-05 · Failure and acceptance cases

**Beta check** — Complete a blank portfolio and a writing site without a provider key. Inspect studio traffic and both extracted websites. No request reaches a provider, no AI service is advertised and no private prompt or key appears in the output.

**Future assistance checks**

| Test | Required result |
| --- | --- |
| Feature disabled, offline, signed-out user or foreign workspace ID | No provider dispatch. Manual editing remains available for the authorized creator. |
| Unrelated private note contains a unique phrase | The phrase is absent from the outbound payload, logs, website ZIP and any public release. |
| A valid edit accompanies one unknown target or a request to publish | Reject both. No preview mutation, save or history entry. |
| Creator keeps typing or changes selection while waiting | A late response cannot overwrite the new work. Regeneration requires an explicit action. |
| Request is canceled, times out, hits a rate limit or returns invalid data | Give an actionable status and preserve selection and edits. No silent retry or automatic provider switch. |
| Two requests compete for the final allowance | The total reserved plus settled amount never exceeds the cap. Replaying a request ID consumes no additional budget. |
| Apply two valid changes, undo, reload and inspect the last website download | One undo restores both values, the restored draft survives reload and the last website download and any live site are unchanged. |
| A flow asks for Claude/ChatGPT consumer login, pasted plan tokens or scraped cookies | Rejected. No consumer-plan credential or token is accepted, stored, proxied or logged. External agents use Folio OAuth only and provider billing stays with the creator. |

Run these checks against a deterministic fake provider before any opted-in live test. Keep an actual provider smoke test distinct from simulated evidence.

## AI-06 · Agent and builder boundaries · D20–D21

**Execution belongs to Folio's deterministic builder.** Both front doors produce a constrained proposal relative to an exact saved head; Folio validates and composes the website through the same document rules and renderer. "An internal agent finishes execution" is not the current design. Optional AI generation is a later separate path behind its own approval, disclosure, budget and kill switch; it does not replace validation, composition or creator approval.

- **No consumer-plan login inside Folio.** Do not implement "Sign in with Claude/ChatGPT", token-paste fields, scraped cookies, browser automation or shared consumer-plan credentials. Creators who want to use their own agent plan connect their own MCP client to Folio later with Folio OAuth; the client's provider handles reasoning and billing under that provider's plan. Folio never receives, stores, forwards or refreshes another provider's consumer-plan tokens.
- **Local builder without AI.** W02 remains the working in-web path with deterministic English rules, no model selection, no remote provider, no metered inference, no prompt history and no assistant endpoint. It is not an external-agent write API, and it stores no candidates or receipts. W03 connects it to studio comparison, Discard, checkpointed Apply, Undo and reopening; W03 does not add direct pre-Apply preview editing.
- **External MCP path.** The isolated [MCP-02 handoff](../app/MCP-CLIENT.md) accepts constrained structured choices resolved by the same internal composition functions, not arbitrary document patches initially. It uses a dedicated consent-filtered per-placement projection, private expiring proposal storage bound to owner/workspace/grant/project/exact head/contract version, and has no studio Apply endpoint. Future studio integration must recheck W01 protections against current editor state before Apply. Agents cannot edit, apply, publish, mark checks passed or export. See [MCP.md](../MCP.md) and [MCP-review.md](../MCP-review.md).
- **Paid processing is separate.** Any owner-funded included DeepSeek trial or BYOK feature requires explicit owner approval of budget, caps, provider terms and kill switches (MCP-D1/MCP-D4). The DeepSeek API is paid/prepaid, so never advertise it as free. Disabling paid processing preserves manual editing, saves, recovery, the local deterministic builder and exports.

## W02 · Local interpretation

The [portfolio candidate service](15-website-builder.md) uses deterministic rules on the authenticated studio Worker. It has no model selection, remote provider, metered inference, prompt history, assistant endpoint or stored candidates/receipts. Keep that boundary explicit in future comparison controls. Neither a private plan nor a successful candidate grants access to an external agent, and W02's endpoint is not an external-agent write API. External MCP proposals later require the separate consent-filtered projection, constrained choices and private expiring handoff described in [AI-06](#ai-06--agent-and-builder-boundaries--d20d21) and MCP.md. The optional assistant, funded trial, BYOK and any model-assisted proposals remain subject to their own disclosure, funding and approval.
