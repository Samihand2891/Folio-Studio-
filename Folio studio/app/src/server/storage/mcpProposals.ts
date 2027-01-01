import {storageBytes} from './assets'
import {scopeArgs,type Scope} from './accounts'
import type {ReadGrant} from './mcp'

export const proposalScope='folio:read folio:write'
export const proposalRequestsPerMinute=6
export const pendingProposalLimit=24
export const proposalLifetimeMs=24*60*60*1000
const holdBytes=1024 // reserve for row identifiers, digest, times and retry tombstone
const proposalBytes='(SELECT COALESCE(SUM(bytes),0) FROM mcp_local_proposals WHERE workspace_id=?1)'
const proposalQuotaBytes='('+storageBytes+'+'+proposalBytes+')'
const current=`FROM mcp_local_grants g JOIN memberships m
  ON m.workspace_id=g.workspace_id AND m.subject=g.subject AND m.issuer=g.issuer AND m.active=1
  JOIN projects p ON p.workspace_id=g.workspace_id AND p.id=g.project_id AND p.head=g.revision_id
  JOIN revisions r ON r.workspace_id=p.workspace_id AND r.project_id=p.id AND r.id=p.head AND r.snapshot_state='retained'
  WHERE g.scope='${proposalScope}' AND g.revoked=0`

// The launcher installs this schema in the disposable simulator only. Ownership,
// scope and revision are checked in the INSERT itself, after the R2 read.
export async function prepareProposals(db:D1Database){
  const sql=[
    'CREATE TABLE mcp_write_windows (workspace_id TEXT PRIMARY KEY, minute INTEGER, count INTEGER)',
    `CREATE TABLE mcp_local_proposals (
      workspace_id TEXT NOT NULL, subject TEXT NOT NULL, issuer TEXT NOT NULL,
      token_hash TEXT NOT NULL REFERENCES mcp_local_grants(token_hash) ON DELETE CASCADE,
      project_id TEXT NOT NULL, revision_id TEXT NOT NULL, source_digest TEXT NOT NULL,
      id TEXT PRIMARY KEY, mutation_id TEXT NOT NULL, request_digest TEXT NOT NULL,
      expires_at INTEGER NOT NULL, body TEXT, body_digest TEXT, bytes INTEGER NOT NULL,
      CHECK ((body IS NULL)=(body_digest IS NULL)),
      UNIQUE(workspace_id,subject,issuer,token_hash,project_id,mutation_id))`,
    'CREATE INDEX mcp_proposal_grant ON mcp_local_proposals(token_hash)',
    `CREATE TRIGGER mcp_grant_change AFTER UPDATE ON mcp_local_grants BEGIN
       DELETE FROM mcp_local_proposals WHERE token_hash=OLD.token_hash;
     END`,
    `CREATE TRIGGER mcp_owner_change AFTER UPDATE OF active,subject,issuer ON memberships
     WHEN OLD.active<>NEW.active OR OLD.subject IS NOT NEW.subject OR OLD.issuer<>NEW.issuer BEGIN
       DELETE FROM mcp_local_grants WHERE workspace_id=OLD.workspace_id AND scope='${proposalScope}';
     END`,
    `CREATE TRIGGER mcp_owner_removal AFTER DELETE ON memberships BEGIN
       DELETE FROM mcp_local_grants WHERE workspace_id=OLD.workspace_id AND scope='${proposalScope}';
     END`,
    `CREATE TRIGGER mcp_head_change AFTER UPDATE OF head ON projects WHEN OLD.head IS NOT NEW.head BEGIN
       DELETE FROM mcp_local_grants WHERE workspace_id=OLD.workspace_id AND project_id=OLD.id AND scope='${proposalScope}';
     END`
  ]
  await db.batch(sql.map(statement=>db.prepare(statement)))
}

export async function takeWrite(db:D1Database,workspace:string,now:number){
  const result=await db.prepare(`INSERT INTO mcp_write_windows VALUES(?,?,1)
    ON CONFLICT(workspace_id) DO UPDATE SET
    minute=excluded.minute, count=CASE WHEN minute=excluded.minute THEN count+1 ELSE 1 END
    WHERE minute<>excluded.minute OR count<${proposalRequestsPerMinute}`).bind(workspace,Math.floor(now/60000)).run()
  return result.meta.changes===1?0:60-Math.floor(now/1000)%60
}

export type StoredProposal={
  id:string,mutationId:string,requestDigest:string,expiresAt:number,body:string|null,bodyDigest:string|null,sourceDigest:string
}
export type GrantBinding={g:ReadGrant,hash:string,resource:string,tokenExpiry:number}
const bound=`${current} AND g.workspace_id=?1 AND g.subject=?2 AND g.issuer=?3 AND g.token_hash=?4
  AND g.resource=?5 AND g.project_id=?6 AND g.revision_id=?7 AND g.selection=?8 AND g.expires_at=?9 AND g.expires_at>?10`
const params=({g,hash,resource}:GrantBinding)=>[...scopeArgs(g),hash,resource,g.projectId,g.revisionId,g.selection,g.expiresAt,Date.now()]
const fields=`q.id, q.mutation_id AS mutationId,q.request_digest AS requestDigest,q.expires_at AS expiresAt,
  q.body,q.body_digest AS bodyDigest,q.source_digest AS sourceDigest`
