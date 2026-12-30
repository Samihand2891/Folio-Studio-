import {z} from 'zod'
import {websitePlanSchema,type WebsiteCandidate,type WebsitePlan,type Design} from '../../../document'
import {ApiError,digest} from '../../http'
import {currentHead} from '../../storage/revisions'
import {getProject} from '../projects'
import {checkActive,type Bindings,type Session} from '../session'
import {verifyAssets} from '../assets'
import {Composition} from './composition'
import {arrangePortfolio} from './layout'
import {addDetails} from './details'
import {refineProjects} from './refinement'

const input=z.strictObject({baseRevisionId:z.uuid(),requestId:z.uuid(),plan:websitePlanSchema})
const engine='local-editorial-v1'
const stale=()=>new ApiError(409,'candidate-stale','Save and plan again from the latest design.')
function checkCancelled(signal?:AbortSignal){
  if(signal?.aborted)throw new ApiError(409,'candidate-cancelled','Candidate cancelled. The saved design is unchanged.')
}

export function composeWebsite(source:Design,plan:WebsitePlan){
  const draft=new Composition(source,plan)
  if(plan.refinement){
    refineProjects(draft,plan.refinement)
    return draft.finish()
  }
  arrangePortfolio(draft)
  addDetails(draft)
  return draft.finish()
}

export async function createWebsiteCandidate(b:Bindings,s:Session,projectId:string,data:unknown,signal?:AbortSignal):Promise<WebsiteCandidate>{
  checkCancelled(signal)
  const parsed=input.safeParse(data)
  if(!parsed.success)throw new ApiError(422,'candidate-input','Use a saved revision, a request ID and a version 1 website plan.')
  const {baseRevisionId,requestId,plan}=parsed.data
  const saved=await getProject(b,s,projectId)
  checkCancelled(signal)
  if(saved.revisionId!==baseRevisionId)throw stale()
  const planDigest=await digest(JSON.stringify(plan))
  const candidateId=await digest(JSON.stringify([engine,s.issuer,s.actor,s.workspaceId,projectId,baseRevisionId,requestId,planDigest]))
  checkCancelled(signal)
  const proposal=composeWebsite(saved.document,plan)
  await verifyAssets(b,s,proposal.document.assets)
  await checkActive(b.DB,s)
  if(await currentHead(b.DB,s,projectId)!==baseRevisionId)throw stale()
  checkCancelled(signal)
  return {version:1,engine,projectId,baseRevisionId,requestId,planDigest,candidateId,...proposal}
}
