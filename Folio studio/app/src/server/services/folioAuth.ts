import {betterAuth,type BetterAuthOptions} from 'better-auth'
import {z} from 'zod'
import {ApiError,readJson} from '../http'
import {admitIdentity,type Bindings} from './session'

const configured=(b:Bindings)=>b.FOLIO_AUTH==='on' && !!b.FOLIO_AUTH_SECRET && b.FOLIO_AUTH_SECRET.length>=32 &&
 !b.ACCESS_ISSUER && !b.ACCESS_AUDIENCE && b.LOCAL_FIXTURES!=='on' &&
 typeof b.STUDIO_ORIGIN==='string' && /^https:\/\/[^/@?#]+$/.test(b.STUDIO_ORIGIN)

export function folioAuthAvailable(url:URL,b:Bindings){
 return configured(b)&&url.origin===b.STUDIO_ORIGIN
}
export function googleAvailable(b:Bindings){return !!b.GOOGLE_CLIENT_ID&&!!b.GOOGLE_CLIENT_SECRET}
export const folioIssuer='folio'

export function folioAuthOptions(b:Bindings):BetterAuthOptions{
 return {
  appName:'Folio Studio', baseURL:b.STUDIO_ORIGIN, secret:b.FOLIO_AUTH_SECRET,
  database:b.DB,
  logger:{disabled:true},
  advanced:{useSecureCookies:true,cookiePrefix:'folio',
   ipAddress:{ipAddressHeaders:['cf-connecting-ip']}},
  rateLimit:{enabled:true,storage:'database',modelName:'folio_auth_rate',window:60,max:30,
   customRules:{'/sign-in/email':{window:60,max:8}}},
  emailAndPassword:{enabled:true,disableSignUp:true,requireEmailVerification:true,minPasswordLength:12,maxPasswordLength:128},
  user:{modelName:'folio_auth_user',validateUserInfo:async ({user})=>{
   const allowed=typeof user.email==='string'&&user.emailVerified===true&&await b.DB.prepare(
    'SELECT 1 FROM memberships WHERE issuer=? AND email=? AND active=1'
   ).bind(folioIssuer,user.email).first()
   if(!allowed)return {error:'not_invited',errorDescription:'Sign in with the verified email on your invitation.'}
  }},
  account:{modelName:'folio_auth_account',updateAccountOnSignIn:false,
   accountLinking:{enabled:false},storeStateStrategy:'database'},
  verification:{modelName:'folio_auth_verification'},
  session:{modelName:'folio_auth_session',expiresIn:8*60*60,disableSessionRefresh:true,cookieCache:{enabled:false}},
  socialProviders:googleAvailable(b)?{google:{
   clientId:b.GOOGLE_CLIENT_ID!,clientSecret:b.GOOGLE_CLIENT_SECRET!,prompt:'select_account',
   disableIdTokenSignIn:true,includeGrantedScopes:false
  }}:{},
  databaseHooks:{account:{create:{before:async account=>({data:{...account,
   accessToken:null,refreshToken:null,idToken:null,accessTokenExpiresAt:null,refreshTokenExpiresAt:null}})}}},
  onAPIError:{errorURL:'/login?result=google-error'}
 }
}

function authFor(request:Request,b:Bindings){
 if(!folioAuthAvailable(new URL(request.url),b))throw new ApiError(404,'missing','Sign-in is unavailable here.')
 return betterAuth(folioAuthOptions(b))
}

export async function admitFolio(request:Request,b:Bindings){
 const result=await authFor(request,b).api.getSession({headers:request.headers,query:{disableCookieCache:true}})
 if(!result?.user.emailVerified)throw new ApiError(401,'signin','Sign in again.')
 const session=await admitIdentity(request,b,{
  actor:result.user.id,email:result.user.email,issuer:folioIssuer,proof:result.session.token
 },false)
 return {...session,signIn:'folio' as const}
}

const credentials=z.strictObject({email:z.email().max(254),password:z.string().min(1).max(128)})
const jsonHeaders={'Content-Type':'application/json'}
const badSignIn=()=>new ApiError(401,'signin','Check your email and password, then try again.')
export async function handleFolioAuth(request:Request,b:Bindings){
 const url=new URL(request.url)
 const auth=authFor(request,b)
 const path=url.pathname.slice('/api/auth'.length)
 if(request.method==='GET'&&path==='/callback/google'&&googleAvailable(b)){
  const response=await auth.handler(request)
  return new Response(response.body,{status:response.status,headers:response.headers})
 }
 if(request.method!=='POST'||url.search||!['/sign-in/email','/sign-in/social','/sign-out'].includes(path))
  throw new ApiError(404,'missing','Choose a sign-in method.')
 if(request.headers.get('Origin')!==url.origin)throw new ApiError(403,'denied','Start sign-in on Folio Studio.')
 let input:unknown={}
 if(path==='/sign-in/email'){
  const body=credentials.safeParse(await readJson(request,2048))
  if(!body.success)throw badSignIn()
  input={...body.data,rememberMe:false}
 }
 if(path==='/sign-in/social'){
  if(!googleAvailable(b))throw new ApiError(404,'missing','Google sign-in is unavailable.')
  input={provider:'google',callbackURL:'/',errorCallbackURL:'/login?result=google-error',disableRedirect:true}
 }
 const headers=new Headers(request.headers)
 headers.delete('Content-Length')
 headers.set('Content-Type',jsonHeaders['Content-Type'])
 const response=await auth.handler(new Request(url,{method:'POST',headers,body:JSON.stringify(input)}))
 if(response.status===429)throw new ApiError(429,'rate-limit','Wait a minute before trying again.')
 if(!response.ok){
  if(path==='/sign-in/email'&&response.status<500)throw badSignIn()
  throw new ApiError(503,'unavailable','Could not complete sign-in. Try again.')
 }
 const result=new Headers(jsonHeaders)
 for(const cookie of response.headers.getSetCookie())result.append('Set-Cookie',cookie)
 if(path==='/sign-in/social'){
  const {url:location}=await response.json() as {url:string}
  const destination=new URL(location)
  if(destination.origin!=='https://accounts.google.com'||destination.pathname!=='/o/oauth2/v2/auth')
   throw new ApiError(503,'unavailable','Could not start Google sign-in.')
  return Response.json({url:destination.href},{headers:result})
 }
 // Better Auth may include a token in an email sign-in response. Only the
 // signed, HttpOnly session cookie crosses the browser boundary.
 return Response.json({ok:true},{headers:result})
}

