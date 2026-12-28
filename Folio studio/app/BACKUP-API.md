# Local M1 recovery API · T28/T30

All calls require the existing verified session and write headers (Origin and X-Folio-CSRF). No review is required. These APIs do not publish or overwrite a design.

## Backup

POST `/api/projects/:projectId/backup` with `{revisionId, includePrivate:boolean, segmented:boolean, key?:"asset-1"}` returns a private JSON attachment. The revision must be retained and owned. Portable envelope: `{version:2,kind:"folio-backup",document,segmented,complete,missing:[],omitted:[],files:{[portableAssetId]:base64}}`. All asset IDs become asset-1, asset-2, etc. No workspace or storage IDs transfer. Private exclusion removes notes/references and reports omissions. `complete` is false when private material was omitted.

Inline originals are limited to 96 MiB encoded and 100 files; larger sets return 413 `segmented`. With segmented true, the manifest contains empty files and the complete asset descriptors. Download each asset separately with the same options plus key; treat manifest and media as one set. Each binary is at most 10 MiB; a segmented set has at most 1,000 files and 250 MiB originals, subject to destination capacity. Never publish these files.

## Import

The client parses the envelope locally and sends only `{version:2,kind:"folio-backup",document,mutationId,includePrivate}` to POST `/api/imports`. Do not send envelope files, complete, missing or omitted fields to this endpoint. It accepts a v2 manifest up to 2 MiB plus envelope overhead, validates the graph, and stages it privately for 24 hours. Explicit includePrivate true is mandatory when private material exists. Three staged imports per workspace. Reuse the identical mutation ID on uncertain delivery; changed input returns 409 replay.

Response/GET `/api/imports/:id`: `{id,title,pages,records,privateItems,bytes,missing:["asset-1"],expiresAt}`. Missing lists file keys without verified media. PUT `/api/imports/:id/files/:key` with application/octet-stream and the original bytes; each file must match type, dimensions, size and SHA-256. Identical retry is safe. It uses normal media quotas and returns inspection again.

POST `/api/imports/:id/confirm` with `{mutationId:UUID}` requires all files and returns `{projectId,revisionId}`. Repeating confirmation, even with another UUID or after expiry, returns the same new design. No partial project is visible. GET inspection after completion returns 409 expired; the confirmation receipt remains available. DELETE `/api/imports/:id` cancels staging idempotently, releases import pins and removes staged manifest bytes; it cannot cancel a committed design. Expired/cancelled import mutations remain tombstones and cannot silently restart. Keep original files until confirmation succeeds.

Errors use the shared `{error:{code,message,path?,retry}}` envelope: 404 inaccessible, 409 incomplete/expired/replay, 413 size/segmented, 422 backup/private/image, 429 capacity/limit/busy. A stream interrupted by loss of access or missing bytes is an incomplete download and must never authorize discarding device recovery.
