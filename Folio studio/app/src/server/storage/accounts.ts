export type Identity = {actor:string,issuer:string,email:string}
export type Scope = Pick<Identity,'actor'|'issuer'> & {workspaceId:string}

export async function bindInvite(db:D1Database, identity:Identity) {
  const {actor,issuer,email}=identity
  const existing=()=>db.prepare('SELECT workspace_id FROM memberships WHERE issuer=? AND subject=? AND active=1')
    .bind(issuer,actor).first<string>('workspace_id')
  const known=await existing()
  if(known)return known
  await db.prepare(`UPDATE memberships SET subject=?1 WHERE issuer=?2 AND active=1
    AND subject IS NULL AND email=?3 AND NOT EXISTS
      (SELECT 1 FROM memberships WHERE issuer=?2 AND subject=?1)`)
    .bind(actor,issuer,email).run()
  // A concurrent request can win first binding for this same identity.
  return existing()
}
export const activeOwner = 'SELECT 1 FROM memberships WHERE workspace_id=?1 AND subject=?2 AND issuer=?3 AND active=1'
export const scopeArgs = (s:Scope)=>[s.workspaceId,s.actor,s.issuer]
export async function active(db:D1Database,scope:Scope){
  return !!await db.prepare(activeOwner).bind(...scopeArgs(scope)).first()
}
