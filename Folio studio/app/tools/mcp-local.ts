import {build} from 'esbuild'
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
import {randomBytes} from 'node:crypto'
import {mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {rmSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {roughOutline} from '../tests/fixtures/website'
import {createProject,digest,type Bindings,type Session} from '../src/server'
import {resource} from '../src/server/services/mcp'
import {prepareProposals,proposalScope} from '../src/server/storage/mcpProposals'
import {agentSnapshotGrantSchema} from '../src/document'

// This database lives only in the isolated process, never in .wrangler or
// the studio. Stopping the harness invalidates every synthetic grant.
export async function localMigrations(db:D1Database){
  for(const file of (await readdir('migrations')).filter(f=>f.endsWith('.sql')).sort()){
    for(const sql of (await readFile('migrations/'+file,'utf8')).split(/;\s*(?=CREATE |ALTER )/)){
      if(sql.trim())await db.prepare(sql).run()
    }
  }
}

export async function prepare(db:D1Database,simulator=true){
  await localMigrations(db)
  await db.prepare(`CREATE TABLE mcp_local_grants (
    token_hash TEXT PRIMARY KEY, resource TEXT NOT NULL, workspace_id TEXT ${simulator?'UNIQUE ':''}NOT NULL,
    subject TEXT NOT NULL, issuer TEXT NOT NULL, alias TEXT NOT NULL, scope TEXT NOT NULL,
    project_id TEXT NOT NULL, revision_id TEXT NOT NULL, selection TEXT NOT NULL,
    expires_at INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY(workspace_id,project_id,revision_id) REFERENCES revisions(workspace_id,project_id,id))`).run()
  await db.prepare('CREATE TABLE mcp_read_windows (workspace_id TEXT PRIMARY KEY, minute INTEGER, count INTEGER)').run()
}

export async function seedDesign(b:Bindings,actor:'A'|'B',large=false,proposals=false,issuer='local'){
  const s:Session={actor,issuer,local:issuer==='local',csrf:'',workspaceId:'sandbox-'+actor}
  await b.DB.prepare('INSERT INTO memberships VALUES(?,?,?,?,1)').bind(s.workspaceId,s.issuer,actor+'@example.invalid',actor).run()
  const doc=roughOutline(),home=doc.site.homeId
  doc.site.title=actor==='A'?'Field notes':'Civic studies'
  doc.site.pageIds.push('work')
  doc.pages.work={id:'work',name:'Work',slug:'work',state:'included',sections:['work-list']}
  doc.nodes['work-list']={id:'work-list',kind:'section',state:'included',children:['linked'],layout:{}}
  doc.nodes.linked={...doc.nodes.river,id:'linked'}
  doc.nodes.river.hideBody=true
  doc.records['river-record'].body='PRIVATE_WORK_BODY'
  doc.nodes.statement.link={kind:'email',address:'private-contact@example.invalid'}
  doc.nodes.name.text=actor==='A'?'Robin Li':'Vivian Sun'
  const fields=['title','text','body','media','layout','style']
  const placementIds=['intro','name','statement','projects','river','transit','orchard']
  const pages=[{pageId:home,fields:proposals?[...fields,'destinations']:fields,placementIds,
    ...(proposals?{placementFields:['intro','name','statement','projects'].map(nodeId=>({nodeId,fields}))}:{})}]
  if(large){
    doc.site.pageIds.push('archive')
    doc.pages.archive={id:'archive',name:'Archive',slug:'archive',state:'included',sections:['archive-list']}
    doc.nodes['archive-list']={id:'archive-list',kind:'section',state:'included',children:['essay'],layout:{}}
    doc.nodes.essay={id:'essay',kind:'text',state:'included',text:'A'.repeat(65000),children:[],layout:{}}
    pages.push({pageId:'archive',fields,placementIds:['archive-list','essay']})
  }
  const {projectId,revisionId}=await createProject(b,s,{title:doc.site.title,document:doc,mutationId:crypto.randomUUID()})
  const unshared=await createProject(b,s,{title:'PRIVATE_UNSHARED',mutationId:crypto.randomUUID()})
  const grant=agentSnapshotGrantSchema.parse({revisionId,shareProjectTitle:actor==="A",pages,protectedIds:['intro']})
  return {s,projectId,revisionId,home,unshared,grant,doc}
}

async function seed(b:Bindings,actor:'A'|'B',large:boolean,proposals=false){
  const base=await seedDesign(b,actor,large,proposals)
  const {s,projectId,revisionId,grant}=base
  const token='folio_local_'+randomBytes(32).toString('hex')
  await b.DB.prepare('INSERT INTO mcp_local_grants VALUES(?,?,?,?,?,?,?,?,?,?,?,0)')
    .bind(await digest(token),resource,s.workspaceId,s.actor,s.issuer,proposals?'Proposer A':'Reader '+actor,
      proposals?proposalScope:'folio:read',projectId,revisionId,
      JSON.stringify(grant),Date.now()+60*60*1000).run()
  return {...base,token}
}

export async function localWorker(dev=true,enabled=true,port=8791,proposals=false){
  const bundle=await build({
    entryPoints:['src/server/mcp/worker.ts'],bundle:true,write:false,format:'esm',
    platform:'browser',conditions:['workerd','worker'],target:'es2022',
    define:{'import.meta.env.DEV':String(dev)},external:['node:*']
  })
  let outbound=0
  const mf=new Miniflare(convertV4MiniflareOptions({cf:false,logRequests:false,
    host:'127.0.0.1',port,modules:true,script:bundle.outputFiles[0].text,
    compatibilityDate:'2026-06-01',compatibilityFlags:['nodejs_compat','enable_request_signal'],
    d1Databases:['DB'],r2Buckets:['BUCKET'],bindings:{MCP_ENABLED:enabled?'on':'off',LOCAL_FIXTURES:'on',
      MCP_PROPOSALS:proposals?'on':'off'},
    outboundService:async()=>{outbound++;return new Response(null,{status:403})}
  }))
  try{
    await mf.ready
    const b={DB:await mf.getD1Database('DB'),BUCKET:await mf.getR2Bucket('BUCKET'),LOCAL_FIXTURES:'on',
      MCP_ENABLED:enabled?'on':'off',MCP_PROPOSALS:proposals?'on':'off'} as unknown as Bindings
    return {mf,b,outbound:()=>outbound}
  }catch(e){await mf.dispose();throw e}
}

export async function sandbox(large=false,proposals=false){
  const worker=await localWorker(true,true,8791,proposals)
  try{
    await prepare(worker.b.DB)
    if(proposals)await prepareProposals(worker.b.DB)
    const a=await seed(worker.b,'A',false,proposals),b=await seed(worker.b,'B',large)
    return {...worker,grants:{A:a,B:b}}
  }catch(e){await worker.mf.dispose();throw e}
}

async function serve(){
  const args=process.argv.slice(2)
  const demo=args[0]==='--demo'
  if(demo)args.shift()
  const proposals=args.includes('--proposals')
  const clientArgs=args.filter(arg=>arg!=='--proposals')
  if(!demo&&clientArgs.length)throw new Error('Usage: npm run mcp:serve -- [--proposals]')
  const {mf,grants}=await sandbox(false,proposals)
  if(demo){
    try{
      const {reportClientError,runClient}=await import('./mcp-client')
      await runClient(clientArgs,async fixture=>grants[fixture].token).catch(reportClientError)
    }finally{await mf.dispose()}
    return
  }
  const folder='test-results/mcp'
  const files=new Set<string>()
  function clearFiles(){
    for(const path of files)rmSync(path,{force:true})
    files.clear()
  }
  // Miniflare may exit on SIGINT itself. Clear launcher-owned files first.
  process.once('exit',clearFiles)
  let stop:()=>void
  const done=new Promise<void>(resolve=>{stop=resolve})
  const finish=()=>{clearFiles();stop()}
  process.prependOnceListener('SIGINT',finish)
  process.prependOnceListener('SIGTERM',finish)
  try{
    await mkdir(folder,{recursive:true,mode:0o700})
    for(const [key,g] of Object.entries(grants)){
      const path=folder+'/'+key+'.token'
      await rm(path,{force:true})
      await writeFile(path,g.token,{flag:'wx',mode:0o600})
      files.add(path)
    }
    console.log('Local Folio MCP at '+resource+' (synthetic A and B, one hour).')
    console.log(proposals?'Private proposals enabled for A. B has read access.':'A and B have read access.')
    console.log('Run npm run mcp:client in another terminal. Stop with Ctrl+C.')
    setTimeout(finish,3600000).unref()
    await done
  }finally{
    clearFiles()
    await mf.dispose()
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await serve()
