import {useEffect,useRef,useState} from 'react'
import {agentPlacementIds,agentVisiblePage,agentSnapshotFieldSchema,type AgentSnapshot,type AgentSnapshotGrant} from '../document'
import {Appearance} from './Appearance'
import {Failure,request,sameOwner,sessionInfo,write,type Project,type Session,type Summary} from './api'
import './studio.css'
import './agents.css'

type ConsentDetails={clientName:string,redirectUri:string,requestedScopes:string[],disclosure:string,accountId:string,workspaceId:string}
type Disclosure=ConsentDetails & {preview:string,snapshot:AgentSnapshot,scopes:string[],projectTitle:string}
type Field=AgentSnapshotGrant['pages'][number]['fields'][number]
const messages:Record<Field,string>={
 title:'Page and project titles',text:'Headings and text',body:'Project descriptions',media:'Display image metadata',
 destinations:'Link destinations',layout:'Layout',style:'Typography and colors'
}

export function AgentConsent(){
 const [state,setState]=useState<{session:Session,details:ConsentDetails,projects:Summary[]}>()
 const [project,setProject]=useState<Project>()
 const [projectId,setProjectId]=useState('')
 const [pages,setPages]=useState<Record<string,string[]>>({})
 const [fields,setFields]=useState<Field[]>(['title','layout'])
 const [writeScope,setWriteScope]=useState(false)
 const [offline,setOffline]=useState(false)
 const [shareTitle,setShareTitle]=useState(false)
 const [protectedIds,setProtectedIds]=useState<string[]>([])
 const [disclosure,setDisclosure]=useState<Disclosure>()
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 const pending=useRef(false)
 const handle=new URLSearchParams(location.search).get('request')??''
 const availablePages=project?.document.site.pageIds.filter(id=>agentVisiblePage(project.document,id))??[]
 const selectedPages=availablePages.filter(id=>Object.hasOwn(pages,id))

 useEffect(()=>{
  let active=true
  void Promise.all([sessionInfo(),request<ConsentDetails>('mcp/consent?request='+encodeURIComponent(handle)),
    request<{projects:Summary[]}>('projects')]).then(([session,details,{projects}])=>{
   if(!active)return
   if(!session.agentConnections||session.accountId!==details.accountId||session.workspaceId!==details.workspaceId)
    throw new Failure(403,'Open the request from the same studio account.')
   setState({session,details,projects})
  }).catch(e=>{if(active)setError(e instanceof Failure?e.message:'Start a fresh connection request.')})
  return ()=>{active=false}
 },[handle])

 useEffect(()=>{
  setProject(undefined)
  if(!projectId)return
  const controller=new AbortController()
  void request<Project>('projects/'+projectId,{signal:controller.signal}).then(value=>{
   if(!controller.signal.aborted)setProject(value)
  }).catch(e=>{if(!controller.signal.aborted)setError(e instanceof Failure?e.message:'The saved design could not be opened.')})
  return ()=>controller.abort()
 },[projectId])

 async function run(action:(session:Session)=>Promise<void>){
  if(!state||pending.current)return
  pending.current=true;setBusy(true);setError('')
  try{
   const session=await sessionInfo()
   if(!session.agentConnections||!sameOwner(session,state.session)){
    setState(undefined);setProject(undefined);setDisclosure(undefined)
    throw new Failure(401,'The account changed. Start a new request in the correct workspace.')
   }
   await action(session)
  }catch(e){setError(e instanceof Failure?e.message:'The request was interrupted. Try again or restart the connection.')}
  finally{pending.current=false;setBusy(false)}
 }

 function selectPage(id:string,checked:boolean){
  if(!project)return
  setDisclosure(undefined)
  setPages(old=>{
   const next={...old}
   if(checked)next[id]=agentPlacementIds(project.document,id)
   else delete next[id]
   return next
  })
 }

 async function preview(session:Session){
  if(!project)return
  const scopes=['folio:read',...(writeScope?['folio:write']:[]),...(offline?['offline_access']:[])]
  const selection:AgentSnapshotGrant={revisionId:project.revisionId,shareProjectTitle:shareTitle,
   pages:selectedPages.map(pageId=>({pageId,fields,placementIds:pages[pageId]})),protectedIds}
  setDisclosure(undefined)
  const data=await write<Disclosure>('mcp/consent/preview',session,{request:handle,projectId,scopes,selection})
  setDisclosure(data)
 }

 async function decide(session:Session,decision:'approve'|'deny'){
  if(decision==='approve'&&!disclosure)return
  const preview=decision==='approve'?disclosure!.preview:undefined
  const {location:destination}=await request<{location:string}>('mcp/consent/decision',{
   method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','X-Folio-CSRF':session.csrf},
   body:JSON.stringify({request:handle,decision,...(preview?{preview}:{})})
  })
  const url=new URL(destination)
  const key=decision==='approve'?'code':'error'
  const value=url.searchParams.get(key)??''
  const expected=state!.details.redirectUri
  if(url.origin+url.pathname!==expected||url.username||url.password||url.hash||
   new Set(url.searchParams.keys()).size!==url.searchParams.size||
   [...url.searchParams.keys()].some(name=>![key,'iss','state'].includes(name))||
   url.searchParams.get('iss')!=='https://127.0.0.1:8792'||
   (decision==='approve'?!/^[A-Za-z0-9_-]{43}$/.test(value):value!=='access_denied'))
   throw new Failure(422,'The client callback changed. Start a fresh connection.')
  location.replace(url.href)
 }

 const toggle=<T,>(values:T[],value:T)=>values.includes(value)?values.filter(item=>item!==value):[...values,value]
 return <div className="studio">
  <header className="top"><strong>Folio Studio</strong><span className="grow"/><Appearance/></header>
  <main className="agent-consent">
   <h1>Connect your agent</h1>
   {error&&<p role="alert">{error}</p>}
   {!state&&!error&&<p role="status">Checking the connection request…</p>}
   {!state&&error&&<a href="/">Back to My designs</a>}
   {state&&<>
    <p><strong>{state.details.clientName}</strong> requests access in workspace <strong>{state.session.workspaceId}</strong>.</p>
    <p>{state.details.disclosure} This connection is limited to the saved revision you select.</p>
    <p className="agent-break">Return address <code>{state.details.redirectUri}</code></p>
    <fieldset disabled={busy}>
     <legend>Content to share</legend>
     <label>Saved design<select value={projectId} onChange={event=>{
      setProjectId(event.target.value);setPages({});setProtectedIds([]);setDisclosure(undefined);setError('')
     }}>
      <option value="">Choose a design</option>{state.projects.map(item=><option key={item.projectId} value={item.projectId}>{item.title}</option>)}
     </select></label>
     {projectId&&!project&&<p role="status">Opening saved design…</p>}
     {project&&<>
      <label><input type="checkbox" checked={shareTitle} onChange={event=>{setShareTitle(event.target.checked);setDisclosure(undefined)}}/> Share the design title</label>
      {availablePages.map(pageId=><div className="agent-share-page" key={pageId}>
       <label><input type="checkbox" checked={Object.hasOwn(pages,pageId)} onChange={event=>selectPage(pageId,event.target.checked)}/> Share {project.document.pages[pageId].name}</label>
       {Object.hasOwn(pages,pageId)&&<details>
        <summary>Placements · {pages[pageId].length} selected</summary>
        {agentPlacementIds(project.document,pageId).map(id=>{
         const node=project.document.nodes[id]
         const label=node.layerName||project.document.records[node.recordId??'']?.title||node.text?.trim().slice(0,60)||node.kind+' · '+id
         return <div className="agent-placement" key={id}>
          <label><input type="checkbox" checked={pages[pageId].includes(id)} onChange={()=>{
           setPages(old=>({...old,[pageId]:toggle(old[pageId],id)}));setDisclosure(undefined)
          }}/> {label}</label>
          <label><input type="checkbox" aria-label={'Protect '+label} checked={protectedIds.includes(id)} onChange={()=>{
           setProtectedIds(old=>toggle(old,id));setDisclosure(undefined)
          }}/> Protect</label>
         </div>
        })}
       </details>}
      </div>)}
      <fieldset><legend>Fields across selected pages</legend><div className="agent-fields">
       {agentSnapshotFieldSchema.options.map(field=><label key={field}><input type="checkbox" checked={fields.includes(field)}
        onChange={()=>{setFields(old=>toggle(old,field));setDisclosure(undefined)}}/> {messages[field]}</label>)}
      </div></fieldset>
     </>}
    </fieldset>
    <fieldset disabled={busy}>
     <legend>Permissions</legend>
     <p>Read selected content. Agents can never apply, export or publish.</p>
     {state.details.requestedScopes.includes('folio:write')&&<label><input type="checkbox" checked={writeScope} onChange={event=>{
      setWriteScope(event.target.checked);setDisclosure(undefined)
     }}/> Allow private proposals</label>}
     {state.details.requestedScopes.includes('offline_access')&&<label><input type="checkbox" checked={offline} onChange={event=>{
      setOffline(event.target.checked);setDisclosure(undefined)
     }}/> Allow continued access after the first token expires</label>}
    </fieldset>
    {disclosure&&<section className="agent-disclosure" aria-label="Consent preview">
     <h2>Shared content</h2>
     <p>{disclosure.snapshot.pages.length} shared pages · {disclosure.snapshot.pages.reduce((count,page)=>count+page.nodes.length,0)} shared placements.</p>
     <p>{disclosure.snapshot.omitted.pages} pages and {disclosure.snapshot.omitted.placements} placements omitted. Private references, excluded content and original files stay in Folio.</p>
     <p>{shareTitle?'Shared design title: '+disclosure.projectTitle:'Design title stays private.'}</p>
     <p>Approved permissions if connected: {disclosure.scopes.map(scope=>scope==='folio:read'?'Read':scope==='folio:write'?'Submit private proposals':'Continue after token expiry').join(', ')}.</p>
     <details><summary>Inspect exact shared snapshot</summary><pre>{JSON.stringify(disclosure.snapshot,null,2)}</pre></details>
    </section>}
    <footer className="agent-actions">
     <button disabled={busy} onClick={()=>void run(session=>decide(session,'deny'))}>Deny</button>
     <button disabled={busy||!project||!selectedPages.length} onClick={()=>void run(preview)}>Preview sharing</button>
     <button className="primary" disabled={busy||!disclosure} onClick={()=>void run(session=>decide(session,'approve'))}>Approve access</button>
     {busy&&<span role="status">Checking the connection…</span>}
    </footer>
   </>}
  </main>
 </div>
}
