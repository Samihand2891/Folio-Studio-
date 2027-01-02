import {Appearance} from "./Appearance"
import {AgentConnections} from './AgentConnections'
import {WorkspaceStatus} from './WorkspaceStatus'
import {ImportBackup} from './ImportBackup'
import {WritingCard} from './Writing'
import {TemplateCatalog} from './TemplateCatalog'
import type {Design} from '../document'
import { Thumbnail } from "./Thumbnail"
import { useEffect, useRef, useState } from 'react'
import { Failure, request, sameOwner, sessionInfo, write, type Project, type Session, type Summary } from './api'
import Editor from './Editor'
import './studio.css'

export function Brand({ home }: { home?: () => void }) {
  const content = <><svg width="30" height="30" aria-hidden="true" viewBox="0 0 30 30">
    <rect width="30" height="30" rx="8" fill="currentColor" />
    <path d="M7 7H24L20 12H7ZM7 15H19L15 20H12V24H7Z" fill="white"/>
  </svg>Folio Studio</>
  return home ? <button className="brand" aria-label="Back to workspace" onClick={home}>{content}</button> : <div className="brand">{content}</div>
}

type Action = { creating: { title: string, mutationId: string, document?:Design } } | { opening: string } | null
type View =
  | { kind: 'pending', label: string }
  | { kind: 'error', error: Failure, retry: Action }
  | { kind: 'editor', project: Project, session: Session }
  | { kind: 'workspace', projects: Summary[], session: Session }

function Workspace({ projects, session, open, onClosed }: Extract<View,{kind:'workspace'}> & { open: (action:Action) => void,onClosed:()=>void }) {
  const modal = useRef<HTMLDialogElement>(null)
  const [title, setTitle] = useState('')
  const [importing,setImporting]=useState(false)
  const [storage,setStorage]=useState(false)
  const [agents,setAgents]=useState(false)
  return <main className="workspace">
    <div className="workspace-title">
      <h1>My designs</h1>
      <span>{projects.length} of {session.limits.projects} designs</span>
    </div>
    <div className="workspace-actions"><button onClick={()=>setImporting(true)}>Restore backup</button>
    <button onClick={()=>setStorage(true)}>Storage and recovery</button>
    {session.agentConnections&&<button onClick={()=>setAgents(true)}>Agent connections</button>}</div>
    {agents&&<AgentConnections session={session} projects={projects} close={()=>setAgents(false)}/>}
    {storage&&<WorkspaceStatus session={session} close={()=>setStorage(false)} closed={onClosed}/>}
    {importing&&<ImportBackup session={session} close={()=>setImporting(false)} opened={projectId=>open({opening:projectId})}/>}
    <h2 className="workspace-section-heading">Start a design</h2>
    <div className="quick-starts">
      <button className="design blank" aria-label="Start blank" onClick={()=>modal.current?.showModal()} disabled={projects.length>=session.limits.projects}>
        <div className="cover"><span className="paper"><span>+</span></span></div>
        <strong>Start blank</strong><small>One empty Home page</small>
      </button>
      <WritingCard disabled={projects.length>=session.limits.projects} create={document=>open({creating:{title:document.site.title,mutationId:crypto.randomUUID(),document}})}/>
    </div>
    <section className="saved-designs" aria-labelledby="saved-designs-label">
    <h2 id="saved-designs-label" className="workspace-section-heading">Your saved designs</h2>
    {!projects.length&&<p className="saved-designs-empty">Your work will be here. Start fresh or explore a template below.</p>}
    <div className="cards">
      {projects.map(project => <button className="design" key={project.projectId} onClick={()=>open({opening:project.projectId})}>
        <Thumbnail project={project}/>
        <strong>{project.title}</strong>
        <small>Saved {new Date(project.updatedAt).toLocaleString(undefined, {dateStyle:'medium',timeStyle:'short'})}</small>
      </button>)}
    </div>
    </section>
    <TemplateCatalog disabled={projects.length>=session.limits.projects} create={document=>open({creating:{title:document.site.title,mutationId:crypto.randomUUID(),document}})}/>
    {projects.length >= session.limits.projects && <p>Design limit reached. Open a saved design to continue.</p>}
    <dialog ref={modal} aria-labelledby="create-label">
      <form onSubmit={event=>{
        event.preventDefault()
        if(title.trim()) open({creating:{title:title.trim(),mutationId:crypto.randomUUID()}})
      }}>
        <h2 id="create-label">Start blank</h2>
        <label>Design name<input autoFocus required maxLength={150} value={title} placeholder="My portfolio" onChange={e=>setTitle(e.target.value)} /></label>
        <footer><button type="button" onClick={()=>modal.current?.close()}>Cancel</button>
        <button className="primary" disabled={!title.trim()}>Create design</button></footer>
      </form>
    </dialog>
  </main>
}

