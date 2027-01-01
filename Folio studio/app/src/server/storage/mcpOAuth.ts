import {scopeArgs,type Scope} from './accounts'
import {liveGrantJoins,readGrantColumns,type ReadGrant} from './mcp'

export const authorizationLifetime=10*60_000
export const accessLifetime=15*60_000
export const offlineLifetime=30*24*60*60_000

// Only the isolated local launcher installs these tables.
export async function prepareOAuth(db:D1Database){
  const statements=[
    `CREATE TABLE mcp_oauth_requests (
      hash TEXT PRIMARY KEY, client_id TEXT NOT NULL, redirect_uri TEXT NOT NULL,
      challenge TEXT NOT NULL, resource TEXT NOT NULL, state TEXT, scope TEXT NOT NULL,
      expires_at INTEGER NOT NULL, workspace_id TEXT, subject TEXT, issuer TEXT, proof_digest TEXT,
      preview_hash TEXT, project_id TEXT, revision_id TEXT, selection TEXT, approved_scope TEXT)`,
    `CREATE TABLE mcp_oauth_connections (
      id TEXT PRIMARY KEY REFERENCES mcp_local_grants(token_hash) ON DELETE CASCADE,
      client_id TEXT NOT NULL, redirect_uri TEXT NOT NULL, challenge TEXT NOT NULL,
      code_hash TEXT NOT NULL UNIQUE, code_expires_at INTEGER NOT NULL, exchanged_with TEXT,
      offline INTEGER NOT NULL, created_at INTEGER NOT NULL, last_used INTEGER)`,
    `CREATE TABLE mcp_oauth_tokens (
      hash TEXT PRIMARY KEY, connection_id TEXT NOT NULL REFERENCES mcp_oauth_connections(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('access','refresh')), expires_at INTEGER NOT NULL, rotated_with TEXT)`,
    'CREATE INDEX oauth_token_connection ON mcp_oauth_tokens(connection_id)',
    'CREATE INDEX oauth_grant_workspace ON mcp_local_grants(workspace_id)',
    `CREATE TRIGGER oauth_owner_inactive AFTER UPDATE OF active,subject,issuer ON memberships
      WHEN OLD.active<>NEW.active OR OLD.subject IS NOT NEW.subject OR OLD.issuer<>NEW.issuer BEGIN
      DELETE FROM mcp_oauth_requests WHERE workspace_id=OLD.workspace_id;
      DELETE FROM mcp_local_grants WHERE workspace_id=OLD.workspace_id;
    END`,
    `CREATE TRIGGER oauth_owner_removed BEFORE DELETE ON memberships BEGIN
      DELETE FROM mcp_oauth_requests WHERE workspace_id=OLD.workspace_id;
      DELETE FROM mcp_local_grants WHERE workspace_id=OLD.workspace_id;
    END`,
    `CREATE TRIGGER oauth_head_changed AFTER UPDATE OF head ON projects WHEN OLD.head IS NOT NEW.head BEGIN
      UPDATE mcp_local_grants SET revoked=1 WHERE workspace_id=OLD.workspace_id AND project_id=OLD.id AND revoked=0;
    END`
  ]
  await db.batch(statements.map(sql=>db.prepare(sql)))
}

export type AuthorizationRequest={
  clientId:string;redirectUri:string;challenge:string;resource:string;state:string|null;scope:string
}
type Pending=AuthorizationRequest & {
  workspaceId:string|null;actor:string|null;issuer:string|null;proofDigest:string|null
}
type ConsentOwner=Scope & {proofDigest?:string}

export async function startAuthorization(db:D1Database,hash:string,a:AuthorizationRequest){
  const now=Date.now()
  const [,insert]=await db.batch([
    db.prepare('DELETE FROM mcp_oauth_requests WHERE expires_at<=?').bind(now),
    db.prepare(`INSERT INTO mcp_oauth_requests(hash,client_id,redirect_uri,challenge,resource,state,scope,expires_at)
      SELECT ?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM mcp_oauth_requests WHERE client_id=?)<64`)
      .bind(hash,a.clientId,a.redirectUri,a.challenge,a.resource,a.state,a.scope,now+authorizationLifetime,a.clientId)
  ])
  return insert.meta.changes===1
}

