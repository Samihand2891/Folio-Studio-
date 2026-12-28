import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const host='http://127.0.0.1:4321'
const db=sql=>execFileSync('npm',['run','db','--',sql],{stdio:'pipe'})
const session=(key='',extra={})=>fetch(host+'/api/session',{headers:{cookie:'folio-local='+key,...extra}})
for(const key of ['A','B']){
 const res=await session(key)
 assert.equal(res.status,200)
 assert.equal(res.headers.get('cache-control'),'private, no-store')
 assert.ok(res.headers.get('x-request-id'))
 assert.equal((await res.json()).workspaceId,'workspace-'+key)
}
for(const [key,status] of [['',401],['expired',401],['C',403]])assert.equal((await session(key)).status,status)
assert.match(execFileSync('curl',['-s','-o','/dev/null','-w','%{http_code}','-H','Host: localhost:4321','-b','folio-local=A',host+'/api/session']).toString(),/403/)
const {csrf}=await (await session('A')).json()
for(const [origin,token] of [['https://invalid.example',csrf],[host,'wrong']]){
 const res=await fetch(host+'/api/session',{method:'POST',headers:{cookie:'folio-local=A',origin,'X-Folio-CSRF':token}})
 assert.equal(res.status,403)
}
const clear="DROP TRIGGER IF EXISTS fixture_revoke; DROP TRIGGER IF EXISTS fixture_read; DELETE FROM memberships WHERE issuer='local' AND email='r@example.invalid' AND workspace_id='fixture-revoke';"
try{
 db(clear+"INSERT INTO memberships(workspace_id,issuer,email) VALUES ('fixture-revoke','local','r@example.invalid');")
 db("CREATE TRIGGER fixture_read BEFORE UPDATE OF subject ON memberships WHEN NEW.workspace_id='workspace-B' BEGIN SELECT RAISE(ABORT,'unexpected write'); END;")
 assert.equal((await session('B')).status,200)
 db("CREATE TRIGGER fixture_revoke AFTER UPDATE OF subject ON memberships WHEN NEW.workspace_id='fixture-revoke' BEGIN UPDATE memberships SET active=0 WHERE workspace_id=NEW.workspace_id; END;")
 assert.equal((await session('R')).status,403)
 assert.equal((await session('R')).status,403)
 assert.equal((await session('A')).status,200)
}finally{
 db(clear)
}
console.log('Local Workers signed-in read, expiry, host, CSRF and mid-request revocation passed')
