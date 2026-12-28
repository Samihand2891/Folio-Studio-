import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {unzipSync} from 'fflate'
import {client,db} from './client.mjs'

const origin = 'http://127.0.0.1:4321'
const a = await client('A'), b = await client('B')
const sessionA = await (await fetch(origin + '/api/session', {headers: {cookie: 'folio-local=A'}})).json()
const workspaceId = sessionA.workspaceId

async function rawClient(name) {
  const cookie = 'folio-local=' + name
  const session = await fetch(origin + '/api/session', {headers: {cookie}})
  assert.equal(session.status, 200)
  const {csrf} = await session.json()
  return (method, path, body) => {
    const headers = {origin, cookie, 'X-Folio-CSRF': csrf}
    if (body !== undefined) headers['content-type'] = 'application/json'
    return fetch(origin + '/api' + path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body)
    })
  }
}
const rawA = await rawClient('A'), rawB = await rawClient('B')

const markers = ['DRAFT_REVIEW_MARKER', 'SAMPLE_REVIEW_MARKER', 'PRIVATE_REVIEW_MARKER']
function noMarkers(text, label) {
  for (const marker of markers) assert(!text.includes(marker), `${label} leaked ${marker}`)
  assert(!text.includes('draft-only'), `${label} leaked draft-only`)
}

async function denied(promise, label) {
  const {status, result} = await promise
  assert.ok(status === 403 || status === 404, `${label}: expected 403/404, got ${status} ${JSON.stringify(result)}`)
}

async function readJsonError(response, label) {
  assert.ok(response.status >= 400 && response.status < 500, `${label}: expected 4xx, got ${response.status}`)
  assert.match(response.headers.get('content-type') ?? '', /^application\/json(?:;|$)/, `${label}: expected JSON error`)
  const text = await response.text()
  noMarkers(text, label)
  assert(!text.startsWith('PK'), `${label}: returned partial ZIP bytes`)
  let payload
  try { payload = JSON.parse(text) } catch { assert.fail(`${label}: response was not JSON`) }
  assert.equal(typeof payload.error?.code, 'string', `${label}: missing structured error code`)
  return payload
}

// Reuse the T12 fixture using deterministic project and image inputs. Each run
// saves a new revision from the current head and creates a fresh review so old
// reviews do not interfere with repeated runs.
const {projectId} = await a('POST', '/projects', {
  title: 'Review fixture', mutationId: '05286344-b4ba-4928-8757-fb6d64219e88'
})
const p = '/projects/' + projectId
const {revisionId, document: d} = await a('GET', p)

const image = await sharp({create: {width: 96, height: 64, channels: 3, background: '#8c91d6'}}).png().toBuffer()
const {assetId, asset: existing} = await a('POST', '/assets', {
  mutationId: crypto.randomUUID(), purpose: 'display', type: 'image/png', extension: 'png',
  bytes: image.length, digest: createHash('sha256').update(image).digest('hex')
})
let asset = existing
if (!asset) {
  await a('PUT', '/assets/' + assetId + '/parts/0', image)
  ;({asset} = await a('POST', '/assets/' + assetId + '/complete', {mutationId: crypto.randomUUID()}))
}
d.assets = {[assetId]: asset}
const home = d.site.homeId
d.site.pageIds = [home, 'work', 'draft']
d.site.navigation = d.site.pageIds
d.pages[home].sections = ['intro']
d.pages.work = {id: 'work', name: 'Work', slug: 'work', state: 'included', sections: []}
d.pages.draft = {id: 'draft', name: 'DRAFT_REVIEW_MARKER', slug: 'draft-only', state: 'draft', sections: []}
d.nodes = {
  intro: {id: 'intro', kind: 'section', state: 'included', children: ['button', 'sample', 'portrait'], layout: {}},
  button: {id: 'button', kind: 'link', state: 'included', children: [], layout: {}, text: 'See work', link: {kind: 'page', pageId: 'work'}},
  portrait: {id: 'portrait', kind: 'image', assetId, state: 'included', children: [], layout: {}},
  sample: {id: 'sample', kind: 'heading', state: 'sample', children: [], layout: {}, text: 'SAMPLE_REVIEW_MARKER'}
}
d.private = {[home]: {notes: 'PRIVATE_REVIEW_MARKER'}}
const {revisionId: head} = await a('PUT', p + '/revisions', {
  baseRevisionId: revisionId, mutationId: crypto.randomUUID(), document: d
})

