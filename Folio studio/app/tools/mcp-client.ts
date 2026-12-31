import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { agentSnapshotSchema } from '../src/document/agentSnapshot';
import { submitProposalSchema, getProposalSchema, proposalReceiptSchema } from '../src/document/mcpProposal';
import { Client, SdkHttpError, StreamableHTTPClientTransport, UnsupportedProtocolVersionError } from '@modelcontextprotocol/client';
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const localEndpoint = 'http://127.0.0.1:8791/mcp';
const timeout = 10_000;
const localCredential = /folio_(?:local_[0-9a-f]{64}|at_[a-z0-9_-]{43})/i;
const usage = `Usage: npm run mcp:client -- COMMAND [--fixture A|B]
  inspect (default) | tools | whoami | projects | contract
  design [projectId [revisionId [pageId]]]
  prepare [leadId] | submit < request.json | proposal proposalId
  roundtrip [leadId]`;
const help = `${usage}

The local session is read-only by default. Start npm run mcp:serve -- --proposals
to enable private proposals for synthetic A. Prepare prints a request without
submitting it. Submit accepts one UTF-8 JSON object on standard input.
Retry by submitting the identical file. Roundtrip creates and reads a proposal.
The simulator cannot send receipts to the studio or apply changes.

Uses FOLIO_MCP_TOKEN or private launcher files (default A).
SDK 2.6.0, protocol 2026-07-28. Requests time out after 10 seconds.`;

// Only local, fixed messages can be printed. SDK errors can contain input.
class ClientError extends Error {}
export function reportClientError(error: unknown) {
  console.error(error instanceof ClientError ? error.message :
    error instanceof SdkHttpError && error.status === 429 ? 'Local request limit reached. Wait a minute and retry the identical request.' :
    error instanceof UnsupportedProtocolVersionError ? 'Local Folio MCP requires protocol 2026-07-28. Check the server version.' :
    'Folio MCP request failed. Check the local service and grant. For an interrupted submission, retry the identical request.');
  process.exitCode = 1;
}

/** Connect to the isolated local service. The caller must close the returned client. */
export async function connectFolio(token: string): Promise<Client> {
  if (!/^folio_local_[a-f0-9]{64}$/.test(token)) throw new ClientError('Local token is invalid. Restart npm run mcp:serve.');
  return connect(localEndpoint, token, (url, init) => fetch(url, init));
}

type RequestLocal = (url: string, init: RequestInit) => Promise<Response>;
export function connectOAuth(token: string, request: RequestLocal) {
  if (!/^folio_at_[a-zA-Z0-9_-]{43}$/.test(token)) throw new ClientError('Invalid OAuth credential.');
  return connect('https://127.0.0.1:8792/mcp', token, request);
}

async function connect(endpoint: string, token: string, request: RequestLocal) {
  const transport = new StreamableHTTPClientTransport(new URL(endpoint), {
    authProvider: { token: async () => token },
    requestInit: { redirect: 'error', credentials: 'omit' },
    reconnectionOptions: { maxRetries: 0, initialReconnectionDelay: 1000, maxReconnectionDelay: 1000, reconnectionDelayGrowFactor: 1 },
    fetch: async (input, init) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url !== endpoint) throw new Error('Unexpected endpoint.');
      const headers = new Headers(init?.headers);
      headers.delete('cookie');
      return request(url, { ...init, headers, redirect: 'error', credentials: 'omit',
        signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(timeout)]) : AbortSignal.timeout(timeout) });
    },
  });
  const client = new Client({ name: 'folio-local-client', version: '1.0.0' }, {
    versionNegotiation: { mode: { pin: '2026-07-28' } }, logger: {},
  });
  try {
    await client.connect(transport, { timeout });
    if (!client.getServerCapabilities()?.tools) throw new ClientError('The local server did not advertise MCP tools.');
    return client;
  } catch (error) {
    await closeClient(client);
    if (error instanceof ClientError || error instanceof UnsupportedProtocolVersionError ||
        (error instanceof SdkHttpError && error.status === 429)) throw error;
    throw new ClientError('Cannot connect to local Folio MCP. Start npm run mcp:serve and check the local grant.');
  }
}

async function closeClient(client: Client): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try { await Promise.race([client.close(), new Promise<void>(resolve => { timer = setTimeout(resolve, 1500); })]); }
  catch { /* Already closed or unavailable. */ }
  finally { if (timer) clearTimeout(timer); }
}

async function credential(fixture: 'A' | 'B'): Promise<string> {
  if (process.env.FOLIO_MCP_TOKEN) return process.env.FOLIO_MCP_TOKEN;
  const path = fileURLToPath(new URL(`../test-results/mcp/${fixture}.token`, import.meta.url));
  return readFixtureFile(path);
}

