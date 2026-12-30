import assert from 'node:assert/strict'
import {launch} from './helpers.mjs'
import {parse,projectVisitor} from '../../src/document'
import {staticFiles} from '../../src/renderer/server'
import {roughOutline} from '../fixtures/website'
import {print} from '../fixtures/website-art'

const d=roughOutline()
d.assets.print={width:960,height:480,bytes:1000,digest:'1'.repeat(64),type:'image/png',purpose:'display'}
d.nodes.projects.layout={mode:'grid',columns:2,minWidth:300,gap:24}
for(const id of d.nodes.projects.children){
  const node=d.nodes[id]
  node.layout={width:860,height:430,focalX:44,focalY:53}
  node.crop='cover'
  node.alt='A synthetic test print'
  d.records[node.recordId!].assetId='print'
}
d.records['river-record'].title='A'.repeat(148)
const doc=projectVisitor(parse(d)).document
const media=new Map([['print','data:image/png;base64,'+(await print('river')).toString('base64')]])
const files=staticFiles(doc,[{id:doc.site.homeId,file:'index.html'}],media)
const browser=await launch()
try{
  const page=await browser.newPage({javaScriptEnabled:false,offline:true})
  await page.setContent(files.get('index.html')!.replace('<link rel="stylesheet" href="assets/site.css"/>','<style>'+files.get('assets/site.css')+'</style>'))
  assert.equal(await page.locator('.folio-work').count(),3)
  for(const width of [320,390,767,768,1023,1024,1440]){
    await page.setViewportSize({width,height:900})
    const errors=await page.evaluate(()=>{
      const failed=[]
      if(document.documentElement.scrollWidth>innerWidth+1)failed.push('page')
      for(const card of document.querySelectorAll('article')){
        if(card.scrollWidth>card.clientWidth+1)failed.push('card')
        const img=card.querySelector('img')!
        if(!img.naturalWidth||getComputedStyle(img).objectPosition!=='44% 53%'||getComputedStyle(img).objectFit!=='cover')failed.push('crop')
        if(Math.abs(img.clientWidth-2*img.clientHeight)>1)failed.push('ratio')
        for(const element of card.children){
          if(element.getBoundingClientRect().right>card.getBoundingClientRect().right+1)failed.push(element.tagName)
        }
      }
      return failed
    })
    assert.deepEqual(errors,[],String(width))
  }
  console.log('T22a project images, long title, crop and grid columns fit all seven widths.')
  d.nodes.projects.layout={mode:'stack'}
  for(const id of d.nodes.projects.children)d.nodes[id].layout.mode='columns'
  delete d.records['transit-record'].assetId
  d.nodes.transit.link={kind:'page',pageId:d.site.homeId,sectionId:'projects'}
  const index=staticFiles(projectVisitor(parse(d)).document,[{id:d.site.homeId,file:'index.html'}],media)
  await page.setContent(index.get('index.html')!.replace('<link rel="stylesheet" href="assets/site.css"/>','<style>'+index.get('assets/site.css')+'</style>'))
  assert.equal(await page.locator('.folio-index-row').count(),3)
  assert.equal(await page.locator('.folio-index-row figure').count(),2)
  for(const width of [320,390,767,768,1023,1024,1440]){
    await page.setViewportSize({width,height:900})
    const valid=await page.evaluate(()=>[...document.querySelectorAll('.folio-index-row')].every(row=>{
      const title=row.querySelector('h2')!.getBoundingClientRect(),body=row.querySelector('p')!.getBoundingClientRect()
      return row.scrollWidth<=row.clientWidth+1&&(row.clientWidth>=560?body.left>title.right:body.top>=title.bottom)
    }))
    assert(valid,'Index row at '+width)
  }
  assert.equal(await page.locator('article h2 a').getAttribute('href'),'#projects')
  console.log('T22b with and without an image, title link, adjacent and stacked summary passed.')
}finally{await browser.close()}
