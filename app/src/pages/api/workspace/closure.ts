import type {APIRoute} from 'astro'
import {ApiError,readJson} from '../../../server'
import {closureChallenge,closeWorkspace} from '../../../server'
export const POST:APIRoute=async({locals:l})=>Response.json(await closureChallenge(l.bindings,l.session))
export const DELETE:APIRoute=async({locals:l,request})=>{
 if(l.session.local&&!['C','R'].includes(l.session.actor))throw new ApiError(403,'fixture','Use a disposable local C or R workspace for closure.')
 return Response.json(await closeWorkspace(l.bindings,l.session,await readJson(request,1024)))
}
