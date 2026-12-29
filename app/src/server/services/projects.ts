import {verifyAssets} from './assets'
import {z} from 'zod'
import {blank,documentSchema} from '../../document'
import {ApiError,digest} from '../http'
import {checkActive,type Session,type Bindings} from './session'
import {creationReceipt,insertProject,list,head} from '../storage/projects'
export const listProjects=async(b:Bindings,s:Session)=>({projects:await list(b.DB,s)})
export async function getProject(b:Bindings,s:Session,id:string){
 const value=await head(b,s,id)
 if(!value)throw new ApiError(404,'missing','Open an available design.')
 await checkActive(b.DB,s)
 return {...value,document:documentSchema.parse(value.document)}
}
const input=z.strictObject({title:z.string().trim().min(1).max(150),mutationId:z.uuid(),document:documentSchema.optional()})
export async function createProject(b:Bindings,s:Session,data:unknown){
 const validated=input.safeParse(data)
 if(!validated.success){
   const issue=validated.error.issues[0]
   throw new ApiError(422,'invalid',issue.message,issue.path.join('.'))
 }
 const request=validated.data
 const hash=await digest(JSON.stringify(request))
 const receipt=()=>creationReceipt(b.DB,s,request.mutationId)
 let result=await receipt()
 if(!result){
   const doc=request.document??blank(request.title)
   if(doc.site.title!==request.title)throw new ApiError(422,'starter','Use the same title for the design and starter.')
   await verifyAssets(b,s,doc.assets)
   await insertProject(b,s,request.title,JSON.stringify(doc),request.mutationId,hash,JSON.stringify(doc.assets))
   await checkActive(b.DB,s)
   result=await receipt()
 }
 if(!result)throw new ApiError(429,'limit','Check workspace storage and the five-design limit.')
 if(result.requestDigest!==hash)throw new ApiError(409,'replay','Use a fresh mutation ID for a different design.')
 return {projectId:result.projectId,revisionId:result.revisionId}
}
