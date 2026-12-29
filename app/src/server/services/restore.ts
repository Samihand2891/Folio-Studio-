import {z} from 'zod'
import {compareDesigns,documentSchema,id,restorePage} from '../../document'
import {ApiError,digest} from '../http'
import {checkActive,type Bindings,type Session} from './session'
import {checkpoint} from '../storage/checkpoints'
import {commit,currentHead,saveReceipt} from '../storage/revisions'
import {getRevision} from './revisions'
import {verifyAssets} from './assets'

const replay=()=>new ApiError(409,'replay','Choose a new mutation ID after changing the request.')
const stale=()=>new ApiError(409,'conflict','The design has changed. Preview the restore again.')
const checkpointInput=z.strictObject({mutationId:z.uuid(),revisionId:z.uuid(),name:z.string().trim().min(1).max(120)})
const input=z.strictObject({
 mutationId:z.uuid(),baseRevisionId:z.uuid(),targetRevisionId:z.uuid(),pageId:id.optional(),
 slug:z.string().min(1).max(64).optional(),preview:z.boolean(),previewDigest:z.string().regex(/^[0-9a-f]{64}$/).optional()
})

export async function nameCheckpoint(b:Bindings,s:Session,project:string,data:unknown){
 const request=checkpointInput.safeParse(data)
 if(!request.success)throw new ApiError(422,'invalid','Choose a saved revision and name up to 120 characters.')
 const {name,mutationId,revisionId}=request.data
 const hash=await digest(JSON.stringify(request.data))
 const row=await checkpoint(b.DB,s,project,revisionId,name,mutationId,hash)
 if(!row)throw new ApiError(404,'missing','Choose a retained version.')
 const {requestDigest,...value}=row
 if(requestDigest!==hash)throw replay()
 await checkActive(b.DB,s)
 return value
}

export async function restore(b:Bindings,s:Session,projectId:string,data:unknown){
 const parsed=input.safeParse(data)
 if(!parsed.success||(!parsed.data.pageId&&parsed.data.slug)||(!parsed.data.preview&&!parsed.data.previewDigest))
  throw new ApiError(422,'invalid','Preview the selected version before restoring.')
 const {mutationId,baseRevisionId,targetRevisionId,pageId,slug,preview,previewDigest}=parsed.data
 const requestDigest=await digest(JSON.stringify(parsed.data))
 const receipt=async()=>{
  const value=await saveReceipt(b.DB,s,projectId,mutationId,'restore')
  if(!value)return null
  if(value.requestDigest!==requestDigest)throw replay()
  return {projectId,revisionId:value.revisionId,digest:value.digest}
 }
 if(!preview){
  const accepted=await receipt()
  if(accepted)return accepted
 }
 const head=await currentHead(b.DB,s,projectId)
 if(!head)throw new ApiError(404,'missing','Choose an available design.')
 if(head!==baseRevisionId){
  const accepted=!preview&&await receipt()
  if(accepted)return accepted
  throw stale()
 }
 const [{document:current},{document:past}]=await Promise.all([
  getRevision(b,s,projectId,baseRevisionId),getRevision(b,s,projectId,targetRevisionId)
 ])
 let plan
 try{plan=pageId?restorePage(current,past,pageId,slug):{document:past,changes:[]}}
 catch(e){throw new ApiError(422,'restore',e instanceof Error?e.message:'Check the page.', 'pageId')}
 const result=documentSchema.safeParse(plan.document)
 if(!result.success){
  const issue=result.error.issues[0]
  throw new ApiError(422,'restore',issue.message,issue.path.join('.'))
 }
 const document=result.data
 await verifyAssets(b,s,document.assets)
 const body=JSON.stringify(document)
 const proof=await digest(JSON.stringify({projectId,baseRevisionId,targetRevisionId,pageId,slug,body}))
 if(preview)return {document,previewDigest:proof,changes:plan.changes,comparison:compareDesigns(current,document)}
 if(proof!==previewDigest)throw stale()
 await commit(b,s,{projectId,mutationId,baseRevisionId,restoreFrom:targetRevisionId,requestDigest,
  title:document.site.title,body,manifest:JSON.stringify(document.assets)})
 await checkActive(b.DB,s)
 const accepted=await receipt()
 if(accepted)return accepted
 if(await currentHead(b.DB,s,projectId)!==baseRevisionId)throw stale()
 throw new ApiError(429,'limit','Check workspace capacity, then preview this version again.')
}
