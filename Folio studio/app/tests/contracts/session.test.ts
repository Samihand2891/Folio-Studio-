import {test} from 'node:test'
import assert from 'node:assert/strict'
import {admit,localOnly,type Bindings} from '../../src/server'
test('fixture identities fail closed on configured hosts and builds',async()=>{
 const origin='http://127.0.0.1:4321'
 const b={LOCAL_FIXTURES:'on'} as Bindings
 assert.equal(localOnly(origin,b,false),false)
 assert.equal(localOnly(origin,{...b,STUDIO_ORIGIN:'https://studio.example'},true),false)
 await assert.rejects(admit(new Request('https://studio.example/api/session',{headers:{cookie:'folio-local=A','cf-access-authenticated-user-email':'a@example.invalid'}}),{...b,STUDIO_ORIGIN:'https://studio.example'},false),{status:401})
})

import {createLocalJWKSet,exportJWK,generateKeyPair,SignJWT} from 'jose'
import {verifyAssertion} from '../../src/server/services/session'
test('only a valid signed, current Access application identity is accepted',async()=>{
 const {publicKey,privateKey}=await generateKeyPair('RS256')
 const jwks=createLocalJWKSet({keys:[await exportJWK(publicKey)]})
 const iss='https://example.cloudflareaccess.com',aud='folio-test'
 const iat=Math.floor(Date.now()/1000)
 const claims={iss,aud,iat,exp:iat+90,sub:'creator-A',type:'app',email:'a@example.invalid'}
 const check=async(patch:object)=>{
   const jwt=await new SignJWT({...claims,...patch}).setProtectedHeader({alg:'RS256'}).sign(privateKey)
   return verifyAssertion(jwt,iss,aud,jwks)
 }
 assert.equal((await check({})).actor,'creator-A')
 for(const patch of [{iss:'other'},{aud:'other'},{sub:''},{sub:undefined},{exp:iat-1},{nbf:iat+60},{iat:iat+30},{type:'service'},{email:''}])
   await assert.rejects(check(patch),{status:401})
})