const matches=`AND q.token_hash=g.token_hash AND q.workspace_id=g.workspace_id AND q.subject=g.subject
  AND q.issuer=g.issuer AND q.project_id=g.project_id AND q.revision_id=g.revision_id AND q.source_digest=r.digest`

export async function readProposal(db:D1Database,grant:GrantBinding,by:'id'|'mutation_id',id:string){
  if(grant.tokenExpiry<=Date.now())return null
  return db.prepare(`SELECT ${fields} FROM mcp_local_proposals q WHERE q.${by}=?11 AND EXISTS(SELECT 1 ${bound} ${matches})`)
    .bind(...params(grant),id).first<StoredProposal>()
}

export async function insertProposal(db:D1Database,grant:GrantBinding,row:StoredProposal,bytes:number){
  await db.prepare(`INSERT INTO mcp_local_proposals
    SELECT g.workspace_id,g.subject,g.issuer,g.token_hash,g.project_id,g.revision_id,r.digest,?11,?12,?13,?14,?15,?16,?17
    ${bound} AND ?19>?10 AND r.digest=?18 AND ?14>?10 AND ${proposalQuotaBytes}+?17<=1073741824
    AND (SELECT count(*) FROM mcp_local_proposals WHERE workspace_id=?1 AND body IS NOT NULL AND expires_at>?10)<${pendingProposalLimit}
    ON CONFLICT DO NOTHING`).bind(...params(grant),row.id,row.mutationId,row.requestDigest,row.expiresAt,
      row.body,row.bodyDigest,bytes+holdBytes,row.sourceDigest,grant.tokenExpiry).run()
}

// Only a verified studio Session can reach these service helpers. No MCP tool
// can retrieve the private body or discard another pending proposal.
export async function ownerProposal(db:D1Database,s:Scope,id:string,resource:string){
  return db.prepare(`SELECT ${fields},g.selection,g.alias AS clientName,g.project_id AS projectId,g.revision_id AS revisionId
    FROM mcp_local_proposals q JOIN mcp_local_grants g ON g.token_hash=q.token_hash
    WHERE q.workspace_id=?1 AND q.subject=?2 AND q.issuer=?3 AND q.id=?4 AND q.body IS NOT NULL AND q.expires_at>?5
      AND EXISTS(SELECT 1 ${current} AND g.resource=?6 AND g.expires_at>?5 ${matches})`)
    .bind(...scopeArgs(s),id,Date.now(),resource).first<StoredProposal & {selection:string,clientName:string,projectId:string,revisionId:string}>()
}

export async function ownerProposals(db:D1Database,s:Scope,projectId:string,resource:string){
  const rows=await db.prepare(`SELECT q.id AS proposalId,q.revision_id AS baseRevisionId,
      q.expires_at AS expiresAt,g.alias AS clientName
    FROM mcp_local_proposals q JOIN mcp_local_grants g ON g.token_hash=q.token_hash
    WHERE q.workspace_id=?1 AND q.subject=?2 AND q.issuer=?3 AND q.project_id=?4
      AND q.body IS NOT NULL AND q.expires_at>?5
      AND EXISTS(SELECT 1 ${current} AND g.resource=?6 AND g.expires_at>?5 ${matches})
    ORDER BY q.expires_at DESC,q.id LIMIT ${pendingProposalLimit}`)
    .bind(...scopeArgs(s),projectId,Date.now(),resource).all<{
      proposalId:string,baseRevisionId:string,expiresAt:number,clientName:string
    }>()
  return rows.results
}

// Uses the same owner/head predicates as inbox reads, inside the head update.
export const proposalCommitGuard=`AND EXISTS(SELECT 1 FROM mcp_local_proposals q
  JOIN mcp_local_grants g ON g.token_hash=q.token_hash
  WHERE q.workspace_id=?1 AND q.subject=?2 AND q.issuer=?3 AND q.project_id=?4 AND q.revision_id=?5
  AND q.id=?14 AND q.body IS NOT NULL AND q.body_digest=?15 AND q.expires_at>?8
  AND EXISTS(SELECT 1 ${current} AND g.resource=?16 AND g.expires_at>?8 ${matches}))`

const clear=`UPDATE mcp_local_proposals AS q SET body=NULL,body_digest=NULL,bytes=${holdBytes}`
export async function discardProposal(db:D1Database,s:Scope,id:string,resource:string,projectId?:string){
  const result=await db.prepare(`${clear}
    WHERE q.workspace_id=?1 AND q.subject=?2 AND q.issuer=?3 AND q.id=?4 AND q.expires_at>?5
      AND (?7 IS NULL OR q.project_id=?7)
      AND EXISTS(SELECT 1 ${current} AND g.resource=?6 AND g.expires_at>?5 ${matches})`)
    .bind(...scopeArgs(s),id,Date.now(),resource,projectId??null).run()
  return result.meta.changes===1
}

// Deleting a grant cascades to all associated data. An expired or discarded
// proposal keeps only an opaque replay guard until that grant ends.
export async function cleanupProposals(db:D1Database,now=Date.now()){
  await db.batch([
    db.prepare("DELETE FROM mcp_local_grants WHERE (expires_at<=? OR revoked<>0) AND scope=?").bind(now,proposalScope),
    db.prepare(`${clear} WHERE expires_at<=? AND body IS NOT NULL`).bind(now)
  ])
}
