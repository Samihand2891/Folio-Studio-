import {getPlatformProxy} from 'wrangler'
import {readFileSync,readdirSync,writeFileSync,unlinkSync} from 'node:fs'
import assert from 'node:assert/strict'
import {DELETE as closeRoute} from '../../src/pages/api/workspace/closure'
import {blank} from '../../src/document'
import {beginImport,confirmImport,cancelImport,inspectImport,backup} from '../../src/server/services/backups'
import sharp from 'sharp'
import {digest} from '../../src/server/http'
import {createReview,checkReview,getReview} from '../../src/server/services/reviews'
import {startExport,cancelExport} from '../../src/server/services/exports'
import {workspaceUsage,cleanupWorkspace,closureChallenge,closeWorkspace,removeClosedWorkspace} from '../../src/server/services/workspace'
import {reserveImage} from '../../src/server/services/assets'
import {importFile} from '../../src/server/services/backups'
import {expireImports} from '../../src/server/storage/imports'
import type {Bindings,Session} from '../../src/server/services/session'
const config='tests/workers/.backup-runtime.json'
writeFileSync(config,JSON.stringify({compatibility_date:'2026-06-01',images:{binding:'IMAGES'},d1_databases:[{binding:'DB',database_name:'backup-test',database_id:'00000000-0000-0000-0000-000000000009'}],r2_buckets:[{binding:'BUCKET',bucket_name:'backup-test'}]}))
const {env:b,dispose}=await getPlatformProxy<Bindings>({persist:false,configPath:config})
const s:Session={workspaceId:'backup-test',issuer:'local',actor:'A',local:true,csrf:'test'}
const run=(q:string,...a:(string|number)[])=>b.DB.prepare(q).bind(...a).run()
try{
 for(const f of readdirSync('migrations').filter(f=>f.endsWith('.sql')).sort())for(const q of readFileSync('migrations/'+f,'utf8').split(/;\s*(?=CREATE |ALTER )/))if(q.trim())await run(q)
 await run("INSERT INTO memberships VALUES ('other-test','local','other@test.invalid','B',1)")
 await b.BUCKET.put('originals/other-test/keep','retained')
 await run("INSERT INTO memberships VALUES ('backup-test','local','a@test.invalid','A',1)")
 const doc=blank('Recovery fixture'),home=doc.site.homeId
 doc.private[home]={notes:'PRIVATE_TEST'}
 doc.pages[home].sections=['section']
 doc.nodes.section={id:'section',kind:'section',state:'included',children:['one','two','copy'],layout:{mode:'stack'}}
 for(const id of ['one','two','copy'])doc.nodes[id]={id,kind:'project',state:'included',recordId:id==='copy'?'independent':'linked',children:[],layout:{},phone:{width:320,gap:12}}
 doc.records.linked={id:'linked',kind:'project',title:'Shared',body:'linked body',state:'included'}
 doc.records.independent={id:'independent',kind:'project',title:'Independent',body:'copy body',state:'included'}
 const bytes=await sharp({create:{width:12,height:10,channels:3,background:'coral'}}).png().toBuffer()
 doc.assets['asset-1']={purpose:'reference',type:'image/png',bytes:bytes.length,width:12,height:10,digest:await digest(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))}
 doc.private[home].references=['asset-1']
 const req={version:2,kind:'folio-backup',document:doc,includePrivate:true,mutationId:crypto.randomUUID()}
 await assert.rejects(beginImport(b,s,{...req,includePrivate:false}),/Confirm private/)
 const stage=await beginImport(b,s,req)
 assert.equal((await beginImport(b,s,req)).id,stage.id)
 await assert.rejects(confirmImport(b,s,stage.id,{mutationId:crypto.randomUUID()}),/missing media/)
 const binary=()=>new Request('http://local/file',{method:'PUT',headers:{'content-type':'application/octet-stream'},body:bytes})
 await assert.rejects(importFile(b,s,stage.id,'asset-1',new Request('http://local/file',{method:'PUT',headers:{'content-type':'application/octet-stream'},body:Buffer.from('tampered')})),/intact/)
 await importFile(b,s,stage.id,'asset-1',binary())
 await importFile(b,s,stage.id,'asset-1',binary())
 const saved=await confirmImport(b,s,stage.id,{mutationId:crypto.randomUUID()})
 assert.deepEqual(await confirmImport(b,s,stage.id,{mutationId:crypto.randomUUID()}),saved)
 const file=await (await backup(b,s,saved.projectId,{revisionId:saved.revisionId,includePrivate:true,segmented:false})).json() as any
 assert.equal(file.document.private[home].notes,'PRIVATE_TEST')
 assert.equal(file.document.nodes.one.recordId,file.document.nodes.two.recordId)
 assert.notEqual(file.document.nodes.one.recordId,file.document.nodes.copy.recordId)
 assert.deepEqual(file.document.nodes.one.phone,{width:320,gap:12})
 assert.equal(Buffer.from(file.files['asset-1'],'base64').compare(bytes),0)
 const bad={...b,BUCKET:new Proxy(b.BUCKET,{get(t,k){if(k==='delete')return async()=>{throw Error('injected deletion failure')};const v=Reflect.get(t,k);return typeof v==='function'?v.bind(t):v}})}
 await assert.rejects(expireImports(bad,s,Date.now()),/injected/)
 assert.equal(await expireImports(b,s,Date.now()),1)
 assert.deepEqual(await confirmImport(b,s,stage.id,{mutationId:crypto.randomUUID()}),saved)
 const cancelled=await beginImport(b,s,{...req,mutationId:crypto.randomUUID()})
 await cancelImport(b,s,cancelled.id);await cancelImport(b,s,cancelled.id)
 await assert.rejects(confirmImport(b,s,cancelled.id,{mutationId:crypto.randomUUID()}),/ended/)
 const exp=await beginImport(b,s,{...req,mutationId:crypto.randomUUID()})
 await expireImports(b,s,Date.now()+86400001)
 await assert.rejects(inspectImport(b,s,exp.id),/ended/)
 const review=await createReview(b,s,saved.projectId,{revisionId:saved.revisionId,mutationId:crypto.randomUUID()})
 assert(review.rendererVersion.includes('text-2'))
 await checkReview(b,s,saved.projectId,review.reviewId,{digest:review.digest,device:'desktop',status:'pass'})
 await checkReview(b,s,saved.projectId,review.reviewId,{digest:review.digest,device:'phone',status:'pass'})
 const beforeExport=(await workspaceUsage(b,s)).bytes!
 const job=await startExport(b,s,saved.projectId,{type:'website',revisionId:saved.revisionId,reviewId:review.reviewId,mutationId:crypto.randomUUID()})
 assert.equal((await workspaceUsage(b,s)).bytes!-beforeExport,314572800)
 await cancelExport(b,s,saved.projectId,job.job.id)
 assert.equal((await workspaceUsage(b,s)).bytes,beforeExport)
 await run('UPDATE reviews SET digest=? WHERE id=?','0'.repeat(64),review.reviewId)
 await assert.rejects(getReview(b,s,saved.projectId,review.reviewId),/latest saved/)
 const use=await workspaceUsage(b,s)
 assert(use.bytes!>bytes.length)
 const filler=1073741824-use.bytes!-15
 await run("UPDATE assets SET display_bytes=? WHERE workspace_id='backup-test'",filler)
 const races=await Promise.allSettled([1,2].map(i=>reserveImage(b,s,{purpose:'reference',type:'image/png',extension:'png',bytes:10,digest:String(i).repeat(64),mutationId:crypto.randomUUID()})))
 assert.equal(races.filter(r=>r.status==='fulfilled').length,1)
 assert.equal((await workspaceUsage(b,s)).warning,true)
 await (await backup(b,s,saved.projectId,{revisionId:saved.revisionId,includePrivate:true,segmented:false})).text()
 await cleanupWorkspace(b,s)
 await assert.rejects(Promise.resolve().then(()=>closeRoute({locals:{bindings:b,session:s},request:new Request('http://local/closure',{method:'DELETE'})} as any)),/disposable/)
 const challenge=await closureChallenge(b,s)
 await assert.rejects(closeWorkspace(b,{...s,local:false,authenticatedAt:Date.now(),proofDigest:'local'}, {challengeId:challenge.challengeId,confirm:'CLOSE WORKSPACE'}),/Sign in freshly/)
 assert.equal((await workspaceUsage(b,s)).projects,1)
 const closed=await closeWorkspace(b,s,{challengeId:challenge.challengeId,confirm:'CLOSE WORKSPACE'})
 assert.equal(closed.closed,true)
 await assert.rejects(workspaceUsage(b,s),/Access denied/)
 await assert.rejects(backup(b,s,saved.projectId,{revisionId:saved.revisionId,includePrivate:true,segmented:false}),/available/)
 await assert.rejects(beginImport(b,s,{...req,mutationId:crypto.randomUUID()}))
 assert.equal((await removeClosedWorkspace(b,s.workspaceId,Date.now())).removed,false)
 await assert.rejects(removeClosedWorkspace(bad,s.workspaceId,Date.now()+31*86400000),/injected/)
 assert.equal((await removeClosedWorkspace(b,s.workspaceId,Date.now()+31*86400000)).removed,true)
 const identity=await b.DB.prepare('SELECT email,subject FROM memberships WHERE workspace_id=?').bind(s.workspaceId).first<{email:string,subject:string|null}>()
 assert(await b.BUCKET.head('originals/other-test/keep'))
 assert.equal(identity!.subject,null);assert(identity!.email.endsWith('@removed.invalid'))
 console.log('T30 quota race, backup at capacity, scoped usage, cleanup, stale verification, immediate revocation and delayed anonymized removal passed')
 console.log('T28 isolated D1/R2 migrations, consent, replay, confirmation, backup, cancellation, expiry and R2 deletion retry passed')
}finally{await dispose();unlinkSync(config)}
