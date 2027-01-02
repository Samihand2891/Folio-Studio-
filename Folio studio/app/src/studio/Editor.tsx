import {WebsiteProposal} from './WebsiteProposal'
import {ProposalInbox} from './AgentConnections'
import {WebsiteBrief} from './WebsiteBrief'
import type {WebsitePlan} from './websiteBrief'
import {Appearance} from "./Appearance"
import {WorkspaceStatus} from './WorkspaceStatus'
import {Backup} from './Backup'
import {VersionHistory} from './VersionHistory'
import {focusCanvasNode,focusPage} from './PageActions'
import {Phone} from './Phone'
import {EntryList,EntryTitle} from '../renderer'
import {SampleNotice} from './Writing'
import {Layers,LayerDrag} from './Layers'
import {Freeform,Shape} from '../renderer'
import {activeGroup,addGroup,free} from '../document'
import {WorkCard} from '../renderer'
import {WorkLibrary,WorkSettings} from './WorkSettings'
import {FlowControls,MoveDialog,MoveHandle,guideMessage,layerName,usePlacement} from './LayoutEditor'
import {flowChildren,hasLockedAncestor,refinementPlan,sectionNodes,type RefinementDensity} from '../document'
import {flowStyle} from '../renderer'
import {Conflict} from './Conflict'
import {ImageFrame, PhotoDialog, PhotoSettings} from './Photos'
import {DraftView} from './Preview'
import {Review} from './Review'
import {Pages,PageSettings} from './Pages'
import {addButton} from '../document'
import {siteCSS} from '../renderer'
import {Inspector} from "./Inspector"
import {useEffect,useState} from 'react'
import {Brand} from './Studio'
import type {Project,Session} from './api'
import {TextBlock,siteThemeStyle} from '../renderer'
import {TypedText} from './TypedText'
import {SiteStyle,TextSettings} from './TextSettings'
import {isTextNode} from '../document'
import {Outbox,recover,scopeKey,type Draft,type CloudState,type LocalState} from './outbox'
import {useEditor} from './useEditor'

type Props = {session: Session, project: Project, home:()=>void, signOut:()=>void, onClosed:()=>void}
export default function Editor(props:Props) {
  const {project,session}=props
  const [branches,setBranches]=useState<Draft[]>()
  const [failure,setFailure]=useState(false)
  const [previous,restore]=useState<Draft|null>()
  useEffect(()=>{
    let active=true
    recover(scopeKey(session,project)).then(found=>{
      if(active)setBranches(found)
    }).catch(()=>{if(active){setFailure(true);setBranches([])}})
    return ()=>{active=false}
  },[project,session])
  if(!branches)return <p className="notice" role="status">Looking for local edits…</p>
  if(branches.length && previous===undefined)return <div className="studio notice">
    <h1>Recover local edits</h1>
    <p>Choose a version to open. Your other copies stay on this device.</p>
    <div className="cards">{branches.map(draft=><button key={draft.branch} className="design" onClick={()=>restore(draft)}>
      <span className="cover"><span className="paper recovery">{Object.values(draft.document.nodes).find(n=>n.kind==='heading')?.text || draft.document.site.title}</span></span>
      <strong>Recover {draft.document.pages[draft.pageId].name}</strong><small>{new Date(draft.updatedAt).toLocaleString()}</small>
    </button>)}</div>
    <button onClick={()=>restore(null)}>Open cloud version</button>
    <button onClick={props.home}>Back to workspace</button>
  </div>
  return <Canvas key={scopeKey(session,project)} {...props} previous={previous??undefined} failedRead={failure}/>
}

