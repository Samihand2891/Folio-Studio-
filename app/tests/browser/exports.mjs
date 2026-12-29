import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createServer} from 'node:http'
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs'
import {dirname, extname, join, resolve, sep} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {unzipSync} from 'fflate'
import {launch} from './helpers.mjs'
import {client} from '../workers/client.mjs'

const ORIGIN = 'http://127.0.0.1:4321'
const TITLE = 'Export browser fixture'
const CREATE_MUTATION = '8c4c2d48-4c0d-4c91-9f5c-8d7c2e1d2a11'
const PRIVATE_MARKER = 'EXPORT_BROWSER_PRIVATE_MARKER'
const DRAFT_MARKER = 'EXPORT_BROWSER_DRAFT_MARKER'
const evidence = name => fileURLToPath(new URL('../../evidence/' + name, import.meta.url))

try {
  const ping = await fetch(ORIGIN, {redirect: 'manual'})
  assert.ok(ping.status >= 200 && ping.status < 500, 'Local dev server returned ' + ping.status)
} catch (error) {
  console.error('Local dev server at ' + ORIGIN + ' is unavailable. Start it before running this acceptance check.')
  console.error(error?.message || String(error))
  process.exit(1)
}

// Workspace A is the preferred owner. The local dev database can fill its five
// design slots after running older tickets' tests, so reuse the dedicated
// fixture or fall back to the other local account without altering fixtures.
const clients = {A: await client('A'), B: await client('B')}
let account = null
let projectId = null
for (const name of ['A', 'B']) {
  const {projects} = await clients[name]('GET', '/projects')
  const existing = projects.filter(item => item.title === TITLE)
  if (existing.length) {
    account = name
    projectId = existing[0].projectId
    break
  }
}
if (!account) {
  for (const name of ['A', 'B']) {
    const {result, status} = await clients[name]('POST', '/projects', {
      title: TITLE, mutationId: CREATE_MUTATION
    }, null)
    if (status === 200) {
      account = name
      projectId = result.projectId
      break
    }
    if (status === 429 && result?.error?.code === 'limit') {
      console.log('Workspace ' + name + ' is at its five-design limit; checking the other local account')
      continue
    }
    assert.fail('Create project in ' + name + ' failed ' + status + ': ' + JSON.stringify(result))
  }
}
assert.ok(account && projectId, 'Could not create the dedicated export fixture in either local account')
console.log('Using workspace ' + account + ' fixture project ' + projectId)
const a = clients[account]
const cookie = 'folio-local=' + account
const projectPath = '/projects/' + projectId

const {revisionId, document: current} = await a('GET', projectPath)
const home = current.site.homeId
const image = await sharp({
  create: {width: 320, height: 200, channels: 3, background: '#8c91d6'}
}).png().toBuffer()
const {assetId, asset: existingAsset} = await a('POST', '/assets', {
  mutationId: '8c4c2d48-4c0d-4c91-9f5c-8d7c2e1d2a12',
  purpose: 'display',
  type: 'image/png',
  extension: 'png',
  bytes: image.length,
  digest: createHash('sha256').update(image).digest('hex')
})
let asset = existingAsset
if (!asset) {
  await a('PUT', '/assets/' + assetId + '/parts/0', image)
  ;({asset} = await a('POST', '/assets/' + assetId + '/complete', {mutationId: crypto.randomUUID()}))
}
assert.ok(asset && asset.width > 0 && asset.height > 0, 'Uploaded image has a display descriptor')