const review = await a('POST', p + '/reviews', {revisionId: head, mutationId: crypto.randomUUID()})
assert.equal(review.ready, false)
assert.deepEqual(review.routes.map(r => r.file), ['index.html', 'work/index.html'])
noMarkers(JSON.stringify(review), 'review JSON')
const reviewPath = p + '/reviews/' + review.reviewId
const check = (device, status) => a('POST', reviewPath + '/checks', {digest: review.digest, device, status})

const itemPath = id => '/projects/' + projectId + '/exports/' + id
const downloadPath = id => itemPath(id) + '?download=1'
const exportBody = (mutationId = crypto.randomUUID()) => ({
  type: 'website', revisionId: head, reviewId: review.reviewId, mutationId
})

function assertJob(job, allowed, label = 'export') {
  assert.ok(job && typeof job === 'object', label + ' is an object')
  assert.match(job.id, /^[a-f0-9-]{36}$/)
  assert.equal(job.kind, 'website')
  assert.equal(typeof job.filename, 'string')
  assert.match(job.filename, /^[^/\\]+\.zip$/)
  assert.ok(allowed.includes(job.status), `${label} status ${job.status}`)
  assert.equal(job.revisionId, head)
  assert.equal(job.reviewId, review.reviewId)
  assert.equal(typeof job.createdAt, 'number')
  assert.equal(typeof job.expiresAt, 'number')
  assert.ok(job.expiresAt > job.createdAt)
  assert.ok(job.preparedAt === null || typeof job.preparedAt === 'number')
  assert.equal(typeof job.progress?.completed, 'number')
  assert.equal(typeof job.progress?.total, 'number')
  assert.ok(job.progress.total > 0)
  assert.ok(job.progress.completed >= 0 && job.progress.completed <= job.progress.total)
  assert.ok(job.download === null || typeof job.download === 'string')
  noMarkers(JSON.stringify(job), label + ' JSON')
}

const blocked = async (label, body = exportBody()) => {
  const result = await a('POST', p + '/exports', body, 409)
  assert.equal(typeof result.error?.code, 'string', label + ': expected structured error')
  noMarkers(JSON.stringify(result), label + ' JSON')
  return result
}

// Missing and failed checks must not reserve an export or expose bytes.
await blocked('missing both checks')
assert.equal((await check('desktop', 'pass')).ready, false)
await blocked('missing phone check')
assert.equal((await check('phone', 'fail')).ready, false)
await blocked('failed phone check')
assert.equal((await check('phone', 'pass')).ready, true)

const invalid = await a('POST', p + '/exports', {
  type: 'backup', revisionId: head, reviewId: review.reviewId, mutationId: crypto.randomUUID()
}, 422)
assert.equal(invalid.error?.code, 'export-input')
noMarkers(JSON.stringify(invalid), 'invalid export JSON')

const request = exportBody()
const job = await a('POST', p + '/exports', request, 202)
assertJob(job, ['preparing', 'ready'], 'new export')
const id = job.id

// A download requested before ready must either be a complete valid ZIP or a
// structured JSON refusal; never partial archive bytes.
const early = await rawA('GET', downloadPath(id))
if (early.status === 200) {
  assert.match(early.headers.get('content-type') ?? '', /^application\/zip(?:;|$)/)
  const bytes = new Uint8Array(await early.arrayBuffer())
  assert.doesNotThrow(() => unzipSync(bytes), 'early download was not a complete ZIP')
} else {
  await readJsonError(early, 'early download')
}

const replay = await a('POST', p + '/exports', request, 200)
assert.equal(replay.id, id)
assert.equal(replay.kind, 'website')
assert.equal(replay.revisionId, head)
assert.equal(replay.reviewId, review.reviewId)
assert.equal(replay.filename, job.filename)
noMarkers(JSON.stringify(replay), 'export replay JSON')
const replayMismatch = await a('POST', p + '/exports', {
  ...request, revisionId: crypto.randomUUID()
}, 409)
assert.equal(replayMismatch.error?.code, 'replay')

