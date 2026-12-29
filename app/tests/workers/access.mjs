import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const base='http://127.0.0.1:4321'
const root=await fetch(base,{redirect:'manual'})
assert.equal(root.status,302)
assert.equal(root.headers.get('location'),'/local')
assert.equal((await fetch(base+'/api/session')).status,401)
assert.equal((await fetch(base+'/api/projects')).status,401)
assert.equal(execFileSync('curl',['-s','-o','/dev/null','-w','%{http_code}','-H','Host: localhost:4321',base+'/local']).toString(),'404')
console.log('Local redirect and protected API verified')
