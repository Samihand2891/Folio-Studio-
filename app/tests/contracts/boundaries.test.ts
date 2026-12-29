import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join,dirname,normalize} from 'node:path'
import ts from 'typescript'
import {createHash} from 'node:crypto'

const allowed:Record<string,string[]> = {
  studio:['document','renderer'], renderer:['document'], document:[],server:['document','renderer'],pages:['studio','server']
}
function check(file:string, source:string) {
  const from = ['src/env.d.ts','src/middleware.ts'].includes(file)?'pages':file.split('/')[1]
  for(const imp of ts.preProcessFile(source,true,true).importedFiles) {
    const name=imp.fileName
    if(!['server','pages'].includes(from)) assert(!/^(cloudflare:|node:|@astrojs\/cloudflare)/.test(name), file)
    const path=normalize(name.startsWith('.')?join(dirname(file),name):name)
    if(!path.startsWith('src/'))continue
    const [,to,sub]=path.split('/')
    if(to!==from) assert(allowed[from]?.includes(to) && (!sub || (/^index(\.ts)?$/.test(sub) || (from==='server' && to==='renderer' && sub==='server'))),file+' → '+path)
  }
}
test('module imports cross only at entry points',()=>{
  assert.throws(()=>check('src/studio/view.tsx',"import db from '../server/storage/db'"))
  for(const path of readdirSync('src',{recursive:true,encoding:'utf8'})){
    if(/\.(tsx?|astro)$/.test(path))check('src/'+path,readFileSync('src/'+path,'utf8'))
  }
})
test('preserve the original and a portable synthetic fixture',()=>{
  let v=JSON.parse(readFileSync('tests/fixtures/v1.json','utf8'))
  assert.equal(v.version,1)
  assert.equal(v.pages.length,4)
  assert.equal(v.design.length,4)
  const work=v.design[3]
  assert.equal(work.notes,'PRIVATE_FIXTURE')
  assert.deepEqual([work.items[0].caption,work.items[0].caption2],['Morning','Evening'])
  const original=createHash('sha256').update(readFileSync('../index.html')).digest('hex')
  assert.equal(original,readFileSync('tests/fixtures/baseline.sha256','utf8').split(' ')[0])
})
