import {useEffect,useRef,useState} from 'react'
import type {AgentSnapshotGrant} from '../document'
import {Failure,request,sameOwner,sessionInfo,type Session,type Summary} from './api'
import './agents.css'

type Connection={id:string,clientName:string,projectId:string,revisionId:string,scopes:string[],offline:boolean,
 expiresAt:number,lastUsedAt:number|null,selection:AgentSnapshotGrant}
type Received={proposalId:string,baseRevisionId:string,expiresAt:number,clientName:string}

function useDialog(){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null
  ref.current?.showModal()
  return ()=>previous?.focus()
 },[])
 return ref
}

function message(e:unknown){
 return e instanceof Failure?e.message:'The connection request was interrupted. Try again.'
}

export function AgentConnections({session,projects,close}:{session:Session,projects:Summary[],close:()=>void}){
 const dialog=useDialog()
 const [connections,setConnections]=useState<Connection[]>()
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 const [selected,setSelected]=useState<Connection>()
 const running=useRef(false)
 const active=useRef(true)
 async function load(signal?:AbortSignal){
  const {connections}=await request<{connections:Connection[]}>('mcp/connections',{signal})
  if(active.current)setConnections(connections)
 }
 useEffect(()=>{
  active.current=true
  const controller=new AbortController()
  void load(controller.signal).catch(e=>{if(!controller.signal.aborted)setError(message(e))})
  return ()=>{active.current=false;controller.abort()}
 },[])
 async function revoke(){
  if(running.current||!selected)return
  running.current=true;setBusy(true);setError('')
  try{
   const current=await sessionInfo()
   if(!sameOwner(session,current)||!current.agentConnections)throw new Failure(401,'Return to the original workspace.')
   const response=await fetch('/api/mcp/connections/'+encodeURIComponent(selected.id),{
    method:'DELETE',headers:{'X-Folio-CSRF':current.csrf},cache:'no-store',redirect:'manual'
   })
   if(response.status!==204&&response.status!==404)throw new Failure(response.status,'Could not revoke this connection. Try again.')
   if(active.current){
    setConnections(items=>items?.filter(item=>item.id!==selected.id))
    setSelected(undefined)
   }
  }catch(e){if(active.current)setError(message(e))}
  finally{running.current=false;if(active.current)setBusy(false)}
 }
 return <dialog ref={dialog} className="agent-panel" aria-label="Agent connections" onCancel={e=>{e.preventDefault();if(!running.current)close()}}>
  <h2>Agent connections</h2>
  <p>Connect from a registered local test client. Folio asks you to approve the exact saved content before the client can read it.</p>
  <p className="agent-break">Local test endpoint <code>https://127.0.0.1:8792/mcp</code></p>
  <p>Connections end at expiry, when the saved revision changes or when you revoke access.</p>
  {error&&<p role="alert">{error}</p>}
  {!connections&&!error&&<p role="status">Checking connections…</p>}
  {connections?.length===0&&<p>No active connections.</p>}
  <ul>{connections?.map(connection=><li key={connection.id}>
   <strong>{connection.clientName}</strong>
   <p>{projects.find(item=>item.projectId===connection.projectId)?.title||'Saved design'} · {connection.selection.pages.length} shared pages · {
    connection.scopes.includes('folio:write')?'Read and submit proposals':'Read only'}</p>
   <details><summary>Connection details</summary>
    <p>{connection.selection.pages.reduce((sum,page)=>sum+page.placementIds.length,0)} shared placements · {
     connection.offline?'Continued access allowed':'No continued access'}</p>
    <p>Expires {new Date(connection.expiresAt).toLocaleString()}</p>
    {connection.lastUsedAt!==null&&<p>Last used {new Date(connection.lastUsedAt).toLocaleString()}</p>}
   </details>
   <button disabled={busy} onClick={()=>{setError('');setSelected(connection)}}>Revoke access</button>
  </li>)}</ul>
  {selected&&<section aria-label="Confirm revocation">
   <p>Revoke {selected.clientName}? Pending proposals from this connection become unavailable.</p>
   <div className="agent-actions"><button disabled={busy} onClick={()=>setSelected(undefined)}>Keep connection</button>
    <button className="primary" disabled={busy} onClick={()=>void revoke()}>Confirm revoke</button></div>
  </section>}
  <footer><button disabled={busy} onClick={()=>{setError('');void load().catch(e=>setError(message(e)))}}>Refresh</button>
   <button disabled={busy} onClick={close}>Close</button></footer>
 </dialog>
}

export function ProposalInbox({projectId,close,open}:{projectId:string,close:()=>void,open:(id:string)=>void}){
 const dialog=useDialog()
 const [proposals,setProposals]=useState<Received[]>()
 const [error,setError]=useState('')
 const [refresh,setRefresh]=useState(0)
 useEffect(()=>{
  const controller=new AbortController()
  setError('');setProposals(undefined)
  void request<{proposals:Received[]}>('mcp/projects/'+projectId+'/proposals',{signal:controller.signal}).then(result=>{
   if(!controller.signal.aborted)setProposals(result.proposals)
  }).catch(e=>{if(!controller.signal.aborted)setError(message(e))})
  return ()=>controller.abort()
 },[projectId,refresh])
 return <dialog ref={dialog} className="agent-panel" aria-label="Received proposals" onCancel={e=>{e.preventDefault();close()}}>
  <h2>Received proposals</h2>
  <p>Only proposals for the current saved revision appear here. Opening a proposal leaves your draft as it is.</p>
  {error&&<p role="alert">{error}</p>}
  {!proposals&&!error&&<p role="status">Checking for proposals…</p>}
  {proposals?.length===0&&<p>No proposals for this saved version.</p>}
  <ul>{proposals?.map((proposal,index)=><li key={proposal.proposalId}>
   <strong>{proposal.clientName}</strong>
   <p>Expires {new Date(proposal.expiresAt).toLocaleString()}</p>
   <button onClick={()=>open(proposal.proposalId)} aria-label={'Open proposal '+(index+1)+' from '+proposal.clientName}>Open proposal</button>
  </li>)}</ul>
  <footer><button onClick={()=>setRefresh(value=>value+1)}>Refresh</button><button onClick={close}>Close</button></footer>
 </dialog>
}
