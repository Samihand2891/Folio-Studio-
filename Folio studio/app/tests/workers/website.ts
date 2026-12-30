import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {getPlatformProxy} from 'wrangler'
import {POST} from '../../src/pages/api/projects/[projectId]/candidates'
import {createProject,createReview,getProject,saveRevision,type Bindings,type Session} from '../../src/server'
import {materializeCandidate,projectVisitor,refinementPlan,type WebsiteCandidate} from '../../src/document'
import {brief,cases,roughOutline} from '../fixtures/website'

const {env:b,dispose}=await getPlatformProxy<Bindings>({persist:false})
const session=(actor:string):Session=>({actor,issuer:'local',workspaceId:'workspace-'+actor,local:true,csrf:'test'})
const owner=session('first'),other=session('second')
const source=roughOutline()
const normalized=(data:unknown)=>JSON.parse(JSON.stringify(data))

// Interleave a real update or abort between the authorized DB read and R2
// return. The database, stored revision and its original bytes stay real.
function duringRead(action:()=>Promise<unknown>|void):Bindings{
  return {...b,BUCKET:new Proxy(b.BUCKET,{get(target,key){
    if(key==='get')return async(name:string)=>{
      const obj=await target.get(name)
      await action()
      return obj
    }
    const value=Reflect.get(target,key)
    return typeof value==='function'?value.bind(target):value
  }})}
}
try{
  for(const file of readdirSync('migrations').filter(f=>f.endsWith('.sql')).sort()){
    for(const sql of readFileSync('migrations/'+file,'utf8').split(/;\s*(?=CREATE |ALTER )/)){
      if(sql.trim())await b.DB.prepare(sql).run()
    }
  }
  for(const s of [owner,other]){
    await b.DB.prepare("INSERT INTO memberships VALUES (?,'local',?,?,1)").bind(s.workspaceId,s.actor+'@example.invalid',s.actor).run()
  }
  const {projectId,revisionId}=await createProject(b,owner,{title:source.site.title,document:source,mutationId:crypto.randomUUID()})
  const base={requestId:crypto.randomUUID(),baseRevisionId:revisionId,plan:brief(source,cases[0])}
  const call=async(input:unknown=base,s=owner,bindings=b,signal?:AbortSignal,id=projectId)=>{
    const request=new Request('http://local/api/projects/'+id+'/candidates',{
      method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input),signal
    })
    const response=await POST({locals:{bindings,session:s},params:{projectId:id},request} as Parameters<typeof POST>[0])
    assert.equal(response.status,200)
    return await response.json() as WebsiteCandidate
  }
  const inventory=async()=>({
    tables:await Promise.all(['projects','revisions','receipts','reviews','website_exports'].map(t=>b.DB.prepare('SELECT COUNT(*) AS n FROM '+t).first('n'))),
    objects:(await b.BUCKET.list()).objects.map(o=>[o.key,o.etag]),
    head:await getProject(b,owner,projectId)
  })
  const before=await inventory()
  const result=await call()
  assert(result.complete)
  assert.equal(result.engine,'local-editorial-v1')
  assert.equal(result.baseRevisionId,revisionId)
  assert.equal(result.projectId,projectId)
  assert.equal(result.requestId,base.requestId)
  assert(!JSON.stringify(result).includes('PRIVATE_'))
  assert.deepEqual(await call(),result)
  const alternate=await call({...base,plan:brief(source,cases[1])})
  assert.notEqual(alternate.planDigest,result.planDigest)
  assert.notEqual(alternate.candidateId,result.candidateId)
  assert.notEqual((await call({...base,requestId:crypto.randomUUID()})).candidateId,result.candidateId)
  const adopted=materializeCandidate(source,result.changes)
  assert.deepEqual(normalized(projectVisitor(adopted).document),result.document)
  await assert.rejects(call(base,other),{status:404})
  await assert.rejects(call(base,owner,b,undefined,crypto.randomUUID()),{status:404})
  await assert.rejects(call({...base,baseRevisionId:crypto.randomUUID()}),{status:409,code:'candidate-stale'})
  for(const field of [{document:source},{changes:result.changes},{workspaceId:owner.workspaceId},{provider:'provider'},{prompt:'PRIVATE_'}]){
    await assert.rejects(call({...base,...field}),{status:422,code:'candidate-input'})
  }
  for(const plan of [{scope:'other'},{protected:['other']},{routes:[{...base.plan.routes[0],id:'other'}]}]){
    await assert.rejects(call({...base,plan:{...base.plan,...plan}}),{status:422,code:'candidate-map'})
  }
  for(const plan of [{version:2},{brief:''},{brief:'a'.repeat(8001)},{html:'<script>'}]){
    await assert.rejects(call({...base,plan:{...base.plan,...plan}}),{status:422,code:'candidate-input'})
  }
  await assert.rejects(call({blob:'x'.repeat(512*1024)}),{status:413})
  await assert.rejects(call(base,owner,b,AbortSignal.abort()),{status:409,code:'candidate-cancelled'})
  const abort=new AbortController()
  await assert.rejects(call(base,owner,duringRead(()=>abort.abort()),abort.signal),{status:409,code:'candidate-cancelled'})
  assert.deepEqual(await inventory(),before)
  console.log('W02 read-only candidate endpoint, deterministic binding, isolation, caps, preflight and in-flight cancellation passed.')

  const changing=duringRead(()=>saveRevision(b,owner,projectId,{baseRevisionId:revisionId,document:adopted,mutationId:crypto.randomUUID()}))
  await assert.rejects(call(base,owner,changing),{status:409,code:'candidate-stale'})
  await assert.rejects(call(),{status:409,code:'candidate-stale'})
  const saved=await getProject(b,owner,projectId)
  assert.notEqual(saved.revisionId,revisionId)
  assert.deepEqual(saved.document,normalized(adopted))
  const review=await createReview(b,owner,projectId,{mutationId:crypto.randomUUID(),revisionId:saved.revisionId})
  assert.deepEqual(normalized(review.document),result.document)
  assert.deepEqual(review.routes,result.routes)

  const locked=structuredClone(saved.document)
  locked.nodes.intro.locked=true
  await saveRevision(b,owner,projectId,{baseRevisionId:saved.revisionId,document:locked,mutationId:crypto.randomUUID()})
  const accepted=await getProject(b,owner,projectId)
  const followup={baseRevisionId:accepted.revisionId,requestId:crypto.randomUUID(),
    plan:refinementPlan(accepted.document,'projects','compact',['intro','palette'])}
  const untouched=await inventory()
  const compact=await call(followup)
  assert(compact.complete)
  assert.deepEqual(await call(followup),compact)
  assert.equal(compact.baseRevisionId,accepted.revisionId)
  assert.deepEqual(compact.affected.pageIds,[source.site.homeId])
  assert(!compact.affected.theme)
  assert.deepEqual(compact.routes,result.routes)
  assert(!JSON.stringify(compact).includes('PRIVATE_'))
  const cards=await call({...followup,plan:refinementPlan(accepted.document,'projects','cards',['intro','palette'])})
  assert.notEqual(cards.planDigest,compact.planDigest)
  assert.notEqual(cards.candidateId,compact.candidateId)
  await assert.rejects(call(followup,other),{status:404})
  await assert.rejects(call({...followup,baseRevisionId:saved.revisionId}),{status:409,code:'candidate-stale'})
  await assert.rejects(call({...followup,changes:[{kind:'updateNode',id:'name',changes:{layout:{}}}]}),{status:422,code:'candidate-input'})
  await assert.rejects(call({...followup,plan:{...followup.plan,scope:'intro'}}),{status:422,code:'candidate-map'})
  const cancel=new AbortController()
  await assert.rejects(call(followup,owner,duringRead(()=>cancel.abort()),cancel.signal),{status:409,code:'candidate-cancelled'})
  assert.deepEqual(await inventory(),untouched)

  const refined=materializeCandidate(accepted.document,compact.changes)
  assert.deepEqual(refined.nodes.intro,locked.nodes.intro)
  assert.deepEqual(refined.private,locked.private)
  assert.deepEqual(refined.records,locked.records)
  const applying=duringRead(()=>saveRevision(b,owner,projectId,{baseRevisionId:accepted.revisionId,document:refined,mutationId:crypto.randomUUID()}))
  await assert.rejects(call(followup,owner,applying),{status:409,code:'candidate-stale'})
  await assert.rejects(call(followup),{status:409,code:'candidate-stale'})
  const latest=await getProject(b,owner,projectId)
  assert.deepEqual(latest.document,normalized(refined))
  const checked=await createReview(b,owner,projectId,{mutationId:crypto.randomUUID(),revisionId:latest.revisionId})
  assert.deepEqual(normalized(checked.document),compact.document)
  assert.deepEqual(checked.routes,compact.routes)
  console.log('W04 saved refinement, protected header, no-write retry, cancellation, stale and foreign rejection, and Review parity passed.')
  const revoke=duringRead(()=>b.DB.prepare('UPDATE memberships SET active=0 WHERE workspace_id=?').bind(owner.workspaceId).run())
  await assert.rejects(call({...base,baseRevisionId:latest.revisionId},owner,revoke),{status:403})
  console.log('W02 concurrent save rejection, independent synthetic replay, Review parity and mid-read revocation passed.')
}finally{await dispose()}
