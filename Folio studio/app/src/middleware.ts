import {defineMiddleware} from 'astro:middleware'
import {env} from 'cloudflare:workers'
import {admit,admitFolio,ApiError,secureResponse,localOnly,failure,folioAuthAvailable,handleFolioAuth,loadOAuthStudioFixture,type Bindings} from './server'
export const onRequest=defineMiddleware(async ({url,request,locals,cookies},next)=>{
 const bindings=env as unknown as Bindings
 let res:Response
 const id=crypto.randomUUID()
 try {
   if(import.meta.env.DEV && url.origin==='http://127.0.0.1:4321' && url.pathname==='/api/smoke')return next()
   locals.bindings=bindings
   const local=localOnly(url.origin,bindings,import.meta.env.DEV)
   if(import.meta.env.MODE==='mcp-studio-fixture'){
     const {admitOAuthStudio,oauthStudioResponse}=await loadOAuthStudioFixture()
     if(url.pathname.startsWith('/api/mcp/'))res=await oauthStudioResponse(request,bindings,true)
     else{
       locals.session=await admitOAuthStudio(request,bindings,true)
       res=await next()
     }
   }else if(url.pathname.startsWith('/api/mcp/')||url.pathname==='/mcp/consent'){
     res=new Response(null,{status:404})
   }else if(folioAuthAvailable(url,bindings)){
     if(url.pathname.startsWith('/api/auth/'))res=await handleFolioAuth(request,bindings)
     else if(url.pathname==='/login')res=request.method==='GET'?await next():new Response(null,{status:405})
     else if(url.pathname==='/local')res=new Response(null,{status:404})
     else{
       try { locals.session=await admitFolio(request,bindings) }
       catch(error){
         if(request.method!=='GET'||url.pathname!=='/'||!(error instanceof ApiError)||![401,403].includes(error.status))throw error
         return secureResponse(new Response(null,{status:302,headers:{Location:error.status===403?'/login?result=invite':'/login'}}),url.pathname,id,false)
       }
       res=await next()
     }
   }else if(url.pathname==='/login'||url.pathname.startsWith('/api/auth/')||bindings.FOLIO_AUTH==='on'){
     res=new Response(null,{status:404})
   }else if(url.pathname==='/local'){
     res=local && request.method==='GET' ? await next() : new Response(null,{status:404})
   }else if(local && request.method==='GET' && url.pathname==='/' && !cookies.has('folio-local')){
     res=new Response(null,{status:302,headers:{Location:'/local'}})
   }else{
     locals.session=await admit(request,bindings,import.meta.env.DEV)
     res=await next()
   }
 }catch(e){res=failure(e)}
 return secureResponse(res,url.pathname,id,import.meta.env.DEV)
})
