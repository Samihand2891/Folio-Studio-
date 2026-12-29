import {Media,type LocalImage} from './media'
import type { Design } from '../document'
import { request, Failure, sessionInfo, sameOwner, write, type Session, type Project } from './api'

export type Flight = { document: Design, generation:number, mutationId:string, baseRevisionId:string }
export type Draft = {
  scope: string, branch: string, generation: number, updatedAt: number,
  baseRevisionId: string, document: Design, pageId: string, flight?:Flight, images?:Record<string,LocalImage>
}

export const scopeKey=(session:Session,project:Project)=>JSON.stringify([
  location.origin,session.accountId,session.workspaceId,project.projectId
])

function openStore():Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('FolioStudio.beta',2)
    request.onupgradeneeded=()=>{
      const db=request.result
      if(!db.objectStoreNames.contains('outbox')){
        const store=db.createObjectStore('outbox',{keyPath:['scope','branch']})
        store.createIndex('scope','scope')
      }
      // Additive v2 migration: preserve every existing outbox record.
      if(!db.objectStoreNames.contains('closed'))db.createObjectStore('closed')
    }
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{request.result.onversionchange=()=>request.result.close();resolve(request.result)}
    request.onblocked=()=>reject(Error('Close other studio tabs and retry.'))
  })
}
export async function recover(scope:string):Promise<Draft[]> {
  const db=await openStore()
  try {
    return await new Promise<Draft[]>((resolve,reject)=>{
      const records=db.transaction('outbox').objectStore('outbox').index('scope').getAll(scope)
      records.onsuccess=()=>resolve(records.result)
      records.onerror=()=>reject(records.error)
    })
  } finally {db.close()}
}

function ownerScope(scope:string){
 try{return JSON.stringify(JSON.parse(scope).slice(0,3))}catch{return ''}
}
export async function clearClosedWorkspace(session:Session){
 const key=JSON.stringify([location.origin,session.accountId,session.workspaceId])
 const db=await openStore()
 try{
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction(['outbox','closed'],'readwrite',{durability:'strict'})
   tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error)
   // This fence and deletion are atomic. Another tab cannot repopulate the scope.
   tx.objectStore('closed').put(true,key)
   const cursor=tx.objectStore('outbox').openCursor()
   cursor.onsuccess=()=>{
    const item=cursor.result
    if(!item)return
    if(ownerScope(item.value.scope)===key)item.delete()
    item.continue()
   }
  })
 }finally{db.close()}
 const channel=new BroadcastChannel('folio.session')
 channel.postMessage({type:'workspace-closed',accountId:session.accountId,workspaceId:session.workspaceId})
 channel.close()
}

// An editing session owns a fresh branch. Only replace the recovered copy
// in the same transaction and only if another tab has not advanced it.
async function persist(draft:Draft,previous?:Draft,done=false) {
  const db=await openStore()
  try {
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction(['outbox','closed'],'readwrite',{durability:'strict'})
      tx.oncomplete=()=>resolve()
      tx.onabort=()=>reject(tx.error)
      const store=tx.objectStore('outbox')
      const fence=tx.objectStore('closed').get(ownerScope(draft.scope))
      fence.onsuccess=()=>{
        if(fence.result){tx.abort();return}
        if(done)store.delete([draft.scope,draft.branch])
        else store.put(draft)
      }
      if(previous) {
        const key=[previous.scope,previous.branch]
        const old=store.get(key)
        old.onsuccess=()=>{if(old.result?.generation===previous.generation) store.delete(key)}
      }
    })
  } finally {db.close()}
}

export type LocalState='Saving locally'|'Local saved'|'Memory only'|'Cloud saved'
export type CloudState=''|'Offline'|'Syncing'|'Sign in to sync'|'Conflict'|'Save failed'
export class Outbox {
  private queue=Promise.resolve()
  private busy?:Promise<boolean>
  private timer?:number
  private lastStart=0
  private retries=0
  private retryAt=0
  private active=true
  private synced=0
  private paused:CloudState=''
  draft:Draft
  readonly media:Media
  mediaError=''
  lastFailure?:Failure

  constructor(private session:Session,private project:Project,private notify:(status:LocalState)=>void,
    private previous?:Draft,private cloud:(value:CloudState)=>void=()=>{}) {
    this.media=new Media({...previous?.images})
    this.draft={scope:scopeKey(session,project),generation:0,baseRevisionId:project.revisionId,
      document:project.document,pageId:project.document.site.homeId,updatedAt:project.updatedAt,
      ...previous,branch:crypto.randomUUID()}
  }
  get pending(){return this.draft.generation!==this.synced}

