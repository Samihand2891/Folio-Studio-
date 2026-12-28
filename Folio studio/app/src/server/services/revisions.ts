import {listCheckpoints,usedBytes} from '../storage/checkpoints'
import {verifyAssets} from './assets'
import {z} from 'zod'
import {documentSchema} from '../../document'
import {ApiError,digest} from '../http'
import {checkActive,type Bindings,type Session} from './session'
import {commit,currentHead,history,saveReceipt,snapshot} from '../storage/revisions'

const missing=()=>new ApiError(404,'missing','Choose an available design or version.')
const input=z.strictObject({baseRevisionId:z.uuid(),mutationId:z.uuid(),document:documentSchema})

export async function listRevisions(b:Bindings,s:Session,projectId:string){
 const revisions=await history(b.DB,s,projectId)
 if(!revisions.length)throw missing()
 const checkpoints=await listCheckpoints(b.DB,s,projectId)
 const bytes=await usedBytes(b.DB,s)
 await checkActive(b.DB,s)
 return {revisions,checkpoints,storage:{bytes,limit:1073741824},retention:{ordinary:30,days:7}}
}

export async function getRevision(b:Bindings,s:Session,projectId:string,id:string){
 const row=await snapshot(b,s,projectId,id)
 if(!row)throw missing()
 await checkActive(b.DB,s)
 return {...row,document:documentSchema.parse(row.document)}
}

function normalized(data:unknown){
 return JSON.stringify(data,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
   ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
}

export async function saveRevision(b:Bindings,s:Session,projectId:string,data:unknown){
 const parsed=input.safeParse(data)
 if(!parsed.success){
  const issue=parsed.error.issues[0]
  throw new ApiError(422,'invalid',issue.message,issue.path.join('.'))
 }
 const {mutationId,baseRevisionId,document}=parsed.data
 const requestDigest=await digest(normalized(parsed.data))
 const receipt=()=>saveReceipt(b.DB,s,projectId,mutationId)
 const resolve=async()=>{
  const result=await receipt()
  if(!result)return null
  if(requestDigest!==result.requestDigest)throw new ApiError(409,'replay','Use a new mutation ID for changed content.')
  return {projectId,revisionId:result.revisionId,digest:result.digest}
 }
 const prior=await resolve()
 if(prior)return prior
 const current=await currentHead(b.DB,s,projectId)
 if(!current)throw missing()
 if(current===baseRevisionId){
  await verifyAssets(b,s,document.assets)
  await commit(b,s,{projectId,baseRevisionId,mutationId,requestDigest,title:document.site.title,body:JSON.stringify(document),manifest:JSON.stringify(document.assets)})
 }
 await checkActive(b.DB,s)
 const outcome=await resolve()
 if(outcome)return outcome
 if(await currentHead(b.DB,s,projectId)===baseRevisionId)
   throw new ApiError(429,'limit','Wait a minute and retry. If saving still fails, check workspace capacity.')
 throw new ApiError(409,'conflict','Compare this draft with the newer saved version.')
}
