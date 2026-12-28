import {renderToStaticMarkup} from 'react-dom/server'
import {Site,relative,siteCSS} from './site'
import {visitorScript} from './navigation'
import type {Design} from '../document'

export function staticFiles(doc:Design,routes:{id:string,file:string}[],media:Map<string,string>){
 const files=new Map<string,string>([
  ['assets/site.css','html,body{margin:0;min-height:100%;}'+siteCSS],
  ['assets/site.js',visitorScript]
 ])
 for(const {id,file} of routes){
  const path=(target:string)=>relative(doc,id,target)
  const page=doc.pages[id]
  files.set(file,'<!doctype html>'+renderToStaticMarkup(<html lang="en">
    <head>
      <meta charSet="utf-8"/>
      <meta name="viewport" content="width=device-width, initial-scale=1"/>
      <title>{id===doc.site.homeId?doc.site.title:page.name+' · '+doc.site.title}</title>
      {page.metadata?.description&&<meta name="description" content={page.metadata.description}/>}
      <link rel="stylesheet" href={path('assets/site.css')}/>
      <script src={path('assets/site.js')} defer/>
    </head>
    <body style={{backgroundColor:doc.site.theme.background}}><Site doc={doc} pageId={id} media={assetId=>{
      const image=media.get(assetId)
      if(!image)throw Error('Missing display image')
      return path(image)
    }}/></body>
  </html>))
 }
 return files
}