  private store(done=false) {
    const draft=this.draft
    draft.images=this.media.capture(draft.document,draft.flight?.document)
    this.queue=this.queue.then(async()=>{
      try {
        await persist(draft,this.previous,done)
        this.previous=undefined
        if(this.draft===draft)this.notify(done?'Cloud saved':'Local saved')
      } catch {
        if(this.draft===draft)this.notify(done?'Cloud saved':'Memory only')
      }
    })
    return this.queue
  }
  save(document:Design,pageId:string) {
    this.draft={...this.draft,document,pageId,updatedAt:Date.now(),generation:this.draft.generation+1}
    this.notify('Saving locally')
    this.schedule()
    return this.store()
  }

  private schedule(){
    if(!this.active || this.paused || !navigator.onLine || this.retries)return
    this.lastStart ||= Date.now()
    clearTimeout(this.timer)
    const delay=Math.min(2000,Math.max(0,this.lastStart+15000-Date.now()))
    this.timer=window.setTimeout(()=>void this.flush(),delay)
  }
  private offline=()=>{this.cloud(this.paused==='Conflict'?'Conflict':'Offline');clearTimeout(this.timer)}
  private online=()=>{if(!this.paused)void this.flush();else this.cloud(this.paused)}
  private expired=()=>this.pause('Sign in to sync')
  private pause(status:CloudState) {
    this.paused=status
    clearTimeout(this.timer)
    this.cloud(status)
  }
  start(){
    this.active=true
    if(!navigator.onLine)this.offline()
    else if(this.pending)this.schedule()
    window.addEventListener('online',this.online)
    window.addEventListener('offline',this.offline)
    window.addEventListener('folio-expired',this.expired)
    return ()=>{
      this.active=false
      this.media.dispose()
      clearTimeout(this.timer)
      window.removeEventListener('online',this.online)
      window.removeEventListener('offline',this.offline)
      window.removeEventListener('folio-expired',this.expired)
    }
  }
  flush():Promise<boolean>{
    if(this.busy)return this.busy
    clearTimeout(this.timer)
    this.lastStart=0
    if(this.paused==='Conflict'||!this.active)return Promise.resolve(false)
    if(!navigator.onLine){this.offline();return Promise.resolve(false)}
    if(Date.now()<this.retryAt){
      this.timer=window.setTimeout(()=>void this.flush(),this.retryAt-Date.now())
      return Promise.resolve(false)
    }
    this.paused=''
    this.busy=this.commit().finally(()=>{this.busy=undefined})
    return this.busy
  }

  async verifyOwner(){
    const session=await sessionInfo()
    if(!this.active||!sameOwner(session,this.session)){
      if(this.active)window.dispatchEvent(new Event('folio-owner-changed'))
      throw new Failure(401,'Sign in with the original account to continue.')
    }
    return session
  }

  // A restore already has a Worker revision. Adopt its receipt without
  // enqueuing a second save. Undo is a normal revision against this base.
  async adoptRestore(base:string,revisionId:string,document:Design,pageId:string){
    await this.queue
    await this.verifyOwner()
    if(!this.active||this.pending||this.paused||this.draft.baseRevisionId!==base)
      throw new Failure(409,'The draft changed. Reopen the saved design to compare versions.')
    this.draft={...this.draft,document,pageId,baseRevisionId:revisionId,
      generation:this.draft.generation+1,updatedAt:Date.now(),flight:undefined}
    this.synced=this.draft.generation
    this.notify('Cloud saved')
    this.cloud('')
    void this.media.cachePreview(document)
  }

