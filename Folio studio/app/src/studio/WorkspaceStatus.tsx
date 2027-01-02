import {useEffect,useRef,useState} from 'react'
import {Failure,request,write,type Session} from './api'
import {owner} from './backup'
import {clearClosedWorkspace,type Outbox} from './outbox'
import './recovery.css'
type Usage={bytes:number,limit:number,mediaBytes:number,mediaLimit:number,projects:number,projectLimit:number,warning:boolean,pins:{kind:string,count:number}[],assetPins:{kind:string,count:number}[]}
type Challenge={challengeId:string,expiresAt:number,requiresSignIn:boolean}
const mib=(n:number)=>(n/1024/1024).toFixed(1)+' MiB'
export function supportDetails(outbox?:Outbox){
 const e=outbox?.lastFailure
 const id=e?.requestId
 const requestId=id&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)?id.toLowerCase():null
 const code=e?.code&&['capacity','limit','busy','conflict','replay','image','document','quota'].includes(e.code)?e.code:e?'unclassified':null
 return JSON.stringify({build:'folio-m1-local',operation:e?'save':'workspace',status:e&&Number.isInteger(e.status)&&e.status>=0&&e.status<=599?e.status:null,code,requestId,online:navigator.onLine,pending:!!outbox?.pending},null,2)
}
export function WorkspaceStatus({session,outbox,backup,closed,close}:{session:Session,outbox?:Outbox,backup?:()=>void,closed:()=>void,close:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 const [usage,setUsage]=useState<Usage>(),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const [challenge,setChallenge]=useState<Challenge>(),[fresh,setFresh]=useState(false),[ack,setAck]=useState(false),[phrase,setPhrase]=useState('')
 const [closing,setClosing]=useState(false),[verifiedClosed,setVerifiedClosed]=useState(false)
 const [diagnostics,setDiagnostics]=useState(false)
 const allowed=session.signIn!=='folio'&&(!session.local||['C','R'].includes(session.accountId))
 const cursors=useRef<Record<string,string|undefined>>({})
 useEffect(()=>{dialog.current!.showModal();void load()},[])
 async function run(action:()=>Promise<void>){
  if(busy)return
  setBusy(true);setError('')
  try{await action()}catch(e){setError(e instanceof Failure?e.message:e instanceof Error?e.message:'Could not reach Folio. Keep your pending work and retry.')}
  finally{setBusy(false)}
 }
 async function load(){await run(async()=>{await owner(session);setUsage(await request<Usage>('workspace/usage'))})}
 async function cleanup(){await run(async()=>{
  const result=await write<{staged:{folder:string,nextCursor?:string}[]}>('workspace/cleanup',await owner(session),{cursors:cursors.current})
  for(const item of result.staged)cursors.current[item.folder]=item.nextCursor
  setNotice('Cleanup pass completed. Current designs and active pins remain protected. Run again for additional eligible objects.')
  setUsage(await request<Usage>('workspace/usage'))
 })}
 async function begin(){await run(async()=>{setChallenge(await write<Challenge>('workspace/closure',await owner(session),{}));setFresh(false);setAck(false);setPhrase('');setClosing(true)})}
 async function finishDevice(){
  await outbox?.haltClosed()
  await clearClosedWorkspace(session)
  closed()
 }
 async function confirm(){await run(async()=>{
  const result=await write<{closed:boolean}>('workspace/closure',await owner(session),{challengeId:challenge!.challengeId,confirm:phrase},'DELETE')
  if(result.closed!==true)throw Error('Closure was not confirmed. Keep your recovery and check workspace status.')
  setVerifiedClosed(true)
  await finishDevice()
 })}
 const detail=supportDetails(outbox)
 async function copyDetails(){
  try{
   await navigator.clipboard.writeText(detail)
   setNotice('Support details copied.')
  }catch{
   setNotice('Clipboard unavailable. Select and copy the reviewed details.')
  }
 }
 return <dialog className="recovery-dialog" ref={dialog} aria-labelledby="workspace-status-title" onCancel={e=>{e.preventDefault();if(!busy&&!verifiedClosed)close()}}>
  <header><h2 id="workspace-status-title">Storage and recovery</h2><button disabled={busy||verifiedClosed} onClick={close}>Close storage</button></header>
  {error&&<p role="alert">{error}</p>}
  {verifiedClosed?<><p>Your workspace is closed. Access is revoked. Device cleanup did not finish; retry it before leaving this browser.</p><button disabled={busy} onClick={()=>void run(finishDevice)}>Retry device cleanup</button></>:<>
   {outbox?.lastFailure&&<p role="status">{outbox.lastFailure.status===429?'The save reached a storage or request limit.':'The last save did not finish.'} Keep this tab open until you have a backup. Keep a private backup, review usage, then retry Save progress.</p>}
   {backup?<button onClick={()=>{close();backup()}}>Export backup</button>:<p>Open each design to export its private backup before closing this workspace.</p>}
   {usage?<>
    <p>{mib(usage.bytes)} of {mib(usage.limit)} stored · {usage.projects} of {usage.projectLimit} designs</p>
    <p>{mib(usage.mediaBytes)} of {mib(usage.mediaLimit)} original media</p>
    {usage.warning&&<p role="status">Storage is at or above 80%. Back up before adding more media.</p>}
    {usage.projects>=usage.projectLimit&&<p>Design limit reached. Continue editing an existing design or back it up. Cleanup does not remove designs.</p>}
    <h3>Protected storage</h3>
    <ul>{[...usage.pins,...usage.assetPins].map((pin,i)=><li key={i}>{pin.kind}: {pin.count} active pins</li>)}</ul>
    <p>Current heads, named checkpoints and active review, import and export dependencies are protected. Ordinary history retains 30 saves plus daily saves from seven active UTC days. Orphans wait at least 24 hours and are rechecked before removal.</p>
    <button disabled={busy} onClick={()=>void cleanup()}>Clean expired temporary files</button>
   </>:<p>{busy?"Checking storage…":"Usage is unavailable. Backup and pending device recovery remain available."}</p>}
   <button disabled={busy} onClick={()=>void load()}>Refresh usage</button>
   {notice&&<p role="status">{notice}</p>}
   <h3>Report a failed save</h3>
   <p>Review support details before copying. They exclude design text, images, paths, account IDs, credentials and filenames.</p>
   <button onClick={()=>setDiagnostics(!diagnostics)}>Review support details</button>
   {diagnostics&&<><label>Support details<textarea aria-label="Support details" readOnly rows={10} value={detail}/></label><button onClick={()=>void copyDetails()}>Copy support details</button></>}
   <h3>Close workspace</h3>
   <p>Closing revokes access immediately and schedules controlled removal after 30 days. Keep your backups first. Downloaded files, disconnected devices and provider backups remain outside this operation.</p>
   {!allowed&&<p>{session.signIn==='folio'?'This sign-in method cannot verify the fresh authentication required for closure.':'Closure is disabled for the protected local A/B fixtures.'}</p>}
   {!closing?<button disabled={busy||!allowed} onClick={()=>void begin()}>Review workspace closure</button>:<>
    <p>Closure verification expires at {new Date(challenge!.expiresAt).toLocaleTimeString()}. Nothing has been removed.</p>
    {challenge?.requiresSignIn&&<p>Sign out and sign in freshly in another tab, then verify here. The server refuses closure without fresh authentication evidence. <a href="/cdn-cgi/access/logout" target="_blank" rel="noreferrer">Open sign-in reset</a></p>}
    <button disabled={busy} onClick={()=>void run(async()=>{await owner(session);setFresh(true);setNotice('Account checked. Final closure still requires server verification.')})}>Verify signed-in account</button>
    <label><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/>I saved my required private backups and understand access will be revoked</label>
    <label>Type CLOSE WORKSPACE<input value={phrase} onChange={e=>setPhrase(e.target.value)} autoComplete="off"/></label>
    <footer><button disabled={busy} onClick={()=>{setClosing(false);setChallenge(undefined);setAck(false);setPhrase('')}}>Cancel closure</button><button disabled={busy||!fresh||!ack||phrase!=='CLOSE WORKSPACE'||Date.now()>=challenge!.expiresAt} onClick={()=>void confirm()}>Confirm workspace closure</button></footer>
   </>}
  </>}
 </dialog>
}