const doc = {
  version: 2,
  site: {
    title: TITLE,
    homeId: home,
    pageIds: [home, 'work', 'draft'],
    navigation: [home, 'work'],
    theme: {}
  },
  pages: {
    [home]: {id: home, name: 'Home', slug: 'home', state: 'included', sections: ['homeSection']},
    work: {id: 'work', name: 'Work', slug: 'work', state: 'included', sections: ['workSection']},
    draft: {id: 'draft', name: 'Draft ' + DRAFT_MARKER, slug: 'draft-only', state: 'draft', sections: ['draftSection']}
  },
  nodes: {
    homeSection: {
      id: 'homeSection', kind: 'section', state: 'included',
      children: ['homeHeading', 'homeIntro', 'homeImage', 'homeWorkLink', 'homeAnchorLink', 'homeDraftHeading', 'homeSampleHeading'],
      layout: {}
    },
    homeHeading: {id: 'homeHeading', kind: 'heading', state: 'included', children: [], layout: {}, text: 'Export browser home'},
    homeIntro: {
      id: 'homeIntro', kind: 'text', state: 'included', children: [], layout: {},
      text: 'A portable website exported from the local studio.'
    },
    homeImage: {
      id: 'homeImage', kind: 'image', state: 'included', children: [],
      layout: {width: 320, height: 200}, assetId, alt: 'Export browser sample image'
    },
    homeWorkLink: {
      id: 'homeWorkLink', kind: 'link', state: 'included', children: [], layout: {},
      text: 'See work', link: {kind: 'page', pageId: 'work'}
    },
    homeAnchorLink: {
      id: 'homeAnchorLink', kind: 'link', state: 'included', children: [], layout: {},
      text: 'Jump to projects', link: {kind: 'page', pageId: 'work', sectionId: 'workSection'}
    },
    homeDraftHeading: {
      id: 'homeDraftHeading', kind: 'heading', state: 'draft', children: [], layout: {},
      text: 'Draft heading ' + DRAFT_MARKER
    },
    homeSampleHeading: {
      id: 'homeSampleHeading', kind: 'heading', state: 'sample', children: [], layout: {},
      text: 'Sample heading ' + DRAFT_MARKER
    },
    draftSection: {
      id: 'draftSection', kind: 'section', state: 'included',
      children: ['draftPageHeading'], layout: {}
    },
    draftPageHeading: {
      id: 'draftPageHeading', kind: 'heading', state: 'included', children: [], layout: {},
      text: 'Draft page ' + DRAFT_MARKER
    },
    workSection: {
      id: 'workSection', kind: 'section', state: 'included', anchor: 'projects',
      children: ['workHeading', 'workText', 'workHomeLink'], layout: {}, text: 'Work projects'
    },
    workHeading: {id: 'workHeading', kind: 'heading', state: 'included', children: [], layout: {}, text: 'Recent work'},
    workText: {
      id: 'workText', kind: 'text', state: 'included', children: [], layout: {},
      text: 'A second page linked back to home.'
    },
    workHomeLink: {
      id: 'workHomeLink', kind: 'link', state: 'included', children: [], layout: {},
      text: 'Back home', link: {kind: 'page', pageId: home}
    }
  },
  records: {},
  assets: {[assetId]: asset},
  private: {
    [home]: {notes: 'Private home notes ' + PRIVATE_MARKER},
    work: {notes: 'Private work notes ' + PRIVATE_MARKER}
  }
}

const {revisionId: newHead} = await a('PUT', projectPath + '/revisions', {
  baseRevisionId: revisionId,
  mutationId: crypto.randomUUID(),
  document: doc
})
const review = await a('POST', projectPath + '/reviews', {
  revisionId: newHead, mutationId: crypto.randomUUID()
})
assert.deepEqual(review.routes.map(route => route.file), ['index.html', 'work/index.html'])
assert.equal(review.ready, false)
assert(!JSON.stringify(review).includes(PRIVATE_MARKER))
assert(!JSON.stringify(review).includes(DRAFT_MARKER))
const checkPath = projectPath + '/reviews/' + review.reviewId + '/checks'
await a('POST', checkPath, {digest: review.digest, device: 'desktop', status: 'pass'})
const checked = await a('POST', checkPath, {digest: review.digest, device: 'phone', status: 'pass'})
assert.equal(checked.ready, true, 'Review must be ready after both device checks')

const created = await a('POST', projectPath + '/exports', {
  type: 'website',
  revisionId: newHead,
  reviewId: review.reviewId,
  mutationId: crypto.randomUUID()
}, 202)
assert.equal(created.kind, 'website')
let job = created
const deadline = Date.now() + 10000
while (job.status !== 'ready') {
  assert.ok(['preparing', 'ready'].includes(job.status), 'Export failed: ' + JSON.stringify(job))
  if (Date.now() > deadline) assert.fail('Export did not become ready within 10s: ' + JSON.stringify(job))
  await new Promise(resolvePromise => setTimeout(resolvePromise, 100))
  job = await a('GET', projectPath + '/exports/' + created.id)
}
assert.equal(job.kind, 'website')
assert.equal(job.revisionId, newHead)
assert.equal(job.reviewId, review.reviewId)
assert.match(job.filename, /^[^/\\]+\.zip$/)
assert.ok(job.progress.total > 0)
assert.equal(job.progress.completed, job.progress.total)
assert.equal(typeof job.download, 'string')
assert.equal(job.status, 'ready')

