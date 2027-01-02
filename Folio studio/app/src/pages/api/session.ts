import type {APIRoute} from 'astro'
export const GET:APIRoute=({locals})=>{
 const {actor,workspaceId,csrf,local,signIn}=locals.session
 return Response.json({accountId:actor,workspaceId,csrf,local,signIn,
  ...(import.meta.env.MODE==='mcp-studio-fixture'?{agentConnections:true}:{}),limits:{projects:5,pages:30}})
}
