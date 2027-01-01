import assert from 'node:assert/strict'
import {connectFolio} from '../../tools/mcp-client'
import {sandbox} from '../../tools/mcp-local'
import {agentSnapshotGrantSchema,materializeCandidate,proposalReceiptSchema,type Design,type SubmitProposal} from '../../src/document'
import {createReview,digest,saveRevision} from '../../src/server'
import {authorize,resource} from '../../src/server/services/mcp'
import {applyStudioProposal,discardOwnerProposal,openOwnerProposal} from '../../src/server/services/mcp/proposals'
import {cleanupProposals,pendingProposalLimit,proposalLifetimeMs,proposalScope,takeWrite} from '../../src/server/storage/mcpProposals'

const {mf,b,grants:{A,B},outbound}=await sandbox(false,true)
const db=b.DB
const privateMarker=/PRIVATE_|private-contact|folio_local_|sandbox-|example\.invalid|body_key|token_hash|secret-marker/
const seedGrant=await db.prepare("SELECT selection FROM mcp_local_grants WHERE subject='A'").first<string>('selection')
assert.ok(seedGrant)
let revisionId=A.revisionId
const count=async()=>Number(await db.prepare('SELECT count(*) AS n FROM mcp_local_proposals').first('n'))
const retained=async()=>Number(await db.prepare('SELECT count(*) AS n FROM mcp_local_proposals WHERE body IS NOT NULL').first('n'))
const inventory=async()=>({
  data:await Promise.all(['projects','revisions','receipts','reviews','website_exports','checkpoints','assets','import_sessions']
    .map(table=>db.prepare('SELECT * FROM '+table+' ORDER BY rowid').all().then(r=>r.results))),
  files:(await b.BUCKET.list()).objects.map(o=>[o.key,o.etag])
})
const resetTraffic=async()=>{await db.batch(['mcp_read_windows','mcp_write_windows'].map(t=>db.prepare('DELETE FROM '+t)))}

const request=(extra:Partial<SubmitProposal>={}):SubmitProposal=>({
  contractVersion:1,projectId:A.projectId,baseRevisionId:revisionId,mutationId:crypto.randomUUID(),
  selection:A.home,layout:'editorial',lead:'transit',details:'linked-pages',preserve:['intro'],...extra
})

async function save(document:Design){
  const receipt=await saveRevision(b,A.s,A.projectId,{document,baseRevisionId:revisionId,mutationId:crypto.randomUUID()})
  revisionId=receipt.revisionId
}

// Reissue only in the disposable database after a real save fences the old grant.
async function regrant(edit?:(grant:ReturnType<typeof agentSnapshotGrantSchema.parse>)=>void){
  const grant=agentSnapshotGrantSchema.parse(JSON.parse(seedGrant!))
  grant.revisionId=revisionId
  edit?.(grant)
  await db.prepare('INSERT INTO mcp_local_grants VALUES(?,?,?,?,?,?,?,?,?,?,?,0)')
    .bind(await digest(A.token),resource,A.s.workspaceId,A.s.actor,A.s.issuer,'Proposer A',proposalScope,
      A.projectId,revisionId,JSON.stringify(grant),Date.now()+60*60*1000).run()
}