function Canvas({project,session,home,signOut,onClosed,previous,failedRead}:Props & {previous?:Draft,failedRead:boolean}){
  const [local,setLocal]=useState<LocalState>(previous?'Local saved':'Cloud saved')
  const [cloud,setCloud]=useState<CloudState>("")
  const [outbox]=useState(()=>new Outbox(session,project,setLocal,previous,setCloud))
  useEffect(()=>outbox.start(),[outbox])
  useEffect(()=>{
    const load=()=>void outbox.media.cachePreview(outbox.draft.document)
    load()
    window.addEventListener('online',load)
    return ()=>window.removeEventListener('online',load)
  },[outbox])
  const editor=useEditor(outbox)
  const layout=usePlacement(editor)
  const {state:{doc,pageId,selected},editing,select,edit,add,history}=editor
  const page=doc.pages[pageId]
  const node=selected?doc.nodes[selected]:undefined
  const blocked=!!node&&hasLockedAncestor(doc,node.id)
  const [photo,setPhoto]=useState<{replace?:string}>()
  const [preview,setPreview]=useState(false)
  const [review,setReview]=useState(false)
  const [backup,setBackup]=useState(false)
  const [brief,setBrief]=useState(false)
  const [proposal,setProposal]=useState<'website'|{scopeId:string,density:RefinementDensity}>()
  const [websitePlan,setWebsitePlan]=useState<WebsitePlan>()
  const [inbox,setInbox]=useState(false)
  const [received,setReceived]=useState<string>()
  const [storage,setStorage]=useState(false)
  const [repair,setRepair]=useState(false)
  const [phone,setPhone]=useState(false)
  const [layers,setLayers]=useState(false)
  const [panel,setPanel]=useState<'rail'|'inspector'|null>(null)
  const proposalPlan=proposal==='website'?websitePlan:proposal
    ?refinementPlan(doc,proposal.scopeId,proposal.density,websitePlan?.protected)
    :undefined
  const projectList=node&&node.state==='included'&&page.state==='included'&&!blocked&&!free(node)&&
    (node.kind==='section'||node.kind==='group')&&sectionNodes(doc,node.children).some(id=>doc.nodes[id].kind==='project')
  const unsafe=local==='Saving locally'||local==='Memory only'
  function leave(fn:()=>void) {
    if(unsafe){alert('Save your edits before leaving. Some changes are only in memory.');return}
    if(local==='Cloud saved'||confirm('Unsynced edits will stay on this device. Continue?'))fn()
  }
  useEffect(()=>{
    function warn(e:BeforeUnloadEvent){if(unsafe){e.preventDefault()}}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[unsafe])
  useEffect(()=>{
    function keys(e:KeyboardEvent){
      if(preview || document.querySelector("dialog[open]"))return
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&!e.isComposing){
        e.preventDefault()
        editor.finish()
        void outbox.flush()
        return
      }
      if(e.isComposing||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLInputElement)return
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();history(!e.shiftKey)}
      if(e.key==='Escape'){if(panel)setPanel(null);else select()}
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  })
  function dropMark(id:string){
    const g=layout.guide
    return g?.sibling===id?(g.reason?'invalid':g.position??'choice'):undefined
  }
  function renderLayers(id:string,depth=1){
    const n=doc.nodes[id]
    return <div key={id}>
      <button style={{paddingInlineStart:14+depth*12}} aria-pressed={selected===id}
        onClick={()=>{select(id);setPanel(null)}}>{n.layerName||doc.records[n.recordId??'']?.title||layerName(n)}</button>
      {flowChildren(n).map(child=>renderLayers(child,depth+1))}
    </div>
  }
  function renderObject(child:string){
    const n=doc.nodes[child],group=n.kind==='group'
    const locked=hasLockedAncestor(doc,child)
    function activate(){if(!locked){if(n.kind==='image')setPhoto({replace:child});else if(!editing)edit(child)}}
    return <div key={child} className={group?'object folio-flow':'object'} data-phone-gap={n.phone?.gap} style={group?flowStyle(n):undefined}
      data-folio-node={child} data-sample={n.state==='sample'||undefined} data-drop={dropMark(child)} data-selected={selected===child}
      onClick={e=>{e.stopPropagation();if(selected!==child)select(child)}}
      onDoubleClick={e=>{e.stopPropagation();activate()}}
      tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'&&e.target===e.currentTarget)activate()}}>
      <MoveHandle node={n} layout={layout} disabled={locked||(editing&&selected===child)}/>
      {!phone&&selected===child&&!editing&&!locked&&!group&&activeGroup(editor.state)&&<LayerDrag editor={editor}/>}
      {free(n)?<Freeform doc={doc} node={n} render={renderObject}/>:n.kind==='shape'?<Shape node={n}/>:group?(n.children.length?flowChildren(n).map(renderObject):<small>Empty group</small>):
      n.kind==='link'?<span className="folio-link">{n.text}</span>:
                  n.kind==='project'?<WorkCard doc={doc} pageId={pageId} node={n} media={id=>outbox.media.src(id)} editor/>:
                  n.kind==='image'?<ImageFrame node={n} outbox={outbox}/>:
                  isTextNode(n)?
                    (editing&&selected===child?<TypedText key={n.id} node={n} editor={editor}/>:<TextBlock node={n} editor/>):
                    <p>{n.kind} · editing unavailable</p>}
    </div>
  }
  return <div className="studio editor">
    <button className="skip-canvas" onClick={e=>e.currentTarget.closest('.editor')?.querySelector<HTMLElement>('.page')?.focus()}>Skip to canvas</button>
    <header className="top">
      <Brand home={()=>leave(home)}/>
      <Appearance/>
      <strong className="name">{doc.site.title}</strong>
      <span className="grow"/>
      <div className="save-status" role="status"><small>{local}</small>{cloud&&<small>{cloud}</small>}</div>
      <button onClick={()=>{editor.finish();setBackup(true)}}>Export backup</button>
      <button onClick={()=>{editor.finish();setStorage(true)}}>Storage and recovery</button>
      <VersionHistory outbox={outbox} projectId={project.projectId} editor={editor}/>
      <button onClick={()=>{editor.finish();setBrief(true)}}>Plan website</button>
      <button disabled={!websitePlan} onClick={()=>{editor.finish();setProposal('website')}} title={websitePlan?'Build and compare your kept plan':'Keep a website plan first'}>Try website</button>
      {session.agentConnections&&<button onClick={()=>{editor.finish();setInbox(true)}}>Received proposals</button>}
      <button onClick={()=>setPreview(true)}>Preview</button>
      <button onClick={()=>{editor.finish();setReview(true)}}>Review</button>
      <button className="primary" onClick={()=>{editor.finish();void outbox.flush()}} title="Ctrl / Cmd + S">Save progress</button>
      <button onClick={()=>leave(signOut)}>Sign out</button>
    </header>
    <style>{siteCSS}</style>
    {brief&&<WebsiteBrief doc={doc} pageId={pageId} selected={selected} saved={websitePlan} save={setWebsitePlan} clear={()=>setWebsitePlan(undefined)} close={()=>setBrief(false)}/>}
    {proposalPlan&&<WebsiteProposal outbox={outbox} projectId={project.projectId} editor={editor} plan={proposalPlan} close={()=>setProposal(undefined)}
      revise={proposal==='website'?()=>{setProposal(undefined);setBrief(true)}:undefined}/>}
    {inbox&&<ProposalInbox projectId={project.projectId} close={()=>setInbox(false)} open={id=>{setInbox(false);setReceived(id)}}/>}
    {received&&<WebsiteProposal outbox={outbox} projectId={project.projectId} editor={editor} received={received}
      protectedIds={websitePlan?.protected??[]} close={()=>setReceived(undefined)} back={()=>{setReceived(undefined);setInbox(true)}}/>}
    {storage&&<WorkspaceStatus session={session} outbox={outbox} backup={()=>setBackup(true)} closed={onClosed} close={()=>setStorage(false)}/>}
    {backup&&<Backup projectId={project.projectId} doc={doc} outbox={outbox} session={session} close={()=>setBackup(false)}/>}
    {photo&&<PhotoDialog editor={editor} outbox={outbox} replace={photo.replace} close={()=>setPhoto(undefined)}/>}
    {review&&<Review fix={(issue,device)=>{
      setReview(false)
      setRepair(true)
      setPanel(null)
      setPhone(device==='phone')
      editor.goTo(issue.pageId)
      editor.select(issue.nodeId)
      if(issue.nodeId)focusCanvasNode(issue.nodeId)
      else focusPage(issue.pageId)
    }} project={project} session={session} outbox={outbox} doc={doc} pageId={pageId} close={()=>setReview(false)}/>}
    {preview&&<DraftView pending={outbox.pending} media={id=>outbox.media.preview(id)} snapshot={editor.state} close={()=>setPreview(false)}/>}
    <main className="stage" data-panel={panel}>
      <aside className="rail">
        <nav><button aria-pressed={!layers} onClick={()=>setLayers(false)}>Pages</button>
        <button aria-pressed={layers} onClick={()=>setLayers(true)}>Layers</button></nav>
        {!layers?<Pages media={id=>outbox.media.src(id)} editor={editor} close={()=>setPanel(null)}/>:<div className="layers">
          {!page.sections.length&&<p>No layers yet</p>}
          {page.sections.map((id,i)=><div key={id}>
            <button aria-pressed={selected===id} onClick={()=>{select(id);setPanel(null)}}>Section {i+1}</button>
            {flowChildren(doc.nodes[id]).map(child=>renderLayers(child))}
          </div>)}
          {node&&node.kind!=='section'&&<button disabled={hasLockedAncestor(doc,node.id)} onClick={()=>layout.open(node.id)}>
            Move to
          </button>}
        </div>}
      </aside>
      <div className="desk">
        <div className="tools">
          <button className="compact" onClick={()=>setPanel(panel==='rail'?null:'rail')}>Pages</button>
          <button onClick={()=>add('section')}>＋ Section</button>
          <button onClick={()=>editor.command(addGroup(editor.state))}>Freeform group</button>
          <button disabled={blocked} onClick={()=>add('heading')}><b>T</b> Text</button>
          <button disabled={blocked} onClick={()=>add('text')}>Paragraph</button>
          <button disabled={blocked} onClick={()=>setPhoto({})}>Image</button>
          <button disabled={blocked} onClick={()=>editor.command(addButton(editor.state,crypto.randomUUID(),crypto.randomUUID()))}>Button</button>
          <WorkLibrary editor={editor}/>
          <button aria-label="Undo" title="Undo (Ctrl / Cmd + Z)" disabled={!editor.canUndo} onClick={()=>history(true)}>↶</button>
          <button aria-label="Redo" title="Redo (Ctrl / Cmd + Shift + Z)" disabled={!editor.canRedo} onClick={()=>history(false)}>↷</button>
          <button aria-pressed={phone} onClick={()=>setPhone(!phone)}>Phone layout</button>
          <select className="layout-zoom" aria-label="Canvas zoom" value={layout.zoom}
            onChange={e=>layout.setZoom(Number(e.target.value))}>
            {[25,50,75,100,125,150,200].map(zoom=><option key={zoom} value={zoom}>{zoom===100?'Fit · 100%':zoom+'%'}</option>)}
          </select>
          <button className="compact" onClick={()=>setPanel(panel==='inspector'?null:'inspector')}>Design</button>
        </div>
        <div className="scroll" ref={layout.scaleRef}>
          {cloud==='Sign in to sync'&&<p role="alert">Sign in with your original account, then retry. <a href={session.signIn==='folio'?'/login':session.local?'/local':'/'} target="_blank" rel="noopener noreferrer">Sign in</a> <button onClick={()=>void outbox.flush()}>Retry sync</button></p>}
          {repair&&<p role="status">Repair the selected item, then <button onClick={()=>{editor.finish();setRepair(false);setReview(true)}}>Return to Review</button> to recheck the latest saved version.</p>}
          {cloud==='Conflict'&&<Conflict outbox={outbox} project={project} home={home}/>}
          {cloud==='Save failed'&&<p role="alert">{outbox.lastFailure?.code==='capacity'?'Storage limit reached. Open Storage and recovery to back up pending edits or clean expired files.':outbox.mediaError||'Could not save to the cloud.'} <button onClick={()=>void outbox.flush()}>Retry sync</button></p>}
          {outbox.media.pending(doc)&&cloud!=='Save failed'&&<p role="status">{cloud==='Syncing'?'Uploading image…':'Image waiting to upload'}</p>}
          {failedRead&&<p role="alert">Local copies could not be read. Check browser storage.</p>}
          {local==='Memory only'&&<p role="alert">Local save failed. Edits are only in memory. <button onClick={()=>outbox.save(doc,pageId)}>Retry</button></p>}
          <section className="page" data-phone={phone} style={{...siteThemeStyle(doc.site.theme),...(phone?{width:390,padding:19.5,marginInline:'auto',zoom:layout.zoom/100}:layout.zoom===100?{}:{width:layout.width,padding:window.matchMedia("(max-width:850px)").matches?16:layout.width*.07,zoom:layout.zoom/100,marginInline:'auto'})}}
            tabIndex={0} aria-label={page.name+' canvas'} onClick={()=>{select();setPanel(null)}}>
            <EntryTitle doc={doc} pageId={pageId}/>
            {!page.sections.length&&<div className="insert" onClick={e=>e.stopPropagation()}>
              <button className="primary" onClick={()=>add('heading')}>Add text</button>
              <button onClick={()=>add('section')}>Add section</button>
            </div>}
            {page.sections.map((id,i)=><div key={id} className="section folio-flow" tabIndex={-1} data-phone-gap={doc.nodes[id].phone?.gap} style={flowStyle(doc.nodes[id])} data-folio-node={id} data-drop={dropMark(id)} data-selected={selected===id}
              onClick={e=>{e.stopPropagation();select(id)}}>
              {!doc.nodes[id].children.length&&<div className="insert">
                <button onClick={e=>{e.stopPropagation();select(id);add('heading')}}>Add text to section {i+1}</button>
              </div>}
              {flowChildren(doc.nodes[id]).map(renderObject)}
            </div>)}
            <EntryList doc={doc} pageId={pageId} editor/>
          </section>
        </div>
        {(layout.guide||layout.notice)&&!layout.choice&&<p className="layout-feedback" role="status">
          {layout.guide?guideMessage(layout.guide):layout.notice}
        </p>}
      </div>
      <Inspector editor={editor}>
        <div className="properties"><SampleNotice editor={editor}/><small>{page.name}{node?' / '+node.kind:''}</small>
          {phone&&node&&!blocked&&<Phone key={"phone-"+node.id} editor={editor} node={node}/>}
          {node&&<Layers key={"layer-"+node.id} editor={editor} node={node}/>}
          {projectList&&<ProjectListLayout key={'refinement-'+node.id} tryLayout={density=>{editor.finish();setProposal({scopeId:node.id,density})}}/>}
          {blocked?<small>Unlock the layer to edit it.</small>:node?.kind==='image'?<PhotoSettings node={node} open={()=>setPhoto({replace:node.id})}/>:
          node?.kind==='project'?<WorkSettings key={node.id} node={node} editor={editor} outbox={outbox}/>:
          node&&isTextNode(node)?(hasLockedAncestor(doc,node.id)?<p>Unlock this block to edit its text or style.</p>:
            <TextSettings key={node.id} node={node} editor={editor} edit={()=>{setPanel(null);edit(node.id)}}/>):
          <PageSettings key={selected??pageId} editor={editor}/>}
          {!node&&<SiteStyle editor={editor}/>}
          {node&&<FlowControls node={node} editor={editor} layout={layout}/>}
        </div>
      </Inspector>
    </main>
    {layout.choice&&<MoveDialog editor={editor} layout={layout}/>}
  </div>
}

function ProjectListLayout({tryLayout}:{tryLayout:(density:RefinementDensity)=>void}){
  const [density,setDensity]=useState<RefinementDensity>('compact')
  return <form className="project-list-layout" onSubmit={e=>{e.preventDefault();tryLayout(density)}}>
    <label>Project list layout
      <select value={density} onChange={e=>setDensity(e.target.value==='cards'?'cards':'compact')}>
        <option value="compact">Compact rows</option>
        <option value="cards">Cards</option>
      </select>
    </label>
    <button type="submit">Try layout</button>
  </form>
}
