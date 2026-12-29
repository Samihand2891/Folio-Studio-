import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
const res=await fetch('http://127.0.0.1:4321/api/smoke')
assert.equal(res.status,200)
assert.deepEqual(await res.json(),{build:'folio-m1-local'})
for(const file of readdirSync('dist',{recursive:true,encoding:'utf8'})){
  assert(!file.endsWith('index.html'))
  if(/\.(html|js|mjs|css)$/.test(file))assert(!readFileSync('dist/'+file,'utf8').includes('folio.restored.1'))
}
console.log('Local Workers build verified. No legacy app in dist.')