let status
const deadline = Date.now() + 8000
for (;;) {
  status = await a('GET', itemPath(id))
  assertJob(status, ['preparing', 'ready'], 'export status')
  if (status.status === 'ready') break
  assert.equal(status.status, 'preparing', 'export stopped before ready: ' + JSON.stringify(status))
  assert.equal(status.download, null)
  if (Date.now() > deadline) assert.fail('export did not become ready: ' + JSON.stringify(status))
  await new Promise(resolve => setTimeout(resolve, 100))
}
assert.equal(status.id, id)
assert.equal(status.kind, 'website')
assert.equal(status.filename, job.filename)
assert.equal(status.revisionId, head)
assert.equal(status.reviewId, review.reviewId)
assert.equal(typeof status.preparedAt, 'number')
assert.ok(status.preparedAt >= status.createdAt)
assert.equal(status.progress.completed, status.progress.total)
assert.equal(status.download, '/api' + downloadPath(id))
noMarkers(JSON.stringify(status), 'ready export JSON')

const download = await rawA('GET', downloadPath(id))
assert.equal(download.status, 200)
assert.match(download.headers.get('content-type') ?? '', /^application\/zip(?:;|$)/)
assert.equal(download.headers.get('cache-control'), 'private, no-store')
const disposition = download.headers.get('content-disposition') ?? ''
assert.match(disposition, /^attachment;\s*filename="[^"]+\.zip"$/)
assert.equal(disposition.match(/filename="([^"]+)"/)?.[1], status.filename)
noMarkers(disposition, 'download disposition')
const zipBytes = new Uint8Array(await download.arrayBuffer())
assert.ok(zipBytes.length > 0)
const files = unzipSync(zipBytes)

const mediaFile = `assets/${assetId.toLowerCase()}.webp`
const expectedFiles = [
  'index.html', 'work/index.html', 'assets/site.css', 'assets/site.js', mediaFile
].sort()
assert.deepEqual(Object.keys(files).sort(), expectedFiles)
for (const [path, bytes] of Object.entries(files)) {
  assert(!path.includes('draft'), 'archive contains draft path ' + path)
  const raw = Buffer.from(bytes)
  for (const marker of markers) assert(!raw.includes(marker), `${path} leaked ${marker}`)
  assert(!raw.toString('utf8').includes('draft-only'), `${path} leaked draft-only`)
}
const text = path => new TextDecoder().decode(files[path])
const index = text('index.html'), work = text('work/index.html')
const css = text('assets/site.css'), js = text('assets/site.js')
assert.match(index, /work\/index\.html/)
assert.match(index, /assets\/site\.css/)
assert.match(index, /assets\/site\.js/)
assert.ok(index.includes(mediaFile), 'index.html does not reference display image')
assert.match(work, /\.\.\/index\.html/)
assert.ok(css.includes('.folio-site'), 'styles missing')
assert.ok(js.includes('folio-menu'), 'visitor script missing')
const webp = files[mediaFile]
assert.ok(webp.length > 12, 'display image is empty')
assert.equal(Buffer.from(webp.subarray(0, 4)).toString('ascii'), 'RIFF')
assert.equal(Buffer.from(webp.subarray(8, 12)).toString('ascii'), 'WEBP')

// Insert a preparing job with no background worker to exercise cancellation
// and pin removal deterministically.
const manualId = crypto.randomUUID(), now = Date.now()
db(`INSERT INTO website_exports(workspace_id,project_id,review_id,revision_id,id,actor,mutation_id,kind,filename,status,files_total,files_done,created_at,expires_at)
 VALUES ('${workspaceId}','${projectId}','${review.reviewId}','${head}','${manualId}','A','${crypto.randomUUID()}','website','cancel-test.zip','preparing',0,0,${now},${now + 86400000});
 INSERT OR IGNORE INTO resource_pins SELECT workspace_id,project_id,revision_id,'export','${manualId}',expires_at
 FROM website_exports WHERE workspace_id='${workspaceId}' AND project_id='${projectId}' AND id='${manualId}';`)
