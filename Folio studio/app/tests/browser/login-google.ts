import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { loginSandbox } from '../../tools/login-fixture'
import { launch } from './helpers.mjs'

const browser = await launch()
try {
  const box = await loginSandbox({ port: 8795, google: true })
  try {
    const { origin } = box
    const first = { email: 'google-first@example.invalid' }
    const second = { email: 'google-second@example.invalid' }
    const firstWorkspace = await box.invite(first.email)
    const secondWorkspace = await box.invite(second.email)
    const page = await browser.newPage({
      ignoreHTTPSErrors: true,
      viewport: { width: 1440, height: 900 },
      serviceWorkers: 'block',
    })
    page.setDefaultTimeout(12000)
    page.setDefaultNavigationTimeout(12000)

    const googleOrigin = 'https://accounts.google.com'
    const callbackPath = '/api/auth/callback/google'
    const continueButton = page.getByRole('button', { name: 'Continue with Google', exact: true })
    const loginHeading = page.getByRole('heading', { name: 'Sign in', exact: true })
    const workspaceHeading = page.getByRole('heading', { name: 'My designs', exact: true })
    const unexpectedRequests: string[] = []

    await page.route(/^https?:\/\//, async route => {
      const target = new URL(route.request().url())
      if (target.origin === origin) return route.continue()
      unexpectedRequests.push(target.origin)
      await route.abort()
    })

    async function continueWithGoogle(
      person: Parameters<typeof box.googleCallback>[1],
      outcome: 'accept' | 'cancel' | 'wrong-state' | 'reject' = 'accept',
    ) {
      await page.route(`${googleOrigin}/**`, async route => {
        const target = new URL(route.request().url())
        assert.equal(target.origin, googleOrigin)
        assert.equal(target.pathname, '/o/oauth2/v2/auth')
        assert.equal(route.request().method(), 'GET')
        assert.equal(target.searchParams.get('response_type'), 'code')
        assert.equal(target.searchParams.get('redirect_uri'), origin + callbackPath)
        assert.deepEqual(target.searchParams.get('scope')?.split(/\s+/).sort(), ['email', 'openid', 'profile'])
        assert.ok(target.searchParams.get('state'), 'Google authorization must include state')
        assert.equal(target.searchParams.get('code_challenge_method'), 'S256')
        assert.ok(target.searchParams.get('code_challenge'), 'Google authorization must include a PKCE challenge')
        const callback = new URL(box.googleCallback(target, person))
        if (outcome === 'cancel') {
          callback.searchParams.delete('code')
          callback.searchParams.set('error', 'access_denied')
        }
        if (outcome === 'wrong-state') callback.searchParams.set('state', 'mismatched-synthetic-state')
        await route.fulfill({ status: 302, headers: { Location: callback.href } })
      }, { times: 1 })
      await continueButton.focus()
      if (outcome === 'accept') {
        await continueButton.press('Enter')
        await workspaceHeading.waitFor()
      } else {
        const [login] = await Promise.all([
          page.waitForResponse(response => {
            const url = new URL(response.url())
            return url.origin === origin && url.pathname === '/login'
              && url.searchParams.get('result') === 'google-error'
          }),
          continueButton.press('Enter'),
        ])
        assert.equal(login.status(), 200)
        await loginHeading.waitFor()
        await page.getByRole('alert').filter({ hasText: 'Could not sign in with Google' }).waitFor()
        assert.equal(await continueButton.isEnabled(), true)
        assert.equal((await page.request.get(origin + '/api/session')).status(), 401)
      }
    }

    async function verifyWorkspace(workspaceId: string) {
      assert.equal(new URL(page.url()).pathname, '/')
      assert.equal(new URL(page.url()).search, '')
      const response = await page.request.get(origin + '/api/session')
      assert.equal(response.status(), 200)
      const session = await response.json()
      assert.equal(session.signIn, 'folio')
      assert.equal(session.workspaceId, workspaceId)
    }

    async function signOut() {
      await page.getByRole('button', { name: 'Sign out', exact: true }).click()
      await loginHeading.waitFor()
      assert.equal(new URL(page.url()).pathname, '/login')
      assert.equal((await page.request.get(origin + '/api/session')).status(), 401)
      assert.equal((await page.request.get(origin + '/api/projects')).status(), 401)
    }

    const signedOut = await page.goto(origin)
    assert.equal(signedOut?.status(), 200, 'Signed-out navigation must load the login page')
    await loginHeading.waitFor()
    await continueWithGoogle(first, 'cancel')
    await continueWithGoogle(first, 'wrong-state')
    assert.equal(box.outbound().tokenExchanges, 0)
    await continueWithGoogle({ email: 'google-uninvited@example.invalid' }, 'reject')
    // Better Auth limits Google sign-in starts to three per ten seconds.
    await wait(10_100)
    await continueWithGoogle({ ...first, verified: false }, 'reject')
    assert.equal(box.outbound().tokenExchanges, 2)

    await continueWithGoogle(first)
    await verifyWorkspace(firstWorkspace)
    const title = 'Google browser fixture design'
    await page.getByRole('button', { name: 'Start blank', exact: true }).click()
    await page.getByLabel('Design name').fill(title)
    const [creation] = await Promise.all([
      page.waitForResponse(response => response.url() === origin + '/api/projects' && response.request().method() === 'POST'),
      page.getByRole('button', { name: 'Create design', exact: true }).click(),
    ])
    assert.equal(creation.status(), 200)
    const { projectId } = await creation.json()
    await page.getByLabel('Home canvas').waitFor()
    await page.getByRole('button', { name: 'Back to workspace', exact: true }).click()
    await page.getByText(title, { exact: true }).waitFor()
    await signOut()

    await continueWithGoogle(second)
    await verifyWorkspace(secondWorkspace)
    assert.equal(await page.getByText(title, { exact: true }).count(), 0)
    assert.equal((await page.request.get(origin + '/api/projects/' + projectId)).status(), 404)
    await signOut()

    await wait(10_100)
    await continueWithGoogle(first)
    await verifyWorkspace(firstWorkspace)
    await page.getByText(title, { exact: true }).waitFor()
    await signOut()

    const tokenStorage = await box.DB.prepare(`SELECT COUNT(*) AS accounts,
      COUNT(accessToken) + COUNT(refreshToken) + COUNT(idToken) AS storedTokens
      FROM folio_auth_account WHERE providerId = 'google'`).first<{ accounts: number; storedTokens: number }>()
    assert.deepEqual(tokenStorage, { accounts: 2, storedTokens: 0 })
    assert.deepEqual(unexpectedRequests, [])
    assert.deepEqual(box.outbound(), { tokenExchanges: 5, blockedOutbound: 0 })
    console.log('Synthetic Google sign-in, cancellation, rejected identities, workspace isolation and sign-out passed in Chromium.')
  } finally {
    await box.mf.dispose()
  }
} finally {
  await browser.close()
}
