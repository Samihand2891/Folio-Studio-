import {z} from 'zod'
import {projectVisitor} from '../../document'
import {pageFile} from '../../renderer'
import {ApiError,digest} from '../http'
import {type Bindings,type Session,checkActive} from './session'
import {getProject} from './projects'
import {insertReview,reviewRow,updateCheck} from '../storage/reviews'

const rendererVersion='folio-static-3:flow-1:gallery-1:projects-1:text-2:structure-1:layers-1:writing-1:phone-1:review-1'
const stale=()=>new ApiError(409,'review-stale','Review the latest saved version.')
const createInput=z.strictObject({mutationId:z.uuid(),revisionId:z.uuid()})
const checkInput=z.strictObject({digest:z.string().regex(/^[0-9a-f]{64}$/),device:z.enum(['desktop','phone']),status:z.enum(['pass','fail'])})

async function candidate(b:Bindings,s:Session,projectId:string,revisionId:string){
 const head=await getProject(b,s,projectId)
 if(head.revisionId!==revisionId)throw stale()
 const projected=projectVisitor(head.document)
 const routes=projected.document.site.pageIds.map(id=>({id,file:pageFile(projected.document,id)}))
 const paths=new Set<string>()
 for(const route of routes){
  if(paths.has(route.file))projected.issues.push({severity:'block',code:'route',pageId:route.id,message:'Choose a unique page address.'})
  paths.add(route.file)
 }
 const data={...projected,rendererVersion,routes}
 return {...data,digest:await digest(JSON.stringify(data))}
}

export async function getReview(b:Bindings,s:Session,projectId:string,reviewId:string){
 const row=await reviewRow(b.DB,s,projectId,reviewId)
 if(!row)throw new ApiError(404,'missing','Open an available review.')
 if(row.expiresAt<=Date.now())throw stale()
 const frozen=await candidate(b,s,projectId,row.revisionId)
 if(row.digest!==frozen.digest)throw stale()
 await checkActive(b.DB,s)
 return {...row,...frozen,ready:row.desktop==='pass'&&row.phone==='pass'&&!frozen.issues.some(i=>i.severity==='block')}
}
export async function createReview(b:Bindings,s:Session,projectId:string,data:unknown){
 const input=createInput.safeParse(data)
 if(!input.success)throw new ApiError(422,'review-input','Choose a saved revision.')
 const {mutationId,revisionId}=input.data
 const prior=await reviewRow(b.DB,s,projectId,mutationId,true)
 if(prior&&prior.revisionId!==revisionId)throw stale()
 if(prior)return getReview(b,s,projectId,prior.reviewId)
 const frozen=await candidate(b,s,projectId,revisionId)
 await insertReview(b.DB,s,projectId,revisionId,crypto.randomUUID(),mutationId,frozen.digest,Date.now()+86400000)
 const saved=await reviewRow(b.DB,s,projectId,mutationId,true)
 if(!saved||saved.revisionId!==revisionId)throw stale()
 return getReview(b,s,projectId,saved.reviewId)
}
export async function checkReview(b:Bindings,s:Session,projectId:string,id:string,data:unknown){
 const input=checkInput.safeParse(data)
 if(!input.success)throw new ApiError(422,'check-input','Choose a device and record the check.')
 const {digest,device,status}=input.data
 const review=await getReview(b,s,projectId,id)
 if(review.digest!==digest)throw stale()
 const changed=await updateCheck(b.DB,s,projectId,id,digest,device,status)
 if(!changed.meta.changes)throw stale()
 return getReview(b,s,projectId,id)
}