export async function pending(db:D1Database,hash:string){
  return db.prepare(`SELECT client_id AS clientId,redirect_uri AS redirectUri,challenge,resource,state,scope,
    workspace_id AS workspaceId,subject AS actor,issuer,proof_digest AS proofDigest
    FROM mcp_oauth_requests WHERE hash=? AND expires_at>?`).bind(hash,Date.now()).first<Pending>()
}

const ownerGuard='EXISTS (SELECT 1 FROM memberships WHERE workspace_id=?1 AND subject=?2 AND issuer=?3 AND active=1)'
const pendingOwner='workspace_id=?1 AND subject=?2 AND issuer=?3 AND proof_digest=?4 AND hash=?5 AND expires_at>?6'
const ownerParams=(s:ConsentOwner,hash:string)=>[...scopeArgs(s),s.proofDigest??'',hash,Date.now()]
const savedHead=`EXISTS (SELECT 1 FROM projects p JOIN revisions r
  ON r.workspace_id=p.workspace_id AND r.project_id=p.id AND r.id=p.head AND r.snapshot_state='retained'
  WHERE p.workspace_id=?1 AND p.id=?8 AND p.head=?9)`

export async function saveConsent(db:D1Database,s:ConsentOwner,hash:string,previewHash:string,
    projectId:string,revisionId:string,selection:string,scope:string){
  const result=await db.prepare(`UPDATE mcp_oauth_requests SET workspace_id=?1,subject=?2,issuer=?3,proof_digest=?4,
    preview_hash=?7,project_id=?8,revision_id=?9,selection=?10,approved_scope=?11
    WHERE hash=?5 AND expires_at>?6 AND (workspace_id IS NULL OR (${pendingOwner}))
    AND ${ownerGuard} AND ${savedHead}`).bind(...ownerParams(s,hash),previewHash,projectId,revisionId,selection,scope).run()
  return result.meta.changes===1
}

export async function denyConsent(db:D1Database,s:ConsentOwner,hash:string){
  // Deny cancels the request regardless of which preview reached the browser.
  // Once bound, only the same owner and session proof can cancel it.
  const result=await db.prepare(`DELETE FROM mcp_oauth_requests WHERE hash=?5 AND expires_at>?6
    AND (workspace_id IS NULL OR (${pendingOwner})) AND ${ownerGuard}`)
    .bind(...ownerParams(s,hash)).run()
  return result.meta.changes===1
}

export async function approveConsent(db:D1Database,s:ConsentOwner,hash:string,previewHash:string,
    id:string,codeHash:string,alias:string){
  const args=[...ownerParams(s,hash),previewHash,id]
  const [,grant]=await db.batch([
    db.prepare(`DELETE FROM mcp_local_grants WHERE token_hash IN (
      SELECT g.token_hash FROM mcp_local_grants g JOIN mcp_oauth_connections c ON c.id=g.token_hash
      WHERE g.workspace_id=?1 AND g.subject=?2 AND g.issuer=?3 AND ${ownerGuard}
      AND (g.revoked=1 OR g.expires_at<=?4 OR (c.exchanged_with IS NULL AND c.code_expires_at<=?4)) LIMIT 64)`)
      .bind(...scopeArgs(s),args[5]),
    db.prepare(`INSERT INTO mcp_local_grants(token_hash,resource,workspace_id,subject,issuer,alias,scope,project_id,revision_id,selection,expires_at)
      SELECT ?8,resource,workspace_id,subject,issuer,?9,replace(approved_scope,' offline_access',''),
        project_id,revision_id,selection,?6+${authorizationLifetime}
      FROM mcp_oauth_requests a WHERE ${pendingOwner} AND preview_hash=?7 AND ${ownerGuard}
      AND EXISTS (SELECT 1 FROM projects p JOIN revisions r
        ON r.workspace_id=p.workspace_id AND r.project_id=p.id AND r.id=p.head AND r.snapshot_state='retained'
        WHERE p.workspace_id=a.workspace_id AND p.id=a.project_id AND p.head=a.revision_id)
      AND (SELECT count(*) FROM mcp_local_grants WHERE workspace_id=?1 AND revoked=0 AND expires_at>?6)<24`).bind(...args,alias),
    db.prepare(`INSERT INTO mcp_oauth_connections(id,client_id,redirect_uri,challenge,code_hash,code_expires_at,offline,created_at)
      SELECT ?8,client_id,redirect_uri,challenge,?9,?6+${authorizationLifetime},instr(approved_scope,' offline_access')>0,?6
      FROM mcp_oauth_requests WHERE hash=?5 AND EXISTS(SELECT 1 FROM mcp_local_grants WHERE token_hash=?8)`)
      .bind(...args,codeHash),
    db.prepare(`DELETE FROM mcp_oauth_requests WHERE hash=?1
      AND EXISTS(SELECT 1 FROM mcp_oauth_connections WHERE id=?2)`).bind(hash,id)
  ])
  return grant.meta.changes===1
}