try{
  await createReview(b,A.s,A.projectId,{revisionId,mutationId:crypto.randomUUID()})
  const initial=await inventory()
  const a=await connectFolio(A.token)
  const other=await connectFolio(B.token)
  try{
    const call=async(name:string,args:Record<string,unknown>={},client=a)=>{
      const result=await client.callTool({name,arguments:args})
      assert.doesNotMatch(JSON.stringify(result),privateMarker)
      return {...result,structuredContent:result.structuredContent as Record<string,unknown>|undefined}
    }
    const submit=(args:Record<string,unknown>)=>call('folio_submit_proposal',args)
    const get=(proposalId:string)=>call('folio_get_proposal',{proposalId})
    const ok=async(response:ReturnType<typeof submit>)=>{
      const result=await response
      assert.ok(!result.isError,JSON.stringify(result.structuredContent))
      return proposalReceiptSchema.parse(result.structuredContent)
    }
    const fails=async(response:ReturnType<typeof submit>,code:string,path?:string)=>{
      const result=await response
      assert.equal(result.isError,true)
      assert.equal(result.structuredContent?.code,code)
      if(path)assert.equal(result.structuredContent?.path,path)
      return result.structuredContent
    }
    const tools=async(client:typeof a)=>(await client.listTools()).tools.map(t=>t.name).sort()
    const readTools=['folio_get_builder_contract','folio_get_design','folio_list_projects','folio_whoami']
    assert.deepEqual(await tools(a),[...readTools,'folio_get_proposal','folio_submit_proposal'].sort())
    assert.deepEqual(await tools(other),readTools)
    assert.deepEqual((await call('folio_whoami')).structuredContent?.scopes,['folio:read','folio:write'])
    assert.equal((await call('folio_get_builder_contract')).structuredContent?.mode,'proposals')
    assert.equal((await call('folio_get_builder_contract',{},other)).structuredContent?.mode,'read-only')

    const initialInput=request()
    const malformed=await fetch(resource,{
      method:'POST',headers:{authorization:'Bearer '+A.token,accept:'application/json, text/event-stream',
        'content-type':'application/json','mcp-protocol-version':'2026-07-28','mcp-method':'tools/call',
        'mcp-name':'folio_submit_proposal'},
      body:JSON.stringify({jsonrpc:'2.0',id:'missing-metadata',method:'tools/call',params:{
        name:'folio_submit_proposal',arguments:{...initialInput,contractVersion:2}
      }})
    })
    assert.equal(malformed.status,400)
    const malformedReply=await malformed.json() as {id:string,error:{code:number},result?:unknown}
    assert.equal(malformedReply.id,'missing-metadata')
    assert.equal(malformedReply.error.code,-32602)
    assert.equal(malformedReply.result,undefined)
    assert.equal(await db.prepare('SELECT count(*) AS n FROM mcp_write_windows').first('n'),0)

    for(const [patch,field] of [
      [{changes:[]},'arguments'],
      [{plan:'<script>secret-marker</script>'},'arguments'],
      [{services:['success']},'services'],
      [{outcomes:[{feature:'service',status:'ready'}]},'arguments'],
      [{lead:'<script>secret-marker</script>'},'lead'],
      [{contractVersion:2},'contractVersion']
    ] as const)await fails(submit({...initialInput,...patch}),'invalid_proposal',field)
    assert.equal(await count(),0)
    await fails(submit({...initialInput,projectId:B.projectId}),'not_found','projectId')
    await fails(submit({...initialInput,projectId:A.unshared.projectId}),'not_found','projectId')
    const stale=await fails(submit({...initialInput,baseRevisionId:B.revisionId}),'stale_revision','baseRevisionId')
    assert.equal(stale?.currentRevisionId,revisionId)
    await fails(submit({...initialInput,selection:'work'}),'not_found','selection')
    await fails(submit({...initialInput,lead:'linked'}),'not_found','lead')
    await fails(submit({...initialInput,preserve:['projects']}),'protected_target','selection')
    assert.equal(await count(),0)
    await resetTraffic()

    const [receipt,duplicate]=await Promise.all([ok(submit(initialInput)),ok(submit(initialInput))])
    assert.deepEqual(duplicate,receipt)
    assert.equal(await count(),1)
    assert.equal(receipt.status,'needs-input')
    assert.equal(receipt.affected.newPages,2)
    assert.ok(receipt.outcomes.some(o=>o.feature==='detail'&&o.targetId==='river'&&o.status==='needs-input'))
    assert.ok(receipt.outcomes.some(o=>o.feature==='return'&&o.status==='ready'))
    assert.deepEqual(await ok(get(receipt.proposalId)),receipt)
    assert.deepEqual(await ok(submit(Object.fromEntries(Object.entries(initialInput).reverse()))),receipt)
    await fails(submit({...initialInput,layout:'compact'}),'replay','mutationId')
    await fails(get(crypto.randomUUID()),'not_found','proposalId')
    await assert.rejects(openOwnerProposal(b,B.s,receipt.proposalId),{code:'not_found'})
    await assert.rejects(discardOwnerProposal(b,B.s,receipt.proposalId),{code:'not_found'})
    await assert.rejects(openOwnerProposal(b,{...A.s,local:false},receipt.proposalId),{code:'not_found'})

    const owner=await openOwnerProposal(b,A.s,receipt.proposalId)
    assert.equal(owner.sourceDigest,await db.prepare('SELECT digest FROM revisions WHERE id=?').bind(revisionId).first('digest'))
    assert.deepEqual(owner.protectedIds,['intro'])
    assert.deepEqual(owner.receipt,receipt)
    const candidate=materializeCandidate(A.doc,owner.changes)
    assert.deepEqual(candidate.nodes.intro,A.doc.nodes.intro)
    assert.deepEqual(candidate.private,A.doc.private)
    assert.deepEqual(candidate.records,A.doc.records)
    assert.deepEqual(candidate.nodes.linked,A.doc.nodes.linked)
    assert.deepEqual(candidate.site.theme,A.doc.site.theme)
    assert.equal(candidate.nodes.projects.children.find(id=>candidate.nodes[id].kind!=='heading'),'transit')
    const transitLink=candidate.nodes.transit.link
    assert.equal(transitLink?.kind,'page')
    if(transitLink?.kind==='page')assert.ok(owner.document.pages[transitLink.pageId])
    const persisted=await db.prepare('SELECT body,bytes,expires_at AS expiresAt FROM mcp_local_proposals WHERE id=?')
      .bind(receipt.proposalId).first<{body:string,bytes:number,expiresAt:number}>()
    assert.ok(persisted&&persisted.bytes>Buffer.byteLength(persisted.body))
    assert.doesNotMatch(persisted.body,privateMarker)
    assert.ok(persisted.expiresAt>Date.now()+proposalLifetimeMs-10000)

    const compact=await ok(submit(request({layout:'compact',details:'none',services:['booking','messaging','payments','live-data']})))
    assert.equal(compact.status,'needs-input')
    assert.equal(compact.affected.newPages,0)
    assert.equal(compact.outcomes.filter(o=>o.feature==='service'&&o.status==='unavailable').length,4)
    assert.deepEqual(await inventory(),initial)

    await discardOwnerProposal(b,A.s,receipt.proposalId)
    await discardOwnerProposal(b,A.s,receipt.proposalId)
    assert.equal(await retained(),1)
    await fails(get(receipt.proposalId),'not_found')
    await fails(submit(initialInput),'not_found')
    await fails(submit({...initialInput,layout:'compact'}),'replay')
    await assert.rejects(openOwnerProposal(b,A.s,receipt.proposalId),{code:'not_found'})
    assert.equal(await count(),2)

    // Expiry fences access before cleanup. An injected D1 failure rolls the
    // cleanup transaction back and the next pass releases the body bytes.
    await db.prepare('UPDATE mcp_local_proposals SET expires_at=1 WHERE id=?').bind(compact.proposalId).run()
    await fails(get(compact.proposalId),'proposal_expired')
    await assert.rejects(openOwnerProposal(b,A.s,compact.proposalId),{code:'not_found'})
    await db.prepare(`CREATE TRIGGER block_proposal_cleanup BEFORE UPDATE OF body ON mcp_local_proposals
      WHEN NEW.body IS NULL BEGIN SELECT RAISE(ABORT,'injected cleanup failure'); END`).run()
    await assert.rejects(cleanupProposals(db))
    assert.equal(await retained(),1)
    await db.prepare('DROP TRIGGER block_proposal_cleanup').run()
    await cleanupProposals(db)
    assert.equal(await retained(),0)
    assert.equal(await count(),2)

    await resetTraffic()
    // Inject an occupied storage budget through the existing accounting table.
    await db.prepare(`INSERT INTO import_sessions(workspace_id,actor,id,mutation_id,body_key,digest,expires_at,state,body_bytes)
      VALUES(?,?,'capacity','capacity','capacity','capacity',?,'staged',1073741824)`)
      .bind(A.s.workspaceId,A.s.actor,Date.now()+60000).run()
    try{await fails(submit(request()),'limit_exceeded')}
    finally{await db.prepare("DELETE FROM import_sessions WHERE workspace_id=? AND id='capacity'").bind(A.s.workspaceId).run()}
    assert.equal(await retained(),0)
    const minute=Date.now()
    await db.prepare('UPDATE mcp_write_windows SET minute=?, count=1 WHERE workspace_id=?')
      .bind(Math.floor(minute/60000),A.s.workspaceId).run()
    const lastWrite=await Promise.all(Array.from({length:6},()=>takeWrite(db,A.s.workspaceId,minute)))
    assert.equal(lastWrite.filter(n=>n===0).length,5)
    assert.equal(lastWrite.filter(n=>n>0).length,1)
    await resetTraffic()

    for(let index=0;index<pendingProposalLimit-1;index++){
      if(index%5===0)await resetTraffic()
      await ok(submit(request({details:'none'})))
    }
    await resetTraffic()
    const competed=await Promise.all([submit(request()),submit(request({layout:'compact'}))])
    assert.equal(competed.filter(r=>!r.isError).length,1)
    assert.equal(competed.find(r=>r.isError)?.structuredContent?.code,'limit_exceeded')
    assert.equal(await retained(),pendingProposalLimit)
    assert.deepEqual(await inventory(),initial)

    await db.prepare("UPDATE mcp_local_grants SET revoked=1 WHERE subject='A'").run()
    assert.equal(await count(),0)
    assert.equal((await authorize(b,'Bearer '+A.token)).status,401)
    await cleanupProposals(db)
    await regrant()
    await resetTraffic()
    const closing=await ok(submit(request()))
    await db.prepare("UPDATE memberships SET active=0 WHERE subject='A'").run()
    assert.equal(await count(),0)
    await assert.rejects(openOwnerProposal(b,A.s,closing.proposalId),{code:'not_found'})
    await db.prepare("UPDATE memberships SET active=1 WHERE subject='A'").run()
    assert.equal((await authorize(b,'Bearer '+A.token)).status,401)
    assert.deepEqual(await inventory(),initial)

    for(const restriction of ['lock','phone','protection','placement','field','destination'] as const){
      const doc=structuredClone(A.doc)
      const ancestry=['lock','phone','protection'].includes(restriction)
      if(ancestry){
        const {projects}=doc.nodes
        doc.nodes['projects-list']={...projects,id:'projects-list',kind:'group',anchor:undefined}
        doc.nodes.projects={...projects,children:['projects-list'],layout:{}}
        if(restriction==='lock')doc.nodes.projects.locked=true
        if(restriction==='phone')doc.nodes.projects.phone={gap:12}
      }
      await save(doc)
      await resetTraffic()
      await regrant(grant=>{
        const page=grant.pages[0]
        if(ancestry)page.placementIds.push('projects-list')
        if(restriction==='protection')grant.protectedIds.push('projects')
        if(restriction==='placement')page.placementIds=page.placementIds.filter(id=>id!=='orchard')
        if(restriction==='field')page.placementFields!.push({nodeId:'transit',fields:['layout','title']})
        if(restriction==='destination')page.fields=page.fields.filter(field=>field!=='destinations')
      })
      const before=await inventory()
      await fails(submit(request()),ancestry?'protected_target':'forbidden_scope')
      assert.equal(await count(),0)
      assert.deepEqual(await inventory(),before)
    }

    // Interleave a real save, revoke or abort with the saved document read.
    for(const action of ['save','revoke','cancel'] as const){
      if(action==='cancel')await cleanupProposals(db)
      await save(A.doc)
      await regrant()
      await resetTraffic()
      const abort=new AbortController()
      const bucket=new Proxy(b.BUCKET,{get(target,property){
        if(property!=='get')return Reflect.get(target,property)
        return async(key:string)=>{
          const object=await target.get(key)
          if(action==='save')await save(A.doc)
          if(action==='revoke')await db.prepare("UPDATE mcp_local_grants SET revoked=1 WHERE subject='A'").run()
          if(action==='cancel')abort.abort()
          return object
        }
      }})
      const access=await authorize({...b,BUCKET:bucket},'Bearer '+A.token)
      assert.equal(access.status,200)
      assert.ok(access.reader.proposals)
      await assert.rejects(access.reader.proposals.submit(request(),abort.signal),
        {code:action==='cancel'?'cancelled':'not_found'})
      assert.equal(await count(),0)
    }

    await resetTraffic()
    const expiring=await ok(submit(request()))
    await cleanupProposals(db,Date.now()+3600001)
    assert.equal(await count(),0)
    assert.equal((await authorize(b,'Bearer '+A.token)).status,401)
    await assert.rejects(openOwnerProposal(b,A.s,expiring.proposalId),{code:'not_found'})

    // Invalidate an opened proposal while the R2 stage is completing. The
    // next SQL batch must save neither a new revision nor a checkpoint.
    for(const action of ['revoke','discard','save'] as const){
      await resetTraffic()
      await regrant()
      const pending=await ok(submit(request({details:'none'})))
      const opened=await openOwnerProposal(b,A.s,pending.proposalId)
      const mutationId=crypto.randomUUID(),base=revisionId
      const bucket=new Proxy(b.BUCKET,{get(target,property){
        if(property!=='put')return Reflect.get(target,property)
        return async(...args:Parameters<R2Bucket['put']>)=>{
          const staged=await target.put(...args)
          if(action==='revoke')
            await db.prepare('UPDATE mcp_local_grants SET revoked=1 WHERE workspace_id=?').bind(A.s.workspaceId).run()
          else if(action==='discard')await discardOwnerProposal(b,A.s,pending.proposalId)
          else await save(A.doc)
          return staged
        }
      }})
      await assert.rejects(applyStudioProposal({...b,BUCKET:bucket},A.s,A.projectId,pending.proposalId,resource,{
        baseRevisionId:base,sourceDigest:opened.sourceDigest,mutationId,protectedIds:[]
      }),{code:'proposal-changed'})
      assert.equal(await db.prepare('SELECT head FROM projects WHERE id=?').bind(A.projectId).first('head'),revisionId)
      assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM receipts WHERE mutation_id=?').bind(mutationId).first('n'),0)
      assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM checkpoints WHERE mutation_id=?').bind(mutationId).first('n'),0)
      await db.prepare('DELETE FROM mcp_local_grants WHERE workspace_id=?').bind(A.s.workspaceId).run()
    }
    await resetTraffic()
    await regrant()
    const concurrent=await ok(submit(request({details:'none'})))
    const opened=await openOwnerProposal(b,A.s,concurrent.proposalId)
    const applyInput={baseRevisionId:revisionId,sourceDigest:opened.sourceDigest,mutationId:crypto.randomUUID(),protectedIds:[]}
    await assert.rejects(applyStudioProposal(b,A.s,A.projectId,concurrent.proposalId,resource,{
      ...applyInput,sourceDigest:'0'.repeat(64)
    }),{code:'proposal-changed'})
    const apply=()=>applyStudioProposal(b,A.s,A.projectId,concurrent.proposalId,resource,applyInput)
    const [first,retry]=await Promise.all([apply(),apply()])
    assert.deepEqual(first,retry)
    assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM checkpoints WHERE mutation_id=?')
      .bind(applyInput.mutationId).first('n'),1)
    assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM receipts WHERE mutation_id=?')
      .bind(applyInput.mutationId).first('n'),1)
    assert.equal(outbound(),0)
    console.log('Isolated Worker proposals passed validation, receipt races, scope, quotas, owner lifecycle, expiry, adoption fences and zero outbound calls.')
  }finally{await Promise.all([a.close(),other.close()])}
}finally{await mf.dispose()}
