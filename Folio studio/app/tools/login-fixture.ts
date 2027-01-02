import {createHash,randomBytes,randomUUID} from 'node:crypto'
import {readdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
import {generateKeyPair,exportJWK,SignJWT} from 'jose'
import {hashPassword} from 'better-auth/crypto'
import {certificate} from './mcp-oauth'
import {localMigrations} from './mcp-local'
import {folioIssuer} from '../src/server/services/folioAuth'

type Person={email:string,subject?:string,verified?:boolean}
const fixtureClient='folio-local-signin.apps.googleusercontent.com'
const googleOrigin='https://accounts.google.com'

export async function loginSandbox({port,google=false}:{port:number,google?:boolean}){
 const origin='https://127.0.0.1:'+port
 const redirect=origin+'/api/auth/callback/google'
 const directory=resolve('test-results/login-build')
 const modulesRoot=join(directory,'server')
 const chunks=(await readdir(modulesRoot,{recursive:true})).filter(path=>path!=='entry.mjs'&&path.endsWith('.mjs'))
 const modules=['entry.mjs',...chunks].map(path=>({type:'ESModule' as const,path:join(modulesRoot,path)}))
 const keys=google?await generateKeyPair('RS256'):undefined
 const jwk=keys?{...await exportJWK(keys.publicKey),kid:'local-fixture',alg:'RS256',use:'sig'}:undefined
 const secret=randomBytes(48).toString('base64url')
 const clientSecret=randomBytes(32).toString('base64url')
 const issued=new Map<string,{person:Person,challenge:string,nonce:string|null}>()
 let tokenExchanges=0,blockedOutbound=0

 async function provider(request:Request){
  if(google&&request.url==='https://www.googleapis.com/oauth2/v3/certs'&&request.method==='GET')
   return Response.json({keys:[jwk]})
  if(google&&request.url==='https://oauth2.googleapis.com/token'&&request.method==='POST'&&keys){
   const form=new URLSearchParams(await request.text()),code=form.get('code')??''
   const details=issued.get(code)
   const expected=createHash('sha256').update(form.get('code_verifier')??'').digest('base64url')
   if(!details||form.get('grant_type')!=='authorization_code'||form.get('redirect_uri')!==redirect||
     form.get('client_id')!==fixtureClient||form.get('client_secret')!==clientSecret||expected!==details.challenge)
    return Response.json({error:'invalid_grant'},{status:400})
   issued.delete(code)
   tokenExchanges++
   const {email,subject,verified}=details.person
   const id_token=await new SignJWT({email,email_verified:verified??true,name:'Synthetic creator',
    ...(details.nonce?{nonce:details.nonce}:{})})
    .setProtectedHeader({alg:'RS256',kid:'local-fixture'}).setIssuer(googleOrigin).setAudience(fixtureClient)
    .setIssuedAt().setExpirationTime('5m').setSubject(subject??'fixture-'+email).sign(keys.privateKey)
   return Response.json({id_token,access_token:randomBytes(32).toString('base64url'),
    token_type:'Bearer',scope:'openid email profile',expires_in:300})
  }
  blockedOutbound++
  return new Response(null,{status:403})
 }

 const tls=await certificate()
 const worker={name:'folio-login',routes:[origin+'/*'],modulesRoot,modules,compatibilityDate:'2026-06-01',
  compatibilityFlags:['nodejs_compat'],assets:{directory:join(directory,'client'),binding:'ASSETS'},
  d1Databases:['DB'],r2Buckets:['BUCKET'],images:{binding:'IMAGES'},kvNamespaces:['SESSION'],
  bindings:{FOLIO_AUTH:'on',STUDIO_ORIGIN:origin,FOLIO_AUTH_SECRET:secret,
   ...(google?{GOOGLE_CLIENT_ID:fixtureClient,GOOGLE_CLIENT_SECRET:clientSecret}:{})},outboundService:provider}
 const mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port,https:true,...tls,
  cf:false,logRequests:false,workers:[worker]}))
 try{
  const DB=await mf.getD1Database('DB') as unknown as D1Database
  await localMigrations(DB)
  async function invite(email:string){
   if(!email.endsWith('@example.invalid'))throw Error('Use disposable example.invalid identities.')
   const workspaceId=randomUUID()
   await DB.prepare('INSERT INTO memberships(workspace_id,issuer,email) VALUES (?,?,?)').bind(workspaceId,folioIssuer,email).run()
   return workspaceId
  }
  async function seedPassword(email:string){
   const workspaceId=await invite(email),userId=randomUUID()
   const password=randomBytes(24).toString('base64url'),hash=await hashPassword(password),now=new Date().toISOString()
   await DB.batch([
    DB.prepare(`INSERT INTO folio_auth_user (id,name,email,emailVerified,createdAt,updatedAt) VALUES (?,?,?,1,?,?)`)
     .bind(userId,'Synthetic creator',email,now,now),
    DB.prepare(`INSERT INTO folio_auth_account (id,accountId,providerId,userId,password,createdAt,updatedAt)
     VALUES (?,?,'credential',?,?,?,?)`).bind(randomUUID(),userId,userId,hash,now,now)
   ])
   return {email,password,workspaceId,userId}
  }
  function googleCallback(input:string|URL,person:Person){
   if(!google||!person.email.endsWith('@example.invalid'))throw Error('Use the enabled synthetic Google fixture.')
   const url=new URL(input),params=url.searchParams
   const challenge=params.get('code_challenge'),state=params.get('state')
   if(url.origin!==googleOrigin||url.pathname!=='/o/oauth2/v2/auth'||params.get('client_id')!==fixtureClient||
     params.get('redirect_uri')!==redirect||params.get('code_challenge_method')!=='S256'||!challenge||!state)
    throw Error('Unexpected Google authorization request.')
   const code=randomBytes(24).toString('base64url')
   issued.set(code,{person,challenge,nonce:params.get('nonce')})
   return redirect+'?'+new URLSearchParams({state,code})
  }
  return {origin,mf,DB,invite,seedPassword,googleCallback,outbound:()=>({tokenExchanges,blockedOutbound})}
 }catch(error){await mf.dispose();throw error}
}
