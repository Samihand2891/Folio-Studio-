import type {APIRoute} from 'astro'
import {z} from 'zod'
import {cleanupWorkspace,readJson,ApiError} from '../../../server'
const cursor=z.string().max(2048).optional()
const input=z.strictObject({cursors:z.strictObject({drafts:cursor,originals:cursor,images:cursor,parts:cursor}).optional()})
export const POST:APIRoute=async({locals:l,request})=>{
 const parsed=input.safeParse(request.body?await readJson(request,10000):{})
 if(!parsed.success)throw new ApiError(422,'cleanup','Use the cleanup continuation returned for this workspace.')
 return Response.json(await cleanupWorkspace(l.bindings,l.session,Date.now(),parsed.data.cursors))
}
