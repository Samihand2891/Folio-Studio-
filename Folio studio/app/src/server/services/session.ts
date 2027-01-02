import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'
import { active,bindInvite,type Scope } from '../storage/accounts'
import { ApiError,digest } from '../http'

export type Bindings = {
  DB:D1Database
  BUCKET:R2Bucket
  IMAGES:ImagesBinding
  STUDIO_ORIGIN?:string
  ACCESS_ISSUER?:string
  ACCESS_AUDIENCE?:string
  LOCAL_FIXTURES?:string
  FOLIO_AUTH?:string
  FOLIO_AUTH_SECRET?:string
  GOOGLE_CLIENT_ID?:string
  GOOGLE_CLIENT_SECRET?:string
}
export type Session=Scope & {csrf:string,local:boolean,signIn?:'folio',authenticatedAt?:number,proofDigest?:string}
const denied=()=>new ApiError(403,'denied','Access denied. Check your invitation.')
const expired=()=>new ApiError(401,'signin','Sign in again.')
export function localOnly(origin:string,b:Bindings,dev:boolean){
  return dev && origin==='http://127.0.0.1:4321' && b.LOCAL_FIXTURES==='on' && !b.STUDIO_ORIGIN
}
const keys=new Map<string,ReturnType<typeof createRemoteJWKSet>>()
async function verified(request:Request,b:Bindings,local:boolean,fixtureKeys?:JWTVerifyGetKey){
 if(local){
   const value=request.headers.get('cookie')?.match(/(?:^|;\s*)folio-local=([^;]+)/)?.[1]
   if(!value||value==='expired')throw expired()
   if(!/^[ABCR]$/.test(value))throw denied()
   return {actor:value,email:value.toLowerCase()+'@example.invalid',issuer:'local',proof:'dev-'+value,authenticatedAt:Date.now()}
 }
 const issuer=b.ACCESS_ISSUER,audience=b.ACCESS_AUDIENCE,proof=request.headers.get('Cf-Access-Jwt-Assertion')
 if(!issuer||!audience||!proof||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer))throw expired()
 if(fixtureKeys)return verifyAssertion(proof,issuer,audience,fixtureKeys)
 let jwks=keys.get(issuer)
 if(!jwks){
   jwks=createRemoteJWKSet(new URL(issuer+'/cdn-cgi/access/certs'))
   keys.set(issuer,jwks)
 }
 return verifyAssertion(proof,issuer,audience,jwks)
}
export async function verifyAssertion(proof:string,issuer:string,audience:string,jwks:JWTVerifyGetKey){
 try{
   const {payload}=await jwtVerify(proof,jwks,{issuer,audience,algorithms:['RS256'],requiredClaims:['exp','iat','sub','email']})
   if(typeof payload.sub!=='string'||!payload.sub.trim()||typeof payload.email!=='string'||!payload.email.trim()||payload.type!=='app'||typeof payload.iat!=='number'||payload.iat>Date.now()/1000)throw expired()
   return {actor:payload.sub,email:payload.email.trim(),issuer,proof,authenticatedAt:typeof payload.auth_time==='number'?payload.auth_time*1000:undefined}
 }catch{throw expired()}
}
export async function admit(request:Request,b:Bindings,dev:boolean,fixtureKeys?:JWTVerifyGetKey):Promise<Session>{
 const origin=new URL(request.url).origin
 const local=localOnly(origin,b,dev)
 if(!local&&(!origin.startsWith('https://')||origin!==b.STUDIO_ORIGIN))throw denied()
 return admitIdentity(request,b,await verified(request,b,local,dev?fixtureKeys:undefined),local)
}
export async function admitIdentity(request:Request,b:Bindings,
 identity:{actor:string,email:string,issuer:string,proof:string,authenticatedAt?:number},local:boolean):Promise<Session>{
 const origin=new URL(request.url).origin
 const {proof,...id}=identity
 const csrf=await digest('folio-write:'+proof)
 if(!['GET','HEAD'].includes(request.method)&&
    (request.headers.get('Origin')!==origin||request.headers.get('X-Folio-CSRF')!==csrf))throw denied()
 const workspaceId=await bindInvite(b.DB,id)
 if(!workspaceId)throw denied()
 const session={workspaceId,actor:id.actor,issuer:id.issuer,csrf,local,authenticatedAt:id.authenticatedAt,proofDigest:await digest(proof)}
 await checkActive(b.DB,session)
 return session
}
export async function checkActive(db:D1Database,scope:Scope) {
 if(!await active(db,scope))throw denied()
}
