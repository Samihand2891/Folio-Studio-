import type {APIRoute} from 'astro'
export const GET:APIRoute=({locals})=>{
 const {actor,workspaceId,csrf,local}=locals.session
 return Response.json({accountId:actor,workspaceId,csrf,local,limits:{projects:5,pages:30}})
}
