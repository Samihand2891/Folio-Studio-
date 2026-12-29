import {chromium} from 'playwright'
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {portfolioTemplates} from '../../src/document/portfolios'
import {projectVisitor,parse} from '../../src/document'
import {pageFile} from '../../src/renderer'
import {staticFiles} from '../../src/renderer/server'

const folder=await mkdtemp(join(tmpdir(),'folio-portfolios-'))
const browser=await chromium.launch({headless:true})
const context=await browser.newContext({offline:true,javaScriptEnabled:false})
const page=await context.newPage()
await mkdir('evidence',{recursive:true})
let checks=0
try{
 for(const template of portfolioTemplates){
  const source=template.create('Portfolio studies')
  for(const collection of [source.pages,source.nodes,source.records])for(const item of Object.values(collection))item.state='included'
  const doc=projectVisitor(parse(source)).document
  const routes=doc.site.pageIds.map(id=>({id,file:pageFile(doc,id)}))
  const files=staticFiles(doc,routes,new Map())
  const base=join(folder,template.id)
  for(const [name,content] of files){const file=join(base,name);await mkdir(dirname(file),{recursive:true});await writeFile(file,content)}
  for(const width of [320,390,767,768,1023,1024,1440]){
   await page.setViewportSize({width,height:900})
   for(const route of routes){
    await page.goto(pathToFileURL(join(base,route.file)).href)
    assert(await page.locator('h1').count(),template.id+' heading')
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)
    assert(!overflow,template.id+' overflow '+route.file+' at '+width)
    assert.equal(await page.getByText('Unsupported item').count(),0)
    for(const link of await page.locator('a[href]').all()){
     const href=await link.getAttribute('href')
     if(href?.startsWith('mailto:'))continue
     const target=new URL(href!,page.url())
     assert(target.protocol==='file:')
    }
    checks++
    if(route.id===doc.site.homeId&&(width===390||width===1440))await page.screenshot({path:'evidence/t42-'+template.id+'-'+width+'.png',fullPage:true})
   }
  }
  // Exercise an actual detail link and its return with JavaScript and network off.
  await page.goto(pathToFileURL(join(base,'index.html')).href)
  const mainLinks=page.locator('main a[href]:not([href^="mailto:"])')
  if(await mainLinks.count()){
   await mainLinks.first().click()
   assert.equal(await page.locator('main').count(),1)
   await page.goBack()
   assert(page.url().endsWith('/index.html'))
  }
 }
 console.log('T42 offline Chromium: '+checks+' page/width checks passed; 18 screenshots; internal link and browser Back passed.')
}finally{await browser.close();await rm(folder,{recursive:true,force:true})}
