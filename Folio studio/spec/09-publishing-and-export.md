# 09 · Preview, publish, rollback and export

**Confirmed D09–D12.** First ship the hosted editor and a ready-to-host ZIP. Testers start blank, choose Writing or select a portfolio from the library, edit visually, adjust phone layouts, save, recover and download. The next milestone adds Folio hosting, direct publication and rollback. The initial manual trial defers Hugo exchange, external model calls and live integrations. [D18](15-website-builder.md) defines the core website builder.

**Reading order for beta.** Follow PUB-01 for review, PUB-02 for links, PUB-05 for packaging and PUB-06 for tests. PUB-03 and PUB-04 describe the subsequent hosting milestone. PUB-07 describes optional post-M2 creator-owned cloud deployment, proposed only.

**Inherited.** Editing and restoring drafts must leave a live site unchanged. Private references stay private. **Proposed defaults.** One live address per creator when direct publishing ships. Keep website download independent of handle reservation and hosting setup. The workflow, URLs and retention details below are proposals.

## PUB-01 · From a working copy to reviewed output

1. **Preview** renders the current local design immediately, using [responsive layout rules](03-layout-and-responsiveness.md) at desktop, phone and intermediate widths. Preview can run while offline. Label unsynced content and identify draft-only items in studio chrome.
2. **Review** flushes pending changes. Wait for Cloud saved and completed uploads. The server derives an immutable candidate from that revision. It includes only approved fields, media, routes, interaction presets and the renderer version. Review renders the same public projection that a visitor would receive. A draft-only post must disappear here.
3. Show the output type, included and excluded pages, changed links, visible contact information, media and any imported snapshots. For direct publication also show the address and differences from the current live release. If switching designs, identify the live design being replaced and the paths that will disappear. Link each issue back to its editor location.
4. Open the candidate at desktop and phone before confirming. Both previews must render successfully. Record the widths reviewed against this candidate. A creator can navigate the site and test any included article or project interactions in either preview. Review stays authenticated and inaccessible to visitors.
5. **Download website ZIP** creates a private ZIP of the reviewed mockup following PUB-05. No public route, release event or public address is required. **Publish** arrives in the next milestone. It explicitly confirms this candidate and the displayed destination. The server verifies the active owner, current draft revision, candidate digest, renderer version and expected live generation. Only a complete release can replace the previous pointer. Return the canonical public link, release time and a rollback action.
6. Edits after review invalidate the local confirmation, even if still unsynced. For both actions, verify current server head, candidate digest, routing and renderer version before starting. Any mismatch requires a fresh review. A changed live generation additionally invalidates a direct publication candidate. An unrelated live change cannot invalidate an address-independent download. For a mismatch, show what changed and require review again. An unrelated private design edit does not invalidate the review. A publish already in flight can finish only for the confirmed revision. Show any subsequent unsaved edits as a newer draft.

**D15 · Confirmed breakage only.** Show the page, screen size, failing object, verified reason and a **Fix** action that selects it. Preserve the return path to Review. Recheck after repair. A suspected problem is a warning. Design checks never disable private backup. Authorization, complete uploads and a valid reviewed revision are technical prerequisites for a website ZIP.

| Block affected output | Warn without blocking |
| --- | --- |
| No included home, duplicate routes, dangling internal links, incompatible schema, forbidden content or missing public media | Empty optional sections, unused uploads, omitted draft pages, unverified external destinations |
| Confirmed import loss, unreachable or unlabeled actions, overflow hiding essential content or a clipped heading | Unusual spacing, missing optional description, possible overflow, intentional decorative overlap, prior public URLs removed, stale dated snapshot |
| Pending sync, conflict, stale review, unavailable destination or incomplete release | Newer drafts elsewhere in the workspace that are unrelated to this candidate |

A failed publish shows the last known live version and recovery action. For a lost response, reconcile using the same request ID and fetch the actual current release before suggesting Retry. Never claim a site is live based only on a client click.