const live='g.revoked=0 AND g.expires_at>?1 AND g.resource=?2'
const connectionsFrom=`FROM mcp_oauth_connections c JOIN mcp_local_grants g ON g.token_hash=c.id ${liveGrantJoins}`
type Tokens={accessHash:string;refreshHash:string}
type Issued={scope:string;expiresAt:number;offline:number}

export async function exchangeCode(db:D1Database,resource:string,clientId:string,codeHash:string,
    redirectUri:string,challenge:string,t:Tokens,scope:string|null){
  const now=Date.now()
  const [exchange,,,issued]=await db.batch([
    db.prepare(`UPDATE mcp_oauth_connections SET exchanged_with=?7
      WHERE code_hash=?4 AND redirect_uri=?5 AND challenge=?6 AND client_id=?3
      AND code_expires_at>?1 AND exchanged_with IS NULL
      AND EXISTS (SELECT 1 ${connectionsFrom} WHERE ${live} AND c.code_hash=?4 AND ${sameScope('?8')})`)
      .bind(now,resource,clientId,codeHash,redirectUri,challenge,t.accessHash,scope),
    db.prepare(`UPDATE mcp_local_grants SET expires_at=?2+(SELECT CASE WHEN offline=1 THEN ${offlineLifetime}
      ELSE ${accessLifetime} END FROM mcp_oauth_connections WHERE exchanged_with=?1)
      WHERE token_hash=(SELECT id FROM mcp_oauth_connections WHERE exchanged_with=?1)`).bind(t.accessHash,now),
    db.prepare(`INSERT INTO mcp_oauth_tokens
      SELECT ?1,c.id,'access',min(g.expires_at,?3+${accessLifetime}),NULL
        FROM mcp_oauth_connections c JOIN mcp_local_grants g ON g.token_hash=c.id WHERE c.exchanged_with=?1
      UNION ALL SELECT ?2,c.id,'refresh',g.expires_at,NULL
        FROM mcp_oauth_connections c JOIN mcp_local_grants g ON g.token_hash=c.id WHERE c.exchanged_with=?1 AND c.offline=1`)
      .bind(t.accessHash,t.refreshHash,now),
    issuedAccess(db,t.accessHash)
  ])
  return exchange.meta.changes===1?issued.results[0] as Issued:null
}

function issuedAccess(db:D1Database,hash:string){
  return db.prepare(`SELECT g.scope,c.offline,t.expires_at AS expiresAt FROM mcp_oauth_tokens t
    JOIN mcp_oauth_connections c ON c.id=t.connection_id JOIN mcp_local_grants g ON g.token_hash=c.id
    WHERE t.hash=?`).bind(hash)
}

