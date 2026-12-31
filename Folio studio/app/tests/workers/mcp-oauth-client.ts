import assert from 'node:assert/strict';
import { oauthDemo } from '../../tools/mcp-oauth-client';
import { oauthSandbox, usingCertificate } from '../../tools/mcp-oauth';
import { issuer, resource, studioOrigin } from '../../src/server/services/mcpOAuth';

const box = await oauthSandbox();
const { b, designs: { A } } = box;
const call = usingCertificate(box.certificate);
const log = console.log;
const lines: string[] = [];
console.log = value => { lines.push(String(value)); };
const output = () => {
  assert.equal(lines.length, 1);
  const text = lines.pop()!;
  assert.ok(!/PRIVATE_|folio_at_|folio_local_|example.invalid|access_token|code_verifier|refresh_token|sandbox-/.test(text));
  return JSON.parse(text);
};
const inventory = () => b.DB.prepare('SELECT * FROM projects ORDER BY rowid').all().then(r => r.results);
try {
  const before = await inventory();
  await oauthDemo(box, []);
  const preview = output();
  assert.equal(preview.approved, false);
  assert.deepEqual(preview.scopes, ['folio:read']);
  assert.equal(await b.DB.prepare('SELECT COUNT(*) FROM mcp_local_grants').first('COUNT(*)'), 0);
  await oauthDemo(box, ['--approve-demo']);
  const read = output();
  assert.deepEqual(read.design, preview.snapshot);
  assert.equal(read.whoami.capabilities.submit, false);
  await oauthDemo(box, ['--approve-demo','roundtrip','transit']);
  const proposal = output();
  assert.equal(proposal.reopened, true);
  assert.equal(proposal.receipt.projectId, A.projectId);
  assert.equal(proposal.receipt.baseRevisionId, A.revisionId);
  await assert.rejects(call('https://localhost:8793/token'));
  for (const fault of ['metadata','issuer','challenge','state','duplicate','iss','redirect','scope','refresh','expired']) {
    let exchanged = false, used = false, injected = false;
    await assert.rejects(oauthDemo(box, ['--approve-demo','whoami'], async (url, init) => {
      if (url === issuer + '/token') exchanged = true;
      if (new Headers(init?.headers).has('authorization')) {
        assert.equal(url, resource);
        used = true;
      }
      const res = await call(url, init);
      if (fault === 'metadata' && url.includes('oauth-protected-resource')) {
        injected = true;
        return Response.json({ resource, authorization_servers: ['https://foreign.invalid'] });
      }
      if (url.endsWith('oauth-authorization-server') && ['issuer','challenge'].includes(fault)) {
        const data = await res.json() as Record<string, unknown>;
        injected = true;
        return Response.json({ ...data, ...(fault === 'issuer' ? {token_endpoint: 'https://foreign.invalid'} : {code_challenge_methods_supported:['plain']}) });
      }
      if (url === studioOrigin + '/api/mcp/consent/decision' && ['state','duplicate','iss','redirect'].includes(fault)) {
        const u = new URL(res.headers.get('location')!);
        if (fault === 'duplicate') u.searchParams.append('code','wrong');
        else if (fault === 'redirect') u.pathname = '/other';
        else u.searchParams.set(fault, 'wrong');
        injected = true;
        return new Response(null, { status: 303, headers: { location: u.href } });
      }
      if (url === issuer + '/token' && ['scope','refresh','expired'].includes(fault)) {
        const token = await res.json() as Record<string, unknown>;
        injected = true;
        return Response.json({ ...token, ...(fault === 'scope' ? {scope:'folio:read folio:write'} :
          fault === 'refresh' ? {refresh_token:'unexpected'} : {expires_in:0}) });
      }
      return res;
    }));
    assert.ok(injected, fault);
    assert.equal(exchanged, ['scope','refresh','expired'].includes(fault), fault);
    assert.equal(used, false, fault);
    assert.equal(lines.length, 0, fault);
  }
  assert.deepEqual(await inventory(), before);
  assert.equal(box.outbound(), 0);
} finally {
  console.log = log;
  await box.mf.dispose();
}
log('OAuth client passed preview/deny, scoped SDK read, reopened proposal, ten altered responses, unchanged projects and zero outbound calls.');
