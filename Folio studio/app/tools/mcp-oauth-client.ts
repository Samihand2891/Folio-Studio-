import { createHash, randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { agentSnapshotSchema } from '../src/document/agentSnapshot';
import { issuer, resource, resourceMetadata, studioOrigin } from '../src/server/services/mcpOAuth';
import { oauthSandbox, usingCertificate } from './mcp-oauth';
import { connectOAuth, runClient, reportClientError } from './mcp-client';

const clientId = 'folio-local-client';
const redirect = 'http://127.0.0.1:8793/callback';
const handle = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const nonce = () => randomBytes(32).toString('base64url');
type Sandbox = Awaited<ReturnType<typeof oauthSandbox>>;
type LocalFetch = ReturnType<typeof usingCertificate>;

function requireValid(ok: unknown): asserts ok {
  if (!ok) throw new Error('Unexpected local OAuth response.');
}

async function json(response: Response) {
  requireValid(response.status === 200 && response.headers.get('content-type')?.startsWith('application/json'));
  return response.json();
}

function location(response: Response, target: string, keys: string[]) {
  const value = response.headers.get('location');
  requireValid(response.status === 303 && value && value.split('?')[0] === target && !value.includes('#'));
  const params = new URL(value).searchParams;
  requireValid(params.size === keys.length && keys.every(key => params.has(key)));
  return params;
}

// The synthetic studio handles the browser leg. Its assertion never enters the SDK.
async function consent(box: Sandbox, call: LocalFetch, response: Response, scopes: string[], approve: boolean) {
  const path = studioOrigin + '/api/mcp/consent';
  const request = handle.parse(location(response, path, ['request']).get('request'));
  const identity = { 'Cf-Access-Jwt-Assertion': await box.assertion('A') };
  const session = z.object({ csrf: z.string().min(1) }).parse(await json(await call(studioOrigin + '/api/session', { headers: identity })));
  const post = (action: string, body: object) => call(path + '/' + action, {
    method: 'POST', headers: { ...identity, Origin: studioOrigin, 'X-Folio-CSRF': session.csrf, 'Content-Type': 'application/json' },
    body: JSON.stringify({ request, ...body }),
  });
  const { projectId, grant } = box.designs.A;
  const view = z.object({
    preview: handle, snapshot: agentSnapshotSchema, projectId: z.literal(projectId),
    redirectUri: z.literal(redirect), accountId: z.literal('A'), clientName: z.literal('Folio local test client'),
    scopes: z.array(z.string()), disclosure: z.string(), selection: z.unknown(),
  }).parse(await json(await post('preview', { scopes, projectId, selection: grant })));
  requireValid(isDeepStrictEqual(view.scopes, scopes) && isDeepStrictEqual(view.selection, grant));
  if (!approve) console.log(JSON.stringify({
    approved: false, client: view.clientName, scopes, disclosure: view.disclosure, selection: grant, snapshot: view.snapshot,
  }, null, 2));
  return post('decision', { decision: approve ? 'approve' : 'deny', preview: view.preview });
}

export async function oauthDemo(box: Sandbox, args: string[], call = usingCertificate(box.certificate)) {
  const approve = args[0] === '--approve-demo';
  const [command = 'inspect', lead, ...extra] = approve ? args.slice(1) : args;
  const write = command === 'roundtrip';
  requireValid((write || ['inspect','whoami','projects','design','tools','contract'].includes(command)) &&
    !extra.length && (lead === undefined || (write && ['river','transit','orchard'].includes(lead))));
  const scopes = write ? ['folio:read','folio:write'] : ['folio:read'];
  const scope = scopes.join(' ');
  const challenge = await call(resource);
  requireValid(challenge.status === 401 && challenge.headers.get('www-authenticate')?.startsWith('Bearer resource_metadata="' + resourceMetadata + '"'));
  z.object({
    resource: z.literal(resource), authorization_servers: z.tuple([z.literal(issuer)]),
  }).parse(await json(await call(resourceMetadata)));
  z.object({
    issuer: z.literal(issuer), authorization_endpoint: z.literal(issuer + '/authorize'), token_endpoint: z.literal(issuer + '/token'),
    code_challenge_methods_supported: z.array(z.string()).refine(methods => methods.includes('S256')),
    authorization_response_iss_parameter_supported: z.literal(true),
  }).parse(await json(await call(issuer + '/.well-known/oauth-authorization-server')));
  const state = nonce(), verifier = nonce();
  const params = new URLSearchParams({
    client_id: clientId, redirect_uri: redirect, response_type: 'code', resource, state, scope,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
  });
  const reply = await consent(box, call, await call(issuer + '/authorize?' + params), scopes, approve);
  const callback = location(reply, redirect, ['iss', 'state', approve ? 'code' : 'error']);
  requireValid(callback.get('iss') === issuer && callback.get('state') === state);
  if (!approve) {
    requireValid(callback.get('error') === 'access_denied');
    return;
  }
  const token = await json(await call(issuer + '/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, grant_type: 'authorization_code', redirect_uri: redirect,
      resource, code: handle.parse(callback.get('code')), code_verifier: verifier }),
  }));
  const access = z.object({
    token_type: z.literal('Bearer'), scope: z.literal(scope), expires_in: z.number().int().positive().max(900),
    access_token: z.string().regex(/^folio_at_[A-Za-z0-9_-]{43}$/), refresh_token: z.never().optional(),
  }).parse(token);
  await runClient(lead ? [command, lead] : [command], async () => access.access_token, value => connectOAuth(value, call));
}

async function main(args: string[]) {
  if (args.includes('--help')) {
    console.log('mcp:oauth [--approve-demo] [inspect|whoami|projects|design|tools|contract|roundtrip [transit|river|orchard]]\nWithout --approve-demo, preview synthetic Home and deny access.');
    return;
  }
  const box = await oauthSandbox();
  try { await oauthDemo(box, args); }
  finally { await box.mf.dispose(); }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main(process.argv.slice(2)).catch(reportClientError);
}