export async function readFixtureFile(path: string): Promise<string> {
  try {
    const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const info = await file.stat();
      if (!info.isFile() || (process.getuid && info.uid !== process.getuid()) || info.size > 4096 || (info.mode & 0o077) !== 0) throw new Error();
      return (await file.readFile('utf8')).trim();
    } finally { await file.close(); }
  } catch { throw new ClientError('Local token unavailable. Start npm run mcp:serve or check the local grant.'); }
}

type Session = { client: Client, tools: Awaited<ReturnType<Client['listTools']>>['tools'] };

const hints = new Map<string, string>([
  ['too_large', 'Narrow the selection to one shared page.'],
  ['replay', 'Retry the identical request or prepare a new request for changed choices.'],
  ['stale_revision', 'Review the current saved revision before preparing another proposal.'],
  ['not_found', 'Check that the selection or receipt belongs to the active grant.'],
  ['invalid_selection', 'Choose a page included in the current grant.'],
  ['invalid_proposal', 'Check the builder contract and selected project list.'],
  ['protected_target', 'Choose a project list without protected items or phone overrides.'],
  ['forbidden_scope', 'Check the shared placements and fields on this page.'],
  ['proposal_expired', 'Prepare a fresh request against the current revision.'],
  ['limit_exceeded', 'Check available storage and the pending proposal limit.'],
  ['rate_limited', 'Wait before retrying the same request.'],
  ['cancelled', 'For an interrupted submission, retry the identical request.'],
  ['unavailable', 'Check the local service and retry the identical request.'],
]);

async function call({ client, tools }: Session, name: string, args: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
  if (localCredential.test(JSON.stringify(args))) throw new ClientError('A local credential cannot be a tool argument.');
  const matches = tools.filter(tool => tool.name === name);
  if (matches.length !== 1 || !matches[0].outputSchema) {
    throw new ClientError(`Expected exactly one advertised ${name} tool with a result schema.`);
  }
  const result = await client.callTool({ name, arguments: args }, { timeout, toolDefinition: matches[0] });
  if (result.isError) {
    const data = result.structuredContent as Record<string, unknown> | undefined;
    const code = (data?.error as Record<string, unknown> | undefined)?.code ?? data?.code;
    const known = typeof code === 'string' && hints.has(code);
    const suffix = known ? ` (${code})` : '';
    const hint = known ? hints.get(code) : 'Check your grant, selected IDs and saved revision.';
    throw new ClientError(`Folio could not complete ${name}${suffix}. ${hint}`);
  }
  if (result.structuredContent && typeof result.structuredContent === 'object' && !Array.isArray(result.structuredContent)) return result.structuredContent as Record<string, unknown>;
  throw new ClientError(`Folio returned no structured result for ${name}.`);
}

type Data = Record<string, unknown>;
function checked<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new ClientError('Invalid proposal data. Check the version, IDs and choices against the builder contract.');
  return result.data;
}

// Read one bounded request from stdin. Do not put proposal bodies in command
// history or send unvalidated JSON or exception messages to the service.
async function readSubmission() {
  if (process.stdin.isTTY) throw new ClientError('Submit needs a prepared request on standard input. Use submit < request.json.');
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.byteLength;
    if (size > 128 * 1024) throw new ClientError('Proposal input exceeds 128 KiB.');
    chunks.push(chunk);
  }
  let input: unknown;
  try {
    input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    throw new ClientError('Submit needs one complete UTF-8 JSON request.');
  }
  return checked(submitProposalSchema, input);
}

async function prepareProposal(client: Session, lead: string) {
  const contract = await call(client, 'folio_get_builder_contract');
  if (contract.mode !== 'proposals' || contract.version !== 1) {
    throw new ClientError('This session does not offer version 1 proposals. Check the builder contract.');
  }
  const { projects: [project] } = checked(z.object({
    projects: z.array(z.object({ projectId: z.uuid(), revisionId: z.uuid() })).length(1),
  }), await call(client, 'folio_list_projects'));
  const snapshot = checked(agentSnapshotSchema, await call(client, 'folio_get_design', project));
  const page = snapshot.pages.find(p => p.nodes.some(n =>
    n.id === lead && n.kind === 'project' && !n.locked && !n.protected));
  if (!page || snapshot.revisionId !== project.revisionId) {
    throw new ClientError('Choose an unlocked project placement ID in the current shared design.');
  }
  return checked(submitProposalSchema, {
    contractVersion: 1, projectId: project.projectId, baseRevisionId: project.revisionId,
    mutationId: crypto.randomUUID(), selection: page.id, layout: 'editorial', lead, details: 'none',
    preserve: page.roots.filter(id => page.nodes.some(n => n.id === id && n.protected)),
  });
}

