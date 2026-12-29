# 11 · Security, privacy and operating costs

**Inherited** — Protect every draft, keep reference material private and control paid usage. **Proposed** — The controls, thresholds and workload below describe a small invited cohort. Verify them before real users or paid deployment. No plan has been purchased or configured by writing this document.

## SEC-01 · Who can do what

| Actor | Allowed | Must fail |
| --- | --- | --- |
| Visitor | Read explicitly published material when hosting is enabled, or browse an independently hosted copy | Fetch a draft, staged artifact, private asset, prior release or author API |
| Invited creator | Edit one private workspace, review and download their own designs and use enabled release controls | Read another workspace's data by changing a request ID or replaying a link |
| Beta operator | Invite or suspend, inspect aggregate usage, diagnose with request IDs, disable features or remove a hosted release | Browse designs as a routine support tool or impersonate a creator |
| Background task | Perform its named job on eligible records with bounded credentials | Publish, change a draft, or send attachments to an AI provider |

Use [verified Access identity](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) and an [explicit admission policy](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/). Follow [ARC-02](10-architecture.md#arc-02--identity-and-route-isolation). Enforce ownership on every object and nested dependency, including queued work, export downloads and caches. Invalidate active access on suspension and check again before committing. Use exact origin checks, anti-forgery protection on writes, secure host-scoped sessions and no cross-origin credential sharing. See [authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) and [request forgery prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

## SEC-02 · Content and export boundary

- Accept untrusted input only through allowlisted fields and typed commands. Escape text for its output context. Sanitize supported formatting. Disable user scripts, embedded frames, custom CSS, executable URLs, raw HTML and automatic remote imports. Render reviewed previews without creator-controlled code on the studio origin. Host studio code under a restrictive Content Security Policy and disallow framing by other origins.
- Apply [file upload controls](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html). Verify extension, actual format, dimensions, decoding, byte count, digest and ownership. Support static PNG, JPEG and WebP. Strip private image metadata from public derivatives after applying orientation. Treat supplied code and SVG as inert reference text only where supported. Reject them as display media. Trusted built-in art is a reviewed application asset.
- Stream imports. Check bounds before allocation and throughout parsing. Reject absolute, parent-relative, symlink, device, duplicate or case-colliding paths after normalization. Reject encrypted or nested archives. Disallow arbitrary object construction in front matter. Never fetch linked URLs to validate an import. No automatic checkout or execution of theme files.
- Only explicit public fields and approved display media can enter reviewed website output. Do not include editor state, original filenames with identifying details, source maps, unselected fields, access tokens or private attachments. A hidden field must be absent from delivered bytes. Recheck downloaded archives recursively with synthetic private markers. Separate creator source downloads and private backups visually and technically.

## SEC-03 · Resource limits to test

| Budget | Initial proposal | On excess |
| --- | --- | --- |
| Workspace | Five designs, 30 hand-authored pages per design, 250 MiB unique uploaded media per workspace including retained images | Show usage and pins, allow private backup and cleanup, retain existing saves |
| Document | 2 MiB UTF-8 excluding binaries, 2,000 placed nodes and depth 16, 250 articles per design | Identify the affected collection and offer splitting before a rejected command |
| Image | 10 MiB each, at most 20 million decoded pixels | Offer a smaller local copy and leave the previous frame intact |
| Import | 100 MiB per JSON or ZIP, 100 MiB expanded per archive, 1,000 files | Reject before mutation. Offer segmented media for large backups per [PUB-05](09-publishing-and-export.md) |
| Stored data | 1 GiB per workspace including retained documents, raw imports, artifacts and media | Reserve space before uploads, prompt at 80%, preserve a recovery download and deletion path |
| Traffic | 60 draft commits per minute per creator, 5 concurrent upload parts and 2 simultaneous exports per workspace | Queue locally where possible. Otherwise return retry timing, keep unsent work and protect core saves |
| AI | Disabled until configured. See [AI-04](07-ai-assistant.md#ai-04--service-limits-and-operating-cost) for independent bounds | Stop model calls, keep manual editing available |

Measure real drafts before adopting limits. Test maximum dimensions on Workers without allocating a full decoded buffer alongside another large payload. Reduce limits or change the validation path if memory or CPU cannot be bounded. Validate the manifest and files of a segmented recovery set individually and enforce the aggregate workspace quota. Stream downloads so a full workspace can still be backed up.

## SEC-04 · Retention and response

Use the [revision policy](08-data-and-sync.md) and [release history](09-publishing-and-export.md). Expire staged downloads within 24 hours. Retain minimal operational logs for a proposed 14 days, using opaque request ID, operation, status, latency and size. Never log cookies, keys, Markdown, prompts, full URLs with parameters, filenames or upload bodies. Keep a separate scoped audit trail for access changes, deletion and release transitions.

Offer a private backup before closing a workspace. Require fresh verification and explicit confirmation. Revoke access, disable jobs and public delivery immediately. Schedule the deletion of controlled data including pins, artifacts and references within 30 days. Confirm provider backup expiry separately before promising permanent erasure. Clear device caches at the next verified opportunity. Explain that disconnected devices, third-party hosts and downloaded copies remain outside Folio's control.

Provide a report channel. On suspected exposure, suspend affected output, preserve minimal evidence, invalidate relevant sessions, check workspace scope, inform affected creators as appropriate and test the repair before resuming. On cost spikes disable optional jobs and website exports before throttling ordinary saves. Never silently discard pending edits.

## COST-01 · Provisional project budget

USD rates checked **26 December 2026** against each linked provider. Rates are verified for the listed plans. Workload and totals are estimates. Assume a dedicated account, owner-provided domain and no paid sign-in provider. Recheck current rates, eligibility, existing consumption and payment requirements before deployment.

| Capability and service | Choice | Expected monthly workload | Setup | Monthly estimate | Included threshold or trigger and source |
| --- | --- | --- | --- | --- | --- |
| Astro studio and API on Workers Paid Standard | Inherited target | 6,000 dynamic requests at 10 ms CPU each, plus static assets | $0 assumed | $5 minimum | [Workers](https://developers.cloudflare.com/workers/platform/pricing/) includes 10M requests and 30M CPU ms. Additional $0.30/M requests and $0.02/M CPU ms. |
| D1 metadata | Inherited | 120k rows read, 24k written, under 1 GB | $0 assumed | $0 extra | [D1](https://developers.cloudflare.com/d1/platform/pricing/) includes 25B reads, 50M writes and 5 GB. Account for index writes. |
| R2 Standard, including retained versions and staged archives | Inherited | 0.9 GB-month, 2.4k Class A, 24k Class B | $0 assumed | $0 extra | [R2](https://developers.cloudflare.com/r2/pricing/) includes 10 GB-month, 1M Class A and 10M Class B. Check storage rate transition and rounded billing units. |
| Access Free for private testers | Suggested | 3 creator identities plus operator if distinct | $0 assumed | $0 | [Zero Trust](https://www.cloudflare.com/plans/zero-trust-services/) targets teams under 50. Revisit eligibility before expanding or opening signup. |
| Local builds, manual invitations and basic logs | Suggested | Operator-built deployments and minimal included telemetry | $0 assumed | $0 extra assumed | Check [Workers](https://developers.cloudflare.com/workers/platform/pricing/) usage, retention and deployment quotas. No paid CI, messaging or monitoring assumed. |
| DeepSeek Flash | Optional, off for core estimate | 60 calls at peak rates in a future test | Top-up unknown | $0 off or $0.09 trial | [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing/) at $0.30/M uncached input and $1.20/M output. Proposed $2 shared monthly cap. |

**Known incremental setup estimate $0. Fixed monthly estimate $5. Expected variable use $0 with AI off, $0.09 for a hypothetical later AI trial of the same size.** The planning case uses three active creators at about $1.67 each. One operator also has access. Usage is modeled over a whole month, beyond a single guided session. No annual purchase assumed. A new domain at an unknown annual price D adds D upfront and D/12 monthly equivalent, counted once. Taxes, currency conversion, extra identity fees, paid builds, top-ups, overages, labor and the creator's independent hosting are excluded. The original $7 target includes a proposed AI allowance and cannot cap provider invoices.

## COST-02 · Reproducible scenarios

Assume 20 editing sessions per creator per month. Each generates 100 dynamic requests including 30 saves and one export. Model 20 rows read, four rows written including indexes, 0.4 Class A and four Class B operations per request. Allow 0.30 GB-month per creator across media and snapshots. Measure actual compression, pruning and peak storage. Estimate a busy day at 20% of monthly requests. Public Folio traffic and scheduled jobs are zero in the download-only scenario.

| Scenario | Creators | Requests / peak day | CPU ms monthly | R2 GB-month | Base estimate | Optional AI |
| --- | --- | --- | --- | --- | --- | --- |
| Two testers | 2 | 4,000 / 800 | 40,000 | 0.6 | $5 | $0.06 |
| Three testers | 3 | 6,000 / 1,200 | 60,000 | 0.9 | $5 | $0.09 |
| Possible expansion | 10 | 20,000 / 4,000 | 200,000 | 3 | $5 | $0.30 |
| Larger test | 30 | 60,000 / 12,000 | 600,000 | 9 | $5 | $0.90 |

Model one optional text request per session, one call each with 3,000 uncached input tokens including instructions and context, 500 total billed output tokens including any reasoning, no automatic retries, tool calls or discounts. Per call cost is (3,000 × $0.30 + 500 × $1.20) / 1,000,000 = $0.0015. Enforce maximum-cost reservations independently of this average.

Before hosting public sites, add visitor requests and media reads. As an example, 10 sites × 1,000 monthly views × 6 Worker requests adds 60,000 requests and 600,000 CPU ms at this assumption. One daily refresh per site adds 300 refreshes per 30 days. Verify API limits and real object reads first. Set usage alerts, sample the largest import and download, record measured costs after the first cohort and revise this table in place.

## T37 · Studio response policy

Worker responses deny framing, object embedding, base URL changes and referrer disclosure. Only the studio and local picker shells receive fresh per-response script nonces for inline framework initialization. Do not interpolate creator data into shell HTML. Load documents via the authenticated API. Allow same-origin modules, inline editor styles, local image previews and private media. Deny remote image loads and unapproved scripts. Development allows loopback hot reload. Recheck script violations in Chromium and verify the built Worker denies fixture cookies.

## T08 local validation

Use the [Images binding](https://developers.cloudflare.com/images/transform-images/bindings/) offline through the Worker simulator to decode, orient and re-encode a static image. Verify a clean WebP chunk allowlist and corrected dimensions before marking display media ready. Keep original bytes private. Test real binding availability, image transformation allowances, billing and output compatibility at the authorized staging gate before admitting testers. The earlier budget has no allowance for paid image transformations. Local checks do not validate production charges.

## T13 local validation

Website export archives are capped at 1,000 entries and 300 MiB, use private workspace/project/export keys, and reject traversal, case-colliding paths and reserved device names before R2 write. Packaging streams bounded entries through the Worker without buffering the whole archive, verifies each source digest and the staged object's size and SHA-256, and serves bytes only to an active owner after reopening; membership is rechecked before streaming. Two recent preparing jobs per workspace return `429 busy`, and DELETE only removes staged bytes when it actually wins the preparing→cancelled transition. Expired bodies and revision pins are removed lazily on export route use, with a 24-hour job window. Local Worker checks cover rate limiting and membership revocation, but do not prove real Cloudflare `waitUntil` timing, R2 limits or production storage costs; T15 and T30 own those checks.

**T28 · Local v2 recovery · 2026-12-29**

Authorize the source revision and each destination import separately. Require consent for private notes and references, strip excluded references from the file set and verify original size, type, dimensions and digest before attaching. Allow three active staging sessions per workspace. The inline transfer switches to segmentation above 96 MiB encoded including the manifest or over 100 originals. Enforce the aggregate media allowance across parts. Treat interrupted streams as incomplete and keep the creator’s recovery source.

**T30 · Local workspace operations · 2026-12-29**

Request a five-minute challenge and require explicit confirmation. Hosted confirmation requires a different signed assertion with auth_time after challenge creation. Reject missing auth_time and issuance time alone. Only disposable C/R fixtures may use synthetic HTTP closure. Atomically revoke membership, cancel staged jobs and record opaque audit metadata. After 30 days, remove scoped private objects in bounded pages, remove dependent rows and anonymize membership and closure identity. Retain opaque audit records. Provider backups, disconnected devices and downloaded copies remain outside this operation.