function sameScope(param:string){
  return `(${param} IS NULL OR (${param}='offline_access' AND c.offline=1) OR
    ${param}=g.scope || CASE WHEN c.offline=1 THEN ' offline_access' ELSE '' END)`
}

export async function rotateRefresh(db:D1Database,resource:string,clientId:string,hash:string,t:Tokens,scope:string|null){
  const now=Date.now()
  const candidate=`SELECT 1 ${connectionsFrom} WHERE ${live} AND c.client_id=?3 AND c.offline=1
    AND c.id=mcp_oauth_tokens.connection_id AND ${sameScope('?6')}`
  const [rotation,,,issued]=await db.batch([
    db.prepare(`UPDATE mcp_oauth_tokens SET rotated_with=?5
      WHERE hash=?4 AND kind='refresh' AND expires_at>?1 AND rotated_with IS NULL AND EXISTS (${candidate})`)
      .bind(now,resource,clientId,hash,t.accessHash,scope),
    // A second use, including a simultaneous use, ends the family in this transaction.
    db.prepare(`UPDATE mcp_local_grants SET revoked=1 WHERE token_hash=(
      SELECT connection_id FROM mcp_oauth_tokens WHERE hash=?4 AND kind='refresh' AND expires_at>?1
      AND rotated_with<>?5 AND EXISTS (${candidate}))`).bind(now,resource,clientId,hash,t.accessHash,scope),
    db.prepare(`INSERT INTO mcp_oauth_tokens
      SELECT ?2,connection_id,'access',min(expires_at,?4+${accessLifetime}),NULL
      FROM mcp_oauth_tokens WHERE hash=?1 AND rotated_with=?2
      UNION ALL SELECT ?3,connection_id,'refresh',expires_at,NULL
      FROM mcp_oauth_tokens WHERE hash=?1 AND rotated_with=?2`).bind(hash,t.accessHash,t.refreshHash,now),
    issuedAccess(db,t.accessHash)
  ])
  return rotation.meta.changes===1?issued.results[0] as Issued:null
}

export async function oauthGrant(db:D1Database,hash:string,resource:string){
  return db.prepare(`SELECT ${readGrantColumns},c.id AS connectionId,t.expires_at AS tokenExpiry
    ${connectionsFrom} JOIN mcp_oauth_tokens t ON t.connection_id=c.id
    WHERE ${live} AND t.hash=?3 AND t.kind='access' AND t.expires_at>?1`)
    .bind(Date.now(),resource,hash).first<ReadGrant & {connectionId:string;tokenExpiry:number}>()
}

export async function markUsed(db:D1Database,id:string){
  await db.prepare('UPDATE mcp_oauth_connections SET last_used=max(coalesce(last_used,0),?) WHERE id=?')
    .bind(Date.now(),id).run()
}

export async function listConnections(db:D1Database,s:Scope,resource:string){
  const rows=await db.prepare(`SELECT c.id,c.client_id AS clientId,g.alias AS clientName,
    g.project_id AS projectId,g.revision_id AS revisionId,g.scope,g.selection,c.offline,
    c.created_at AS createdAt,c.last_used AS lastUsedAt,g.expires_at AS expiresAt
    ${connectionsFrom} WHERE g.workspace_id=?3 AND g.subject=?4 AND g.issuer=?5 AND ${live}
    AND c.exchanged_with IS NOT NULL ORDER BY c.created_at DESC,c.id LIMIT 24`)
    .bind(Date.now(),resource,...scopeArgs(s)).all()
  return rows.results
}

export async function revokeConnection(db:D1Database,s:Scope,resource:string,id:string){
  const result=await db.prepare(`UPDATE mcp_local_grants SET revoked=1 WHERE token_hash=?4 AND
    workspace_id=?1 AND subject=?2 AND issuer=?3 AND resource=?5 AND ${ownerGuard}
    AND EXISTS(SELECT 1 FROM mcp_oauth_connections WHERE id=?4 AND exchanged_with IS NOT NULL)`)
    .bind(...scopeArgs(s),id,resource).run()
  return result.meta.changes===1
}
