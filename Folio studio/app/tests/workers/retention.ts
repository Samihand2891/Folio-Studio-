import {getPlatformProxy} from 'wrangler'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {collectRetained,sweepStaged} from '../../src/server/storage/retention'
import type {Bindings} from '../../src/server'

const {env,dispose}=await getPlatformProxy<Bindings>({persist:false})
const {DB,BUCKET}=env
const s={workspaceId:'scope',actor:'A',issuer:'local'}
const now=Date.now(),day=86400000
const run=(sql:string,...args:(string|number)[])=>DB.prepare(sql).bind(...args).run()
const get=(sql:string)=>DB.prepare(sql).first()
try{
 for(const file of ['0001_accounts','0002_projects','0003_revisions','0004_assets','0005_retention']){
  const sql=readFileSync('migrations/'+file+'.sql','utf8')
  for(const q of sql.split(/;\s*(?=CREATE |ALTER )/))if(q.trim())await run(q)
 }
 await run("INSERT INTO memberships VALUES ('scope','local','a@example.invalid','A',1)")
 await DB.batch([
  DB.prepare("INSERT INTO projects VALUES ('scope','p','Title','r40',1)"),
  ...Array.from({length:41},(_,i)=>DB.prepare(`INSERT INTO revisions
   (workspace_id,project_id,id,body_key,digest,bytes,created_at,origin)
   VALUES ('scope','p',?1,?2,'digest',8,?3,'save')`)
   .bind('r'+i,'drafts/scope/r'+i,now-(i<6?(6-i)*day:0)+i))
 ])
 await run("INSERT INTO resource_pins VALUES('scope','p','r6','checkpoint','test',NULL)")
 for(const id of ['held','reuse','orphan','pending']){
  const key='originals/scope/'+id
  const state=id==='pending'?'pending':'ready'
  await run(`INSERT INTO assets(workspace_id,id,purpose,type,bytes,digest,state,created_at,expires_at,width,height,source_key)
    VALUES ('scope',?1,'reference','image/png',10,?1,?2,0,?3,1,1,?4)`,id,state,now+day*4,key)
  await BUCKET.put(key,'synthetic')
 }
 await run("INSERT INTO asset_pins VALUES('scope','held','import','fixture',NULL)")
 const stored='drafts/scope/'+crypto.randomUUID()
 const stray='drafts/scope/'+crypto.randomUUID()
 await run("UPDATE revisions SET body_key=? WHERE id='r40'",stored)
 await BUCKET.put(stored,'body')
 await BUCKET.put(stray,'stray')
 assert.deepEqual(await collectRetained(env,s,now),{assets:0,revisions:0})
 assert((await get("SELECT remove_after FROM revisions WHERE id='r7'"))?.remove_after)
 await run("INSERT INTO resource_pins VALUES('scope','p','r7','review','fixture',NULL)")
 await run("INSERT INTO revision_assets VALUES('scope','p','r40','reuse')")
 assert.deepEqual(await collectRetained(env,s,now+day-1),{assets:0,revisions:0})
 const result=await collectRetained(env,s,now+day+1)
 assert.equal(result.assets,1)
 assert.equal(result.revisions,2)
 assert.equal((await get("SELECT COUNT(*) n FROM revisions WHERE snapshot_state='expired' AND id IN ('r8','r9')"))?.n,2)
 assert.equal((await get("SELECT COUNT(*) n FROM revisions WHERE snapshot_state='retained'"))?.n,39)
 for(const id of ['held','reuse','pending'])assert(await BUCKET.head('originals/scope/'+id))
 assert.equal(await BUCKET.head('originals/scope/orphan'),null)
 await assert.rejects(run("INSERT INTO revision_assets VALUES('scope','p','r40','orphan')"))
 assert.equal((await sweepStaged(env,s,'drafts')).removed,0)
 assert.equal((await sweepStaged(env,s,'drafts',undefined,now+day*2)).removed,1)
 assert(await BUCKET.head(stored))
 assert.equal(await BUCKET.head(stray),null)
 await run("UPDATE memberships SET active=0")
 await assert.rejects(sweepStaged(env,s,'drafts'))
 console.log('Temporary local D1/R2 retention, daily saves, checkpoint, grace, reattachment, pending and orphan sweep passed')
}finally{await dispose()}
