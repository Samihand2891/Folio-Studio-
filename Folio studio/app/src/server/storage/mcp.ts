import type {Scope} from './accounts'

// Only the disposable local harness installs these tables. No access to a
// saved design follows from a project id, an Access cookie or a tool argument.
export type ReadGrant = Scope & {
  alias:string
  projectId:string
  revisionId:string
  sourceDigest:string
  title:string
  updatedAt:number
  selection:string
  scope:string
  expiresAt:number
}

export const readGrantColumns=`g.workspace_id AS workspaceId, g.subject AS actor, g.issuer, g.alias,
    g.project_id AS projectId, g.revision_id AS revisionId, r.digest AS sourceDigest, g.selection, g.scope, g.expires_at AS expiresAt,
    p.title, p.updated_at AS updatedAt`
export const liveGrantJoins=`JOIN memberships m
      ON m.workspace_id=g.workspace_id AND m.issuer=g.issuer AND m.subject=g.subject AND m.active=1
    JOIN projects p ON p.workspace_id=g.workspace_id AND p.id=g.project_id AND p.head=g.revision_id
    JOIN revisions r ON r.workspace_id=p.workspace_id AND r.project_id=p.id AND r.id=p.head AND r.snapshot_state='retained'`

export async function liveGrant(db:D1Database, hash:string, resource:string) {
  return db.prepare(`SELECT ${readGrantColumns} FROM mcp_local_grants g ${liveGrantJoins}
    WHERE g.token_hash=? AND g.resource=? AND g.issuer='local' AND g.revoked=0 AND g.expires_at>?`)
    .bind(hash,resource,Date.now()).first<ReadGrant>()
}

// One atomic counter shared across grants in a workspace. Only a single
// expiring window per workspace, even when clients repeatedly reconnect.
export async function takeRead(db:D1Database,workspace:string,now:number){
  const minute=Math.floor(now/60000)
  const result=await db.prepare(`INSERT INTO mcp_read_windows VALUES(?,?,1)
    ON CONFLICT(workspace_id) DO UPDATE SET
    minute=excluded.minute, count=CASE WHEN minute=excluded.minute THEN count+1 ELSE 1 END
    WHERE minute<>excluded.minute OR count<60`).bind(workspace,minute).run()
  return result.meta.changes===1?0:60-Math.floor(now/1000)%60
}