const manualDelete = await rawA('DELETE', itemPath(manualId))
assert.equal(manualDelete.status, 200)
const manualCancelled = await manualDelete.json()
assert.equal(manualCancelled.status, 'cancelled')
assert.equal(manualCancelled.download, null)
const manualAgain = await rawA('DELETE', itemPath(manualId))
assert.equal(manualAgain.status, 200)
assert.equal((await manualAgain.json()).status, 'cancelled')
const manualStatus = await a('GET', itemPath(manualId))
assert.equal(manualStatus.status, 'cancelled')
await readJsonError(await rawA('GET', downloadPath(manualId)), 'manual cancelled download')

// The staged body disappears when the 24-hour window has elapsed.
db(`UPDATE website_exports SET expires_at=${Date.now() - 1000}
 WHERE workspace_id='${workspaceId}' AND project_id='${projectId}' AND id='${id}';`)
const expired = await a('GET', itemPath(id))
assert.equal(expired.status, 'expired')
assert.equal(expired.download, null)
await readJsonError(await rawA('GET', downloadPath(id)), 'expired download')
const replayExpired = await a('POST', p + '/exports', request, 200)
assert.equal(replayExpired.id, id)
assert.equal(replayExpired.status, 'expired')
assert.equal(replayExpired.download, null)

// A missing/invalid display asset fails the background package without leaving
// a partial archive, and an identical mutation still resolves to that failed job.
db(`UPDATE assets SET state='expired' WHERE workspace_id='${workspaceId}' AND id='${assetId}';`)
try {
  const brokenRequest = exportBody()
  const brokenJob = await a('POST', p + '/exports', brokenRequest, 202)
  let broken = brokenJob
  const failDeadline = Date.now() + 8000
  while (broken.status === 'preparing' && Date.now() < failDeadline) {
    await new Promise(resolve => setTimeout(resolve, 100))
    broken = await a('GET', itemPath(broken.id))
  }
  assert.equal(broken.status, 'failed', JSON.stringify(broken))
  assert.equal(broken.download, null)
  assert.ok(broken.progress.completed <= broken.progress.total)
  await readJsonError(await rawA('GET', downloadPath(broken.id)), 'failed download')
  const replayBroken = await a('POST', p + '/exports', brokenRequest, 200)
  assert.equal(replayBroken.id, brokenJob.id)
  assert.equal(replayBroken.status, 'failed')
  assert.equal(replayBroken.download, null)
} finally {
  db(`UPDATE assets SET state='ready' WHERE workspace_id='${workspaceId}' AND id='${assetId}';`)
}

// Another actor cannot read the job, create an export, or download the ZIP.
await denied(b('GET', itemPath(id), undefined, null), 'foreign status')
await denied(b('POST', p + '/exports', exportBody(), null), 'foreign export')
const foreignDownload = await rawB('GET', downloadPath(id))
assert.ok(foreignDownload.status === 403 || foreignDownload.status === 404, 'foreign download returned ' + foreignDownload.status)
await readJsonError(foreignDownload, 'foreign download')
const missing = await rawA('GET', itemPath(crypto.randomUUID()))
await readJsonError(missing, 'missing export status')

// Cancelling can race with fast background packaging, so accept either an
// already-finished job (409) or a cancelled job. When cancellation wins, the
// job is idempotently cancelled and cannot be downloaded as a ZIP.
const cancelRequest = exportBody()
const cancelJob = await a('POST', p + '/exports', cancelRequest, 202)
assertJob(cancelJob, ['preparing', 'ready'], 'cancel export')
const cancelRes = await rawA('DELETE', itemPath(cancelJob.id))
const cancelText = await cancelRes.text()
noMarkers(cancelText, 'cancel response')
let cancelPayload
try { cancelPayload = JSON.parse(cancelText) } catch { assert.fail('cancel did not return JSON') }
assert.ok(cancelRes.status === 200 || cancelRes.status === 409,
  `cancel returned ${cancelRes.status} ${cancelText}`)
if (cancelRes.status === 200) {
  assert.equal(cancelPayload.id, cancelJob.id)
  assert.equal(cancelPayload.status, 'cancelled')
  const again = await rawA('DELETE', itemPath(cancelJob.id))
  assert.equal(again.status, 200)
  const againPayload = await again.json()
  assert.equal(againPayload.id, cancelJob.id)
  assert.equal(againPayload.status, 'cancelled')
  const cancelled = await a('GET', itemPath(cancelJob.id))
  assert.equal(cancelled.id, cancelJob.id)
  assert.equal(cancelled.status, 'cancelled')
  assert.equal(cancelled.download, null)
  const refused = await rawA('GET', downloadPath(cancelJob.id))
  await readJsonError(refused, 'cancelled download')
} else {
  assert.equal(typeof cancelPayload.error?.code, 'string')
  const finished = await a('GET', itemPath(cancelJob.id))
  assert.ok(['ready', 'failed', 'expired'].includes(finished.status),
    'cancel rejected while job was ' + finished.status)
}