export default function Studio() {
  const [view,setView] = useState<View>({kind:'pending', label:'Opening workspace…'})
  const generation = useRef(0)
  const editing = useRef(false)
  editing.current=view.kind==="editor"
  const owner = useRef<Session | null>(null)

  function clear() {
    generation.current++
    owner.current = null
    setView({kind:'pending',label:'Checking your account…'})
  }
  async function open(action:Action = null) {
    const id=++generation.current
    setView({kind:'pending',label:action?'Opening design…':'Opening workspace…'})
    try {
      const session=await sessionInfo()
      if(id!==generation.current) return
      if(owner.current && !sameOwner(owner.current,session)) action=null
      owner.current=session
      let next:View
      if(action) {
        const {projectId}='creating' in action
          ? await write<{projectId:string}>('projects',session,action.creating)
          : {projectId:action.opening}
        const project=await request<Project>('projects/'+projectId)
        next={kind:'editor',session,project}
      } else {
        const {projects}=await request<{projects:Summary[]}>('projects')
        next={kind:'workspace',session,projects}
      }
      if(id!==generation.current)return
      const current=await sessionInfo()
      if(id!==generation.current)return
      if(!sameOwner(session,current)) { clear(); return void open() }
      setView(next)
    } catch(e) {
      if(id!==generation.current) return
      const error=e instanceof Failure?e:new Failure(0,navigator.onLine?'Could not load your work. Try again.':'You are offline. Reconnect to open your work.')
      setView({kind:'error',error,retry:action})
    }
  }

  useEffect(()=>{
    void open()
    const channel = new BroadcastChannel('folio.session')
    channel.onmessage=event=>{
      const message=event.data
      if(message?.type==='workspace-closed'&&(message.accountId!==owner.current?.accountId||message.workspaceId!==owner.current?.workspaceId))return
      clear();location.replace('/')
    }
    const recheck=async()=>{
      const original=owner.current
      if(!original||document.hidden)return
      try {
        const session=await sessionInfo()
        if(owner.current===original&&!sameOwner(original,session)) {clear(); void open()}
      } catch(e) {
        if(owner.current===original && e instanceof Failure && [401,403].includes(e.status)) {
          if(editing.current&&e.status===401){
            window.dispatchEvent(new Event('folio-expired'))
            return
          }
          clear()
          setView({kind:'error',error:e,retry:null})
        }
      }
    }
    window.addEventListener('pageshow',recheck)
    window.addEventListener('folio-owner-changed',recheck)
    document.addEventListener('visibilitychange',recheck)
    return ()=>{
      generation.current++
      channel.close()
      window.removeEventListener('pageshow',recheck)
      window.removeEventListener('folio-owner-changed',recheck)
      document.removeEventListener('visibilitychange',recheck)
    }
  },[])
  async function signOut(){
    const session=owner.current
    if(session?.signIn==='folio'){
      try{
        await request('auth/sign-out',{method:'POST'})
      }catch{
        alert('Could not sign out. Try again when connected.')
        return
      }
    }
    const local=session?.local
    clear()
    if(local) document.cookie='folio-local=; Max-Age=0; Path=/; SameSite=Strict'
    const channel=new BroadcastChannel('folio.session')
    channel.postMessage('signed-out')
    channel.close()
    location.replace(session?.signIn==='folio'?'/login':local?'/':'/cdn-cgi/access/logout')
  }

  function completedClosure(){
    const local=owner.current?.local
    clear()
    if(local)document.cookie='folio-local=; Max-Age=0; Path=/; SameSite=Strict'
    location.replace(local?'/local':'/cdn-cgi/access/logout')
  }

  if(view.kind==='editor') return <Editor onClosed={completedClosure} session={view.session} project={view.project} home={()=>open()} signOut={signOut} />
  return <div className="studio">
    <header className="top"><Brand/><span className="grow"/>
      <Appearance/>
      {owner.current && <button onClick={signOut}>Sign out</button>}
    </header>
    {view.kind==='workspace' && <Workspace {...view} open={open} onClosed={completedClosure}/>}
    {view.kind==='pending' && <p className="notice" role="status">{view.label}</p>}
    {view.kind==='error' && <main role="alert" className="notice">
      <h1>{view.error.status===403?'Access denied':view.error.status===401?'Sign in required':'Could not open your work'}</h1>
      <p>{view.error.message}</p>
      {view.error.status===401?<a href="/">Sign in again</a>:<button className="primary" onClick={()=>open(view.retry)}>Retry</button>}
      {view.retry && <button onClick={()=>open()}>Back to workspace</button>}
    </main>}
  </div>
}