## PUB-02 · Addresses, navigation and direct visits

Website ZIPs use the relative links in PUB-05. For the next hosting milestone, the example address `https://sites.example/asha/` represents a public origin separate from the studio. No domain purchase is implied. A workspace reserves one handle on first publication. Check availability in review and enforce uniqueness during commit. If another creator claims it first, preserve the reviewed design and request a new address and confirmation.

- Propose a 3–32 character handle and 1–64 character page slugs and section anchors. Use lowercase ASCII letters and digits in groups separated by single hyphens. Suggest a readable slug from a title or a unique fallback such as `page-2`. Allow arbitrary Unicode display names. Reject collisions with reserved routes such as `api`, `studio` and `assets`. Hold the handle across unpublishing. Defer handle transfers, custom domains and redirects beyond initial hosting.
- The home page resolves at the handle root. A non-home page resolves at `/asha/work/`. An anchor such as `/asha/work/#selected-projects` scrolls and moves focus to the intended section after direct loading. Ensure sticky navigation does not obscure it. Require unique complete page paths and unique anchors within each page. For a nested article, store a parent page ID and one slug per segment. Reject parent cycles, invalid segments and collisions. If the parent is removed, offer reparenting before deletion.
- Resolve page and section links by ID when building the ZIP or creating a release. Moving a section to another page updates generated links. Renaming a page leaves its slug unchanged. An explicit URL change warns about existing external links. On Folio hosting, removed routes return an actual 404 with a link to the current home when available. Hiding a page from navigation still permits a direct visit. A draft-only page has no public route.
- For external links in every output, parse the full destination. Allow HTTPS and email actions by default. Keep unsupported imported links available for correction. Reject script, data and file destinations, embedded credentials and ambiguous path traversal. No arbitrary HTML, CSS or JavaScript in URL or interaction fields.
- Keep browser Back and Forward useful. Restore scroll and focus after closing project details or returning to a list. Check direct reload for every generated page. Omit host-specific canonical URLs from ZIPs. On Folio hosting, keep canonical tags and internal paths scoped to the handle, including when two creators both have a Work page.

## PUB-03 · Serving and switching releases

Store a public manifest keyed by workspace and release, with the exact route table, approved content, media digests, renderer and approved data bindings. Generate it by listing allowed fields for each component. Exclude notes, private references, original import files, draft records, prompts, account identifiers and hidden editor metadata from responses, source markup, hydration data, feeds and generated previews. A private reference can become public media only through an explicit copy to a new content asset followed by review.

For every visitor request, resolve an active handle and current release from authoritative state. Serve only registered page paths and media IDs for that release. A stale release URL, another workspace's asset or an absent pointer returns 404. Do not expose a general storage proxy. Keep prior releases private for rollback. A failed store lookup returns a retryable unavailable page. Never fall back to draft data.

Start with uncached public pointer lookups and revalidated public HTML and media. Any internal render cache must include workspace, release, renderer, path and relevant snapshot IDs. Check live membership before returning a cached response, including a conditional 304. After a switch, new requests see the new pointer. A tab already showing older content may need a refresh. Unpublishing cannot retrieve copies people already downloaded.

**Deferred integration.** After a live GitHub connection is introduced, an explicitly connected calendar may refresh. Review shows account, snapshot and update behavior. Future successful refreshes can update contribution values and timestamp alone. Changing the connected account, components or layout requires another reviewed release. A refresh failure retains the last successful timestamp and indicates stale data. An imported calendar or screenshot stays fixed.

## PUB-04 · History, rollback and removal

Keep the current release and ten most recent distinct prior releases per workspace, including their exact media and renderer dependencies. Keep an event log of publishes, rollbacks and removals. Warn before a release will age out. A removed or incompatible release cannot be offered as a working rollback target.