// Two preparing jobs within the two-minute window reject a third reservation.
const busyIds = [crypto.randomUUID(), crypto.randomUUID()], busyNow = Date.now()
db(`INSERT INTO website_exports(workspace_id,project_id,review_id,revision_id,id,actor,mutation_id,kind,filename,status,files_total,files_done,created_at,expires_at) VALUES
 ('${workspaceId}','${projectId}','${review.reviewId}','${head}','${busyIds[0]}','A','${crypto.randomUUID()}','website','busy.zip','preparing',0,0,${busyNow},${busyNow + 86400000}),
 ('${workspaceId}','${projectId}','${review.reviewId}','${head}','${busyIds[1]}','A','${crypto.randomUUID()}','website','busy.zip','preparing',0,0,${busyNow},${busyNow + 86400000});`)
try {
  const busy = await a('POST', p + '/exports', exportBody(), 429)
  assert.equal(busy.error?.code, 'busy')
  assert.equal(busy.error?.retry, true)
} finally {
  db(`DELETE FROM website_exports WHERE workspace_id='${workspaceId}' AND project_id='${projectId}'
    AND id IN ('${busyIds[0]}','${busyIds[1]}');`)
}

// A revoked owner cannot see status or download bytes, and restoration keeps
// the already verified archive available.
const revokeJob = await a('POST', p + '/exports', exportBody(), 202)
let revokeReady = revokeJob
const revokeDeadline = Date.now() + 8000
while (revokeReady.status === 'preparing' && Date.now() < revokeDeadline) {
  await new Promise(resolve => setTimeout(resolve, 100))
  revokeReady = await a('GET', itemPath(revokeJob.id))
}
assert.equal(revokeReady.status, 'ready', JSON.stringify(revokeReady))
db(`UPDATE memberships SET active=0 WHERE workspace_id='${workspaceId}' AND issuer='local' AND subject='A';`)
try {
  await readJsonError(await rawA('GET', itemPath(revokeJob.id)), 'revoked status')
  await readJsonError(await rawA('GET', downloadPath(revokeJob.id)), 'revoked download')
  await readJsonError(await rawA('POST', p + '/exports', exportBody()), 'revoked export')
} finally {
  db(`UPDATE memberships SET active=1 WHERE workspace_id='${workspaceId}' AND issuer='local' AND subject='A';`)
}
const restored = await a('GET', itemPath(revokeJob.id))
assert.equal(restored.status, 'ready')
const restoredDownload = await rawA('GET', downloadPath(revokeJob.id))
assert.equal(restoredDownload.status, 200)
const restoredBytes = new Uint8Array(await restoredDownload.arrayBuffer())
assert.doesNotThrow(() => unzipSync(restoredBytes), 'restored download was not a valid ZIP')

// Changing the saved head invalidates the old review for new export attempts.
const changed = {...d, site: {...d.site, title: 'Review fixture updated ' + crypto.randomUUID().slice(0, 8)}}
const {revisionId: afterHead} = await a('PUT', p + '/revisions', {
  baseRevisionId: head, mutationId: crypto.randomUUID(), document: changed
})
const stale = await a('POST', p + '/exports', {
  type: 'website', revisionId: head, reviewId: review.reviewId, mutationId: crypto.randomUUID()
}, 409)
assert.equal(stale.error.code, 'review-stale')
noMarkers(JSON.stringify(stale), 'stale export JSON')
const staleHead = await a('POST', p + '/exports', {
  type: 'website', revisionId: afterHead, reviewId: review.reviewId, mutationId: crypto.randomUUID()
}, 409)
assert.equal(typeof staleHead.error?.code, 'string')
noMarkers(JSON.stringify(staleHead), 'stale head export JSON')

console.log('Export readiness, replay, ZIP contents, private filtering, isolation, cancellation and stale review passed')