async function proposalCommand(client: Session, command: string, id?: string, input?: z.infer<typeof submitProposalSchema>) {
  const who = await call(client, 'folio_whoami');
  if ((who.capabilities as Data)?.submit !== true) {
    throw new ClientError('This fixture is read-only. Start the local launcher with --proposals and use fixture A.');
  }
  const get = async (proposalId: string) => {
    const receipt = checked(proposalReceiptSchema,
      await call(client, 'folio_get_proposal', checked(getProposalSchema, { proposalId })));
    if (receipt.proposalId !== proposalId) throw new ClientError('The receipt does not match the requested proposal.');
    return receipt;
  };
  if (command === 'proposal') return get(id!);
  const request = input ?? await prepareProposal(client, id ?? 'transit');
  if (command === 'prepare') return request;
  const receipt = checked(proposalReceiptSchema, await call(client, 'folio_submit_proposal', request));
  if (receipt.projectId !== request.projectId || receipt.baseRevisionId !== request.baseRevisionId ||
      receipt.affected.pageIds[0] !== request.selection) {
    throw new ClientError('The receipt does not match the prepared project, revision and page.');
  }
  if (command === 'submit') return receipt;
  const reopened = await get(receipt.proposalId);
  if (!isDeepStrictEqual(reopened, receipt)) throw new ClientError('Reopened proposal differs from the original receipt.');
  return { reopened: true, receipt: reopened };
}

export async function runClient(argv: string[], tokenFor = credential, connector = connectFolio): Promise<void> {
  const args = [...argv];
  if (args.length === 1 && ['--help', '-h'].includes(args[0])) { console.log(help); return; }
  let fixture: 'A' | 'B' = 'A';
  const index = args.indexOf('--fixture');
  if (index >= 0) {
    const selected = args[index + 1];
    if (selected !== 'A' && selected !== 'B') throw new ClientError(usage);
    if (tokenFor === credential && process.env.FOLIO_MCP_TOKEN) {
      throw new ClientError('Choose one credential source. Unset FOLIO_MCP_TOKEN before choosing a fixture.');
    }
    fixture = selected;
    args.splice(index, 2);
  }
  const command = args.shift() ?? 'inspect';
  const proposal = ['prepare', 'submit', 'proposal', 'roundtrip'].includes(command);
  const maxArgs = command === 'design' ? 3 : proposal && command !== 'submit' ? 1 : 0;
  if ((!proposal && !['inspect', 'tools', 'whoami', 'projects', 'contract', 'design'].includes(command))
    || args.some(value => !/^[a-zA-Z0-9_-]{1,150}$/.test(value))
    || args.length > maxArgs || (command === 'proposal' && !args.length)) throw new ClientError(usage);
  const submission = command === 'submit' ? await readSubmission() : undefined;
  const connection = await connector(await tokenFor(fixture));
  function print(value: unknown) {
    const json = JSON.stringify(value, null, 2);
    if (localCredential.test(json)) throw new ClientError('Refusing to print a local credential.');
    console.log(json);
  }
  const interrupted = () => { void closeClient(connection).finally(() => { process.exitCode = 130; }); };
  process.once('SIGINT', interrupted);
  process.once('SIGTERM', interrupted);
  try {
    const catalog = await connection.listTools({}, { timeout });
    if (command === 'tools') { print(catalog); return; }
    const client = { client: connection, tools: catalog.tools };
    if (proposal) {
      print(await proposalCommand(client, command, args[0], submission));
      return;
    }
    const output: Record<string, unknown> = {};
    if (command === 'inspect' || command === 'whoami') output.whoami = await call(client, 'folio_whoami');
    let projects: Record<string, unknown> | undefined;
    if (command === 'inspect' || command === 'projects' || (command === 'design' && args.length < 2)) {
      projects = await call(client, 'folio_list_projects');
      if (command !== 'design') output.projects = projects;
    }
    if (command === 'inspect' || command === 'contract') output.contract = await call(client, 'folio_get_builder_contract');
    if (command === 'inspect' || command === 'design') {
      const entries = Array.isArray(projects?.projects) ? projects.projects as Record<string, unknown>[] : [];
      const selected = args[0] ? entries.find(project => project.projectId === args[0]) : entries[0];
      const projectId = args[0] ?? selected?.projectId;
      const revisionId = args[1] ?? selected?.revisionId;
      if (typeof projectId === 'string' && typeof revisionId === 'string') {
        const design = checked(agentSnapshotSchema,
          await call(client, 'folio_get_design', { projectId, revisionId, ...(args[2] ? { pageId: args[2] } : {}) }));
        if (design.revisionId !== revisionId || (args[2] && (design.pages.length !== 1 || design.pages[0].id !== args[2]))) {
          throw new ClientError('The snapshot does not match the requested revision and page.');
        }
        output.design = design;
      } else if (command === 'design') throw new ClientError('No shared saved design found. Run projects and supply projectId and revisionId.');
      else output.design = null;
    }
    print(command === 'inspect' ? output : Object.values(output)[0]);
  } finally {
    process.removeListener('SIGINT', interrupted);
    process.removeListener('SIGTERM', interrupted);
    await closeClient(connection);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  runClient(process.argv.slice(2)).catch(reportClientError);
}