- **Roll back** opens an authenticated preview of a retained release and shows the address, date, source design and changes. Confirm the selected release against the expected live generation. Revalidate its assets, supported renderer and authorization. Switch the pointer and record the event together. Never overwrite any draft. Returning to the replaced release remains possible while retained.
- **Unpublish** shows the affected address and asks for confirmation. Clear the live pointer, mark the event and retain the old release under the same history limits. Public pages and exclusive media stop resolving. Future publication requires confirmation again.
- **Restore draft** follows [DAT-04](08-data-and-sync.md#dat-04--versions-restore-and-cleanup). It creates an editable revision without changing the public site.

## PUB-05 · Downloadable website and other portable output

The beta **Download website ZIP** action delivers a self-contained ZIP with the review's included content. It must work without a build, sign-in, Folio backend, Hugo installation or creator-written code.

- Place `index.html` at the archive root. Put each additional page in a directory named for its validated slug, for example `work/index.html`. Include local styles, fonts licensed for distribution, image variants and scripts. Keep hosting instructions in the studio. Do not wrap the site in an extra outer folder.
- Generate relative URLs from each file. A Home button can point to `work/index.html#projects`. A Work button can point back to `../index.html`. Use relative asset URLs from each HTML and CSS file. Avoid absolute root paths, default-document assumptions and server rewrites.
- Include content directly in semantic HTML. For the original writing starter, resolve each dated entry to its chosen article page or section. Preserve section links without creating extra files. Resolve collisions with custom page addresses before packaging. Use local classic scripts for navigation, dialogs, theme switching, inline posts and approved motion. No fetch, JavaScript module loader, external fonts or service worker is essential. Test with storage unavailable and the network disconnected. Outbound website and email actions still require the visitor's network or local applications.
- Include only static, dated snapshots for imported activity. No live integration, AI call or external data service runs from the archive. Exclude studio code, private source files, tokens, unused drafts and review diagnostics. A URL or image embedded in a hidden layer still needs explicit permission for public output.
- Show the filename, source revision and progress. Validate the finished archive before enabling the final download. Fail visibly on missing assets or interrupted packaging. A retry uses the same approved content or asks for review of a newer revision. Record preparation time and revision without inferring deployment. Provide simple directions to extract the ZIP, open the root file and upload the extracted contents together to a static host. Subsequent edits require another export. Folio rollback cannot change a copy on someone else's host.

### Example website ZIP

For this example the creator renames Writing to Blog, sets the slug to `blog` and adds an article page called First build with a section named Results. The article lives under the Blog path. These example slugs are editable.

```text
index.html
blog/index.html
blog/first-build/index.html
assets/site.css
assets/site.js
assets/board.webp
```

| Source file | Link or resource | Expected result |
| --- | --- | --- |
| `index.html` | `blog/index.html` | Open the dated article list. |
| `blog/index.html` | `first-build/index.html#results` | Open First build and focus the section with `id="results"`. |
| `blog/first-build/index.html` | `../../assets/board.webp`, `../../assets/site.css`, `../../assets/site.js` | Load the article image, styles and local behavior. |
| `blog/first-build/index.html` | `../index.html` or `../../index.html` | Return to the blog list or home respectively. |

At a nested deployment, the example section must open at `/examples/asha/blog/first-build/index.html#results`. The archive must contain no hard-coded `/examples/asha/` prefix.

### Other actions

A creator restoring an editable design should choose a backup. Build an emergency recovery copy locally from available fields and media if cloud sync is interrupted. Clearly identify any missing files. Never require a successful website review for a backup.

| Action | Output and boundary |
| --- | --- |
| Save progress | Updates private state only. No browser download. |
| Export backup | Offer a v2 `.folio.json` for one chosen design with all referenced embedded media. List private notes and references and ask for explicit inclusion for full recovery. Label an incomplete copy and list omissions. Warn the file is private. Include a manifest with types, byte counts and digests. Exclude tokens, account bindings, live pointers and server IDs. |
| Agent handoff, later option | Export editable content plus design notes and only attachments the creator checks in a review list. Identify omitted assets and sources explicitly. Treat all supplied code as inert material. |
| Hugo exchange, deferred | Keep [Hugo Markdown and images](04-components-and-templates.md) outside the beta workflow. The website ZIP contains the display images required by the design. |

Check [import limits](11-security-and-costs.md) before offering a single-file backup. If embedded media would exceed the limit, offer a small v2 manifest and separate bounded media files. Stage and validate the manifest and files independently under the same import session. Verify required digests and workspace capacity before committing. Avoid handing the creator an unrestorable backup.

Import a backup as a new private design under the receiving identity. Validate the complete graph and all media, remap storage identities and require fresh authorization for connected data. Never publish on import. A failed download or invalid backup must not mutate either the live site or the editable project.

## PUB-06 · Acceptance evidence

- **Beta download gate.** With no reserved handle, extract the ZIP, disconnect networking and open `index.html` directly. Follow the fixture’s article link and anchor, inspect its image, return home and verify the phone layout. Check any included project or inline post interactions separately. Repeat on an HTTP static host at its root and under `/examples/asha/`. Verify all essential requests resolve inside the extracted site, private markers are absent and no release was created.
- **Beta recovery gate.** Restore a backup containing independent and explicitly linked placements, edit both kinds and verify their relationships. Compare imported media digests to the originals.

The following checks apply in the next milestone for direct publication.

- Publish design A, modify it and publish design B at the same address. Roll back to A and confirm both editable drafts still contain their newest edits.
- Publish from two tabs against the same live generation. Only one succeeds. Replay its original request after rollback and verify the live pointer does not change.
- Review a draft, edit it on a second device, then confirm the old review. Verify a stale warning and unchanged live site.
- Request a deep link from a fresh browser, follow an anchor moved across pages and return from project details. Test removal, stale asset URLs, unpublishing and the same page slug on another site.
- Search public HTML, network payloads and static output for unique strings placed in notes, reference filenames and excluded posts. None may appear. A full private backup with explicit inclusion must still contain them.

## T12 · Review candidate contract

Create a review with POST /api/projects/{projectId}/reviews using revisionId and mutationId. The current saved revision produces a scoped candidate for 24 hours. It contains the visitor document, local route manifest, allowed image IDs and their display descriptors, renderer version, digest and issues. Private notes, samples, excluded pages and unused images are omitted from the visitor document. GET retrieves the same candidate while its revision and renderer still match. A new save expires the review for confirmation immediately. Use POST /reviews/{id}/checks with digest, device (desktop or phone) and status (pass or fail). Both devices must pass and there must be no blocking issues. An inaccessible review returns 404, a stale one 409. The creator records their inspection result. Structural failures remain enforced independently.

## T13 · Website archive contract

Create a portable website ZIP with POST `/api/projects/{projectId}/exports` using `{type:"website", revisionId, reviewId, mutationId}`. The service resolves an identical prior mutation for the same actor first, then requires the frozen review for the current saved head, both passed device checks and no blocking issue. An inaccessible or foreign review returns 404; a missing, failed or incomplete review returns 409 `review-incomplete`; a stale revision, digest or renderer returns 409 `review-stale`; reusing a mutation for different input returns 409 `replay`. Invalid input returns 422. At most two preparing exports are allowed per workspace; a third concurrent request returns 429 `busy`.

A new export returns 202 with its job status; an identical replay returns 200 with the same job. The job contains `id`, `kind` (`website`), `filename`, `status` (`preparing`, `ready`, `failed`, `cancelled` or `expired`), `revisionId`, `reviewId`, `createdAt`, `expiresAt`, `preparedAt`, file progress `{completed, total}` and a `download` path only when ready. Packaging runs after the response through the request execution context, so a client can poll GET `/api/projects/{projectId}/exports/{id}`. A preparing job older than two minutes is reported failed and its staged bytes are removed. The sanitized filename comes from the frozen site title with a `website.zip` fallback; it never determines an archive path.

The archive root contains `index.html`, one `folder/index.html` per validated included page slug path, `assets/site.css`, `assets/site.js` and one verified display WebP per required media ID at `assets/<lowercased id>.webp`. Paths use validated IDs or slugs, never uploaded filenames. The shared visitor renderer supplies the HTML. Before packaging, the service verifies every relative `href`, `src`, CSS URL and same-package anchor resolves to a planned entry and that HTML identifiers are unique. It streams each file through the bounded ZIP writer, checks every entry size and digest, caps the archive at 1,000 entries and 300 MiB, rejects traversal, case-colliding and reserved device names, writes private staged bytes, then reads the staged object back to verify its exact size and SHA-256 before marking the job ready. Staged bytes use a private workspace-scoped key and never enter a public route.

GET `/api/projects/{projectId}/exports/{id}` returns the status JSON for an active owner. With `?download=1`, it streams the complete archive with `Content-Type: application/zip`, `Content-Disposition: attachment; filename="..."` and the exact byte length only after checking current workspace membership. Preparing, failed, cancelled or partially missing archives return 409 with no ZIP bytes; an expired job returns 410. The service checks membership again after opening the stored object. A ready archive remains downloadable to an active owner until its 24-hour expiry; later edits require a new review and export and never alter the existing bytes.

DELETE `/api/projects/{projectId}/exports/{id}` cancels a preparing job, removes its staged bytes and pin, and returns its status. Cancelling an already cancelled job is idempotent; cancelling any other finished state returns 409 `export-not-preparing`. Cancellation never changes a project head, revision, review or public pointer. Failed, cancelled and expired jobs remove their revision pin. Expired bodies and pins are removed lazily whenever export routes are used for that workspace; T30 owns a scheduled cleanup. Export records retain revision, review, timestamps and kind separately from the short-lived archive bytes. No handle, publication, live pointer or public URL is created.

### T24 · Local measured eligibility

Before enabling website preparation in Review, complete the private seven-width scan described in LAY-05/T24. Its blockers supplement server structural issues; warnings do not invalidate either device approval. Fix returns to the exact node and a fresh Review saves and scans the repaired candidate. A measurement failure cannot be interpreted as a pass. This browser gate does not add a public endpoint or change the server review schema. Server ownership, frozen revision and asset prerequisites remain independently enforced. A private backup requires none of these design checks.

**T28 · Local v2 recovery · 2026-12-29**

Offer the [v2 recovery format](../app/BACKUP-API.md) independently of Review. A single JSON file carries base64 originals. For a segmented backup, keep the manifest and each named original together. An empty files map in this manifest requires the separate originals. Report omissions and interrupted transfers before the creator discards any other copy. Restore requires explicit confirmation and creates a private design. It never changes a website.

**T30 · Local workspace operations · 2026-12-29**

Reserve 300 MiB atomically when a website export enters preparation. Replace that reservation with actual archive bytes on completion and release it on cancellation. When space is insufficient, preserve the draft and explain the cleanup path. A private backup can still stream without storing another archive.

### T29 · Browser backup controls

Export backup is separate from Review and website ZIP, with explicit private inclusion. Device backup includes pending local media and unsynced edits without passing design checks; the cloud option consumes a retained acknowledged revision through T28. A streamed or parsed failure clears the previous ready result. The complete flag cannot override a missing inline asset or an explicit omission. A separate set keeps a small manifest plus individually verified originals and requires checking the downloaded files. Restore validates the chosen v2 file and creates one new private design after inspection and consent; it never overwrites or publishes. See UI-04/T29 and app/BACKUP-API.md.

## W02 · Candidate and Review separation

A generated portfolio is a proposal for a draft. Its identity and structural outcome cannot stand in for the Review ID, digest or device confirmations. Use the shared renderer to try it. After acceptance, save and review the resulting head through T12–T14 before downloading. Version `projects-3` introduced responsive sizing and optional index rows. [T22c](03-layout-and-responsiveness.md#t22c--missing-thumbnail-fallback) advances it to `projects-4` for stable image frames. The previous Review digest is stale even if the saved revision is unchanged. Start a new Review and repeat both device checks before generating another ZIP. Previously downloaded archives remain independent copies.

Proposals from the in-web or external-agent front door never replace a Review candidate or its device confirmations. Apply a proposal only after a checkpoint, then save and review the resulting head through T12–T14 before any ZIP, Folio publication or creator-owned deployment. Agents cannot apply, mark checks or publish; W03 has no pre-Apply preview editing. See [WEB-07](15-website-builder.md#web-07--two-front-doors-one-shared-pipeline--d20d22) and [PUB-07](#pub-07--creator-owned-cloud-deployment-post-m2-proposed).

## PUB-07 · Creator-owned cloud deployment (post-M2, proposed)

**Status — proposed under D22; not scheduled, approved or implemented.** M1 delivers the portable ZIP; M2 delivers Folio-managed hosting with rollback. After M2, Folio may optionally add adapters that deploy a final reviewed static website to a creator-owned cloud account. Likely order is Cloudflare Pages/Workers first, then Firebase Hosting/Google Cloud, a provider-neutral GitHub option and other providers later. Each adapter needs its own specification, security review, provider terms review and separate owner approval. No deployment route, OAuth app, credential store or paid provider setup exists now, and no agent or MCP tool may publish or deploy.

- **Scope and artifact.** Deploy only the final reviewed, creator-approved static site artifact produced from the same frozen review and ZIP pipeline as PUB-01/PUB-05. The artifact is immutable and identified by its digest, source revision, review ID and renderer version. Tailor the adapter only to upload that exact artifact; never deploy a draft, unconfirmed proposal, preview or modified bundle. Dynamic features such as forms, databases, auth, payments, booking and live refresh remain unavailable and may not be simulated. Any source edit requires fresh Review before another deployment.
- **Explicit publish consent.** A creator chooses the provider, account/connection, project or site and target hostname/domain, then confirms the displayed final artifact digest, provider billing terms and destination. No deployment begins from saving, Review, Apply, an agent request or a background job. If the target, artifact or provider connection changed, show the difference and require confirmation again. Keep Folio hosting (M2) independent; choosing a creator-owned deployment does not reserve or publish a Folio handle.
- **Least-privilege credentials.** Use provider OAuth or a scoped token limited to the selected project/site, never a broad account password or unrelated resources. Encrypt OAuth tokens/credentials at rest with a Worker-secret key-encryption key and versioned per-record nonce; keep them out of browser bundles, logs, backups, exported visitor files and ordinary diagnostics. Show connection status/scopes, allow rotation, disconnect and deletion at any time, and delete credentials on workspace closure. Never expose a general storage or provider proxy and never forward agent-plan credentials.
- **Provider billing and terms.** The creator's chosen provider account pays for hosting, bandwidth, builds, domains and provider overage. Disclose provider terms, limits and billing responsibility before connecting; Folio does not prepay, top up, promise free hosting or assume provider charges. Recheck provider APIs, scopes, limits and terms when implementing each adapter.
- **Rollback, history and removal.** Record each deployment's immutable artifact digest, target, provider deployment identifier, time, operator (creator) and outcome in an append-only history. Rollback targets a retained verified artifact/deployment and requires explicit confirmation, revalidating authorization and expected live state; it never changes the editable draft or Folio release pointer. Disclose provider-side constraints and removal behavior; unpublishing or disconnecting stops Folio access but cannot retrieve copies cached or copied by the provider or visitors. Keep bounded history consistent with provider limits and workspace retention.
- **No agent or automatic publication.** External MCP agents, future AI generation, in-web proposals and background jobs cannot publish, deploy, set credentials, roll back, mark checks or bypass Review. Only an authenticated creator with explicit publish consent may start deployment. If deployment is unavailable, manual editing, saves, recovery, local deterministic builder, Review and ZIP continue unaffected.

Future acceptance is [B18](12-testing-and-acceptance.md#b18--d22-future) in chapter 12; no pass is implied.