const download = await fetch(ORIGIN + job.download, {headers: {cookie}})
assert.equal(download.status, 200)
assert.match(download.headers.get('content-type') ?? '', /^application\/zip(?:;|$)/i)
const zipBytes = new Uint8Array(await download.arrayBuffer())
assert.ok(zipBytes.length > 0, 'Downloaded ZIP is empty')
const files = unzipSync(zipBytes)
const names = Object.keys(files)
for (const required of ['index.html', 'work/index.html', 'assets/site.css', 'assets/site.js']) {
  assert.ok(names.includes(required), 'ZIP is missing ' + required)
}
const webps = names.filter(name => /^assets\/[^/]+\.webp$/.test(name))
assert.equal(webps.length, 1, 'Expected exactly one display image in assets/: ' + names.join(', '))
assert.ok(!names.some(name => name.includes('draft')), 'Draft file was exported')
for (const marker of [PRIVATE_MARKER, DRAFT_MARKER]) {
  const needle = Buffer.from(marker)
  for (const [name, bytes] of Object.entries(files)) {
    assert.ok(!Buffer.from(bytes).includes(needle), name + ' leaked ' + marker)
  }
}

const tempBase = existsSync('/tmp/opencode') ? '/tmp/opencode' : tmpdir()
const dir = mkdtempSync(join(tempBase, 'folio-t13-'))
const servers = []
let browser
try {
  for (const [name, bytes] of Object.entries(files)) {
    const target = resolve(dir, name)
    assert.ok(target === dir || target.startsWith(dir + sep), 'Archive path escapes extraction directory: ' + name)
    mkdirSync(dirname(target), {recursive: true})
    writeFileSync(target, bytes)
  }

  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.webp': 'image/webp'
  }
  function serve(root, prefix = '') {
    return new Promise((resolveServer, rejectServer) => {
      const server = createServer((req, res) => {
        try {
          const url = new URL(req.url || '/', 'http://127.0.0.1')
          let pathname
          try { pathname = decodeURIComponent(url.pathname) }
          catch { res.writeHead(400, {'content-type': 'text/plain'}); res.end('Bad request'); return }
          if (prefix) {
            if (!pathname.startsWith(prefix)) {
              res.writeHead(404, {'content-type': 'text/plain'}); res.end('Not found'); return
            }
            pathname = pathname.slice(prefix.length)
          }
          if (!pathname || pathname === '/') pathname = '/index.html'
          if (pathname.endsWith('/')) pathname += 'index.html'
          const file = resolve(root, pathname.replace(/^\/+/, ''))
          if (file !== root && !file.startsWith(root + sep)) {
            res.writeHead(403, {'content-type': 'text/plain'}); res.end('Forbidden'); return
          }
          let info
          try { info = statSync(file) } catch {
            res.writeHead(404, {'content-type': 'text/plain'}); res.end('Not found'); return
          }
          if (!info.isFile()) {
            res.writeHead(404, {'content-type': 'text/plain'}); res.end('Not found'); return
          }
          res.writeHead(200, {
            'content-type': mime[extname(file)] || 'application/octet-stream',
            'content-length': info.size,
            'cache-control': 'no-store'
          })
          res.end(readFileSync(file))
        } catch {
          res.writeHead(500, {'content-type': 'text/plain'}); res.end('Server error')
        }
      })
      server.on('error', rejectServer)
      server.listen(0, '127.0.0.1', () => {
        const {port} = server.address()
        resolveServer({server, port, origin: 'http://127.0.0.1:' + port})
      })
    })
  }

  const assertNoMarkers = async (page, label) => {
    const content = await page.content()
    const text = await page.locator('body').innerText()
    for (const marker of [PRIVATE_MARKER, DRAFT_MARKER]) {
      assert.ok(!content.includes(marker), label + ' HTML leaked ' + marker)
      assert.ok(!text.includes(marker), label + ' text leaked ' + marker)
    }
  }
  const imageLoaded = async page => {
    const img = page.getByRole('img', {name: 'Export browser sample image', exact: true}).first()
    await img.waitFor()
    await img.evaluate(el => el.decode())
    assert.ok(await img.evaluate(el => el.complete && el.naturalWidth > 0 && el.naturalHeight > 0), 'Image did not load')
  }
  const assertStyles = async page => {
    const styles = await page.evaluate(() => {
      const link = document.querySelector('link[rel="stylesheet"]')
      const button = document.querySelector('.folio-link')
      return {
        sheet: !!link && !!link.sheet,
        margin: getComputedStyle(document.body).margin,
        background: button ? getComputedStyle(button).backgroundColor : null
      }
    })
    assert.equal(styles.sheet, true, 'Stylesheet did not load')
    assert.equal(styles.margin, '0px', 'Site CSS was not applied')
    assert.equal(styles.background, 'rgb(36, 34, 56)', 'Link styling was not applied')
  }

  browser = await launch()

  // 1. Offline file:// package.
  {
    const context = await browser.newContext({viewport: {width: 1440, height: 900}, offline: true})
    try {
      const page = await context.newPage()
      page.setDefaultTimeout(8000)
      const external = []
      const failed = []
      const errors = []
      page.on('request', req => { if (/^https?:/i.test(req.url())) external.push(req.url()) })
      page.on('requestfailed', req => failed.push(req.url() + ' ' + (req.failure()?.errorText || '')))
      page.on('pageerror', error => errors.push(error.message))
      await page.goto('file://' + join(dir, 'index.html'))
      await page.getByRole('heading', {name: 'Export browser home', exact: true}).waitFor()
      await imageLoaded(page)
      await assertStyles(page)
      await assertNoMarkers(page, 'file home')
      await page.getByRole('link', {name: 'See work', exact: true}).click()
      await page.waitForURL(url => url.protocol === 'file:' && url.pathname.endsWith('/work/index.html'))
      await page.getByRole('heading', {name: 'Recent work', exact: true}).waitFor()
      await page.getByRole('link', {name: 'Back home', exact: true}).click()
      await page.waitForURL(url => url.protocol === 'file:' && url.pathname.endsWith('/index.html'))
      await page.getByRole('heading', {name: 'Export browser home', exact: true}).waitFor()
      assert.deepEqual(external, [], 'Offline package requested external HTTP(S) URLs')
      assert.deepEqual(failed, [], 'Offline package had failed requests')
      assert.deepEqual(errors, [], 'Offline package raised page errors')
      await page.screenshot({path: evidence('t13-file-desktop.png')})
    } finally { await context.close() }
  }

  // 2. Extracted package served at the HTTP document root.
  {
    const host = await serve(dir)
    servers.push(host.server)
    const context = await browser.newContext({viewport: {width: 1440, height: 900}})
    try {
      const page = await context.newPage()
      page.setDefaultTimeout(8000)
      const responses = []
      const failed = []
      const errors = []
      page.on('response', res => {
        if (res.url().startsWith(host.origin)) {
          const url = new URL(res.url())
          responses.push({path: url.pathname, status: res.status()})
        }
      })
      page.on('requestfailed', req => failed.push(req.url() + ' ' + (req.failure()?.errorText || '')))
      page.on('pageerror', error => errors.push(error.message))
      await page.goto(host.origin + '/index.html')
      await page.getByRole('heading', {name: 'Export browser home', exact: true}).waitFor()
      await imageLoaded(page)
      await assertStyles(page)
      await assertNoMarkers(page, 'root home')
      const beforeWork = responses.length
      await page.getByRole('link', {name: 'See work', exact: true}).click()
      await page.waitForURL(url => url.origin === host.origin && url.pathname === '/work/index.html')
      await page.getByRole('heading', {name: 'Recent work', exact: true}).waitFor()
      await page.waitForLoadState('networkidle')
      const workResponses = responses.slice(beforeWork)
      for (const path of ['/assets/site.css', '/assets/site.js']) {
        const hit = workResponses.find(item => item.path === path)
        assert.ok(hit, 'Work page did not request ' + path + ' (saw ' + workResponses.map(r => r.path).join(', ') + ')')
        assert.equal(hit.status, 200, path + ' returned ' + hit.status)
      }
      const imageHits = responses.filter(item => item.path === '/' + webps[0])
      assert.ok(imageHits.length > 0 && imageHits.every(item => item.status === 200), 'Display image did not return 200')
      await assertStyles(page)
      await page.getByRole('link', {name: 'Back home', exact: true}).click()
      await page.waitForURL(url => url.origin === host.origin && url.pathname === '/index.html')
      await page.getByRole('heading', {name: 'Export browser home', exact: true}).waitFor()
      await imageLoaded(page)
      for (const asset of ['/assets/site.css', '/assets/site.js', '/' + webps[0]]) {
        const hits = responses.filter(item => item.path === asset)
        assert.ok(hits.length > 0, 'Missing response for ' + asset)
        assert.ok(hits.every(item => item.status === 200), asset + ' did not return 200')
      }
      assert.deepEqual(failed, [], 'Root HTTP server had failed requests')
      assert.deepEqual(errors, [], 'Root HTTP page raised errors')
      await page.screenshot({path: evidence('t13-root-desktop.png')})
    } finally { await context.close() }
  }

  // 3. Extracted package served under a nested path prefix.
  const prefix = '/examples/asha/'
  {
    const host = await serve(dir, prefix)
    servers.push(host.server)
    const nestedOrigin = host.origin + prefix

    const context = await browser.newContext({viewport: {width: 1440, height: 900}})
    try {
      const page = await context.newPage()
      page.setDefaultTimeout(8000)
      const requested = []
      const responses = []
      const failed = []
      const errors = []
      page.on('request', req => {
        if (req.url().startsWith(host.origin)) requested.push(new URL(req.url()).pathname)
      })
      page.on('response', res => {
        if (res.url().startsWith(host.origin)) {
          responses.push({path: new URL(res.url()).pathname, status: res.status()})
        }
      })
      page.on('requestfailed', req => failed.push(req.url() + ' ' + (req.failure()?.errorText || '')))
      page.on('pageerror', error => errors.push(error.message))
      await page.goto(nestedOrigin + 'index.html')
      await page.getByRole('heading', {name: 'Export browser home', exact: true}).waitFor()
      await imageLoaded(page)
      await assertStyles(page)
      await assertNoMarkers(page, 'nested home')
      await page.getByRole('link', {name: 'See work', exact: true}).click()
      await page.waitForURL(url => url.origin === host.origin && url.pathname === '/examples/asha/work/index.html')
      await page.getByRole('heading', {name: 'Recent work', exact: true}).waitFor()
      await page.waitForLoadState('networkidle')
      await page.getByRole('link', {name: 'Back home', exact: true}).click()
      await page.waitForURL(url => url.origin === host.origin && url.pathname === '/examples/asha/index.html')
      await page.getByRole('heading', {name: 'Export browser home', exact: true}).waitFor()
      await page.getByRole('link', {name: 'Jump to projects', exact: true}).click()
      await page.waitForURL(url => url.origin === host.origin && url.pathname === '/examples/asha/work/index.html' && url.hash === '#projects')
      await page.locator('#projects').getByRole('heading', {name: 'Recent work', exact: true}).waitFor()
      await page.getByRole('link', {name: 'Back home', exact: true}).click()
      await page.waitForURL(url => url.origin === host.origin && url.pathname === '/examples/asha/index.html')
      await page.getByRole('heading', {name: 'Export browser home', exact: true}).waitFor()
      await page.waitForLoadState('networkidle')
      assert.ok(requested.length > 0, 'Nested page made no requests')
      for (const pathname of requested) {
        assert.ok(pathname.startsWith(prefix), 'Request leaked outside nested prefix: ' + pathname)
      }
      for (const asset of ['/examples/asha/assets/site.css', '/examples/asha/assets/site.js', '/examples/asha/' + webps[0]]) {
        const hits = responses.filter(item => item.path === asset)
        assert.ok(hits.length > 0, 'Missing nested response for ' + asset)
        assert.ok(hits.every(item => item.status === 200), asset + ' did not return 200')
      }
      assert.deepEqual(failed, [], 'Nested HTTP server had failed requests')
      assert.deepEqual(errors, [], 'Nested desktop page raised errors')
      await assertNoMarkers(page, 'nested desktop end')
      await page.screenshot({path: evidence('t13-nested-desktop.png')})
    } finally { await context.close() }

    // Phone viewport in the same nested deployment.
    const phoneContext = await browser.newContext({viewport: {width: 390, height: 844}})
    try {
      const phone = await phoneContext.newPage()
      phone.setDefaultTimeout(8000)
      const requested = []
      const failed = []
      const errors = []
      phone.on('request', req => {
        if (req.url().startsWith(host.origin)) requested.push(new URL(req.url()).pathname)
      })
      phone.on('requestfailed', req => failed.push(req.url() + ' ' + (req.failure()?.errorText || '')))
      phone.on('pageerror', error => errors.push(error.message))
      await phone.goto(nestedOrigin + 'index.html')
      await phone.getByRole('heading', {name: 'Export browser home', exact: true}).waitFor()
      await imageLoaded(phone)
      const noOverflow = async label => {
        const metrics = await phone.evaluate(() => ({
          doc: document.documentElement.scrollWidth,
          body: document.body.scrollWidth,
          inner: window.innerWidth
        }))
        assert.ok(metrics.doc <= metrics.inner + 1, label + ' document overflows horizontally: ' + JSON.stringify(metrics))
        assert.ok(metrics.body <= metrics.inner + 1, label + ' body overflows horizontally: ' + JSON.stringify(metrics))
      }
      await noOverflow('phone home')
      const menu = phone.getByRole('button', {name: 'Menu', exact: true})
      await menu.waitFor({state: 'visible'})
      assert.equal(await menu.isVisible(), true)
      await menu.click()
      assert.equal(await menu.getAttribute('aria-expanded'), 'true')
      const nav = phone.locator('.folio-navigation')
      const navWork = nav.getByRole('link', {name: 'Work', exact: true})
      await navWork.waitFor({state: 'visible'})
      await assertNoMarkers(phone, 'nested phone home')
      await phone.screenshot({path: evidence('t13-nested-phone.png')})
      await navWork.click()
      await phone.waitForURL(url => url.origin === host.origin && url.pathname === '/examples/asha/work/index.html')
      const workHeading = phone.getByRole('heading', {name: 'Recent work', exact: true})
      await workHeading.waitFor()
      await phone.waitForLoadState('networkidle')
      await noOverflow('phone work')
      const legibility = await workHeading.evaluate(el => {
        const style = getComputedStyle(el)
        const rect = el.getBoundingClientRect()
        return {
          display: style.display,
          visibility: style.visibility,
          opacity: Number(style.opacity),
          color: style.color,
          fontSize: parseFloat(style.fontSize),
          width: rect.width,
          height: rect.height,
          inViewport: rect.right > 0 && rect.left < window.innerWidth && rect.bottom > 0 && rect.top < window.innerHeight
        }
      })
      assert.ok(legibility.display !== 'none' && legibility.visibility === 'visible' && legibility.opacity > 0, 'Phone heading is hidden')
      assert.ok(legibility.fontSize >= 24, 'Phone heading is too small: ' + legibility.fontSize)
      assert.ok(legibility.color !== 'rgba(0, 0, 0, 0)' && legibility.color !== 'transparent', 'Phone heading has no visible color')
      assert.ok(legibility.width > 0 && legibility.height > 0 && legibility.inViewport, 'Phone heading is not legible in viewport')
      await assertNoMarkers(phone, 'nested phone work')
      assert.ok(requested.length > 0, 'Nested phone made no requests')
      for (const pathname of requested) {
        assert.ok(pathname.startsWith(prefix), 'Phone request leaked outside nested prefix: ' + pathname)
      }
      assert.deepEqual(failed, [], 'Nested phone server had failed requests')
      assert.deepEqual(errors, [], 'Nested phone page raised errors')
    } finally { await phoneContext.close() }
  }

  console.log('Offline file://, root HTTP and nested HTTP desktop/phone export checks passed')
} finally {
  await browser?.close().catch(() => {})
  for (const server of servers) {
    await new Promise(resolveClose => {
      server.closeAllConnections?.()
      server.close(() => resolveClose())
    })
  }
  rmSync(dir, {recursive: true, force: true})
}