  async resolveConflict(choice:'both'|'mine'|'cloud',expected:Draft,head:Project){
    const session=await this.verifyOwner()
    const check=()=>this.active&&this.paused==='Conflict'&&expected===this.draft
    if(!check()||head.projectId!==this.project.projectId)throw new Failure(409,'Compare the latest copies again.')
    const path='projects/'+head.projectId
    if(choice==='cloud'){
      if((await request<Project>(path)).revisionId!==head.revisionId)throw new Failure(409,'The cloud copy changed.')
    }else{
      const document=await this.media.prepare(expected.document,session,check)
      if(!check())throw new Failure(409,'The local copy changed.')
      // Rebuild the operation key after an ambiguous reply, even across reloads.
      // A different choice, document or overwrite target gets a fresh key.
      const input=JSON.stringify([choice,expected.flight?.mutationId??expected.branch,
        choice==='mine'?head.revisionId:null,document])
      const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input)))
      const hex=Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
      const operation=[hex.slice(0,8),hex.slice(8,12),'4'+hex.slice(13,16),'9'+hex.slice(17,20),hex.slice(20,32)].join('-')
      if(!check())throw new Failure(409,'The local copy changed.')
      if(choice==='both'){
        const title=document.site.title.slice(0,136).trimEnd()+' · local copy'
        document.site.title=title
        const copy=await write<{projectId:string,revisionId:string}>('projects',session,{mutationId:operation,title,document})
        if(!copy.projectId||!copy.revisionId)throw Error('Missing project receipt')
      }else{
        const checkpoint=await write<{revisionId:string}>(path+'/checkpoints',session,{name:'Before conflict resolution',mutationId:operation,revisionId:head.revisionId})
        if(!check()||checkpoint.revisionId!==head.revisionId)throw new Failure(409,'The local copy changed.')
        const saved=await write<{projectId:string,revisionId:string}>(path+'/revisions',session,
          {mutationId:operation,baseRevisionId:head.revisionId,document},'PUT')
        if(saved.projectId!==head.projectId||!saved.revisionId)throw Error('Missing revision receipt')
      }
    }
    await this.verifyOwner()
    await this.queue
    if(!check())throw new Failure(409,'Compare the latest copies again.')
    await persist(expected,this.previous,true)
    this.synced=expected.generation
    this.active=false
  }

  async haltClosed(){
    this.active=false;clearTimeout(this.timer)
    await this.busy
    await this.queue
    this.media.dispose()
  }

  private async commit():Promise<boolean>{
    try {
      while(this.pending&&this.active) {
        this.cloud('Syncing')
        const session=await sessionInfo()
        if(!sameOwner(session,this.session)){
          this.pause('Sign in to sync')
          window.dispatchEvent(new Event('folio-owner-changed'))
          return false
        }
        const flight=this.draft.flight??{
          mutationId:crypto.randomUUID(),baseRevisionId:this.draft.baseRevisionId,
          document:this.draft.document,generation:this.draft.generation
        }
        this.draft={...this.draft,flight}
        await this.store()
        if(!navigator.onLine){this.offline(); return false}
        if(!this.active||this.paused)return false
        const {generation,...body}=flight
        this.mediaError=''
        if(Object.keys(body.document.assets).length){
          try{
            body.document=await this.media.prepare(body.document,session,()=>this.active&&!this.paused)
          }catch(e){
            // The revision request hasn't started. Retry the current selection after undo or replacement.
            this.draft={...this.draft,flight:undefined}
            this.mediaError=e instanceof Failure?e.message:'Image upload interrupted. Retry with the local copy.'
            await this.store()
            if(e instanceof Failure&&e.status===409)throw new Failure(503,this.mediaError)
            throw e
          }
          // Pin verified IDs before PUT so a lost reply can be retried exactly.
          this.draft={...this.draft,flight:{...body,generation}}
          await this.store()
          if(!this.active||this.paused)return false
        }
        const path='projects/'+this.project.projectId+'/revisions'
        const result=await write<{revisionId:string,projectId:string,digest:string}>(path,session,body,'PUT')
        if(!result.revisionId||!result.digest||result.projectId!==this.project.projectId)throw Error('Invalid receipt')
        this.synced=generation
        this.draft={...this.draft,flight:undefined,baseRevisionId:result.revisionId}
        await this.store(!this.pending)
        this.retries=0
        this.lastFailure=undefined
      }
      this.cloud(navigator.onLine?'':'Offline')
      return !this.pending
    } catch(error){
      if(!this.active)return false
      this.lastFailure=error instanceof Failure?error:new Failure(0,'Save interrupted.')
      const status=error instanceof Failure?error.status:0
      if(status===422||status===413){
        this.draft={...this.draft,flight:undefined}
        await this.store()
      }
      if(status===409)this.pause('Conflict')
      else if(status===401||status===403)this.pause('Sign in to sync')
      else if(!navigator.onLine)this.offline()
      else if((status>=500||!status||status===429)&&this.retries<3){
        this.cloud('Save failed')
        const retry=error instanceof Failure?error.retryAfter:0
        const ms=Math.max((retry||0)*1000,(750+Math.random()*250)*2**this.retries++)
        this.retryAt=Date.now()+ms
        clearTimeout(this.timer)
        this.timer=window.setTimeout(()=>void this.flush(),ms)
      } else this.pause('Save failed')
      return false
    }
  }
}
