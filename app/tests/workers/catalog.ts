import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {getPlatformProxy} from 'wrangler'
import {starterTemplates,projectVisitor} from '../../src/document'
import {POST} from '../../src/pages/api/projects/index'
import {getProject,listProjects,type Bindings,type Session} from '../../src/server'

const {env:bindings,dispose}=await getPlatformProxy<Bindings>({persist:false})
try {
  for(const file of readdirSync('migrations').filter(file=>file.endsWith('.sql')).sort()){
    const sql=readFileSync('migrations/'+file,'utf8')
    for(const statement of sql.split(/;\s*(?=CREATE |ALTER )/)){
      if(statement.trim())await bindings.DB.prepare(statement).run()
    }
  }
  for(const entry of starterTemplates){
    const session:Session={workspaceId:crypto.randomUUID(),actor:crypto.randomUUID(),issuer:'local',local:true,csrf:'test'}
    await bindings.DB.prepare("INSERT INTO memberships VALUES (?,'local',?,?,1)")
      .bind(session.workspaceId,session.actor+'@example.invalid',session.actor).run()
    const title='Studio test'
    const document=entry.create(title)
    const body=JSON.stringify({title,document,mutationId:crypto.randomUUID()})
    const create=async()=>{
      const request=new Request('http://local/api/projects',{method:'POST',headers:{'content-type':'application/json'},body})
      const response=await POST({locals:{bindings,session},request} as Parameters<typeof POST>[0])
      return response.json() as Promise<{projectId:string,revisionId:string}>
    }
    const receipt=await create()
    assert.deepEqual(await create(),receipt)
    assert.equal((await listProjects(bindings,session)).projects.length,1)
    const saved=await getProject(bindings,session,receipt.projectId)
    assert.deepEqual(saved.document,JSON.parse(JSON.stringify(document)))
    const visitor=projectVisitor(saved.document).document
    assert.equal(visitor.site.starter,undefined)
    for(const node of Object.values(document.nodes)){
      if(node.state==='sample')assert.equal(visitor.nodes[node.id],undefined)
    }
    console.log(entry.id,'creation, replay, reopen and sample exclusion passed')
  }
} finally {
  await dispose()
}
