import {Freeform,Shape,layerCSS,responsiveCSS} from './Freeform'
import {free} from '../document'
import {EntryTitle,EntryList,entriesCSS} from './Entries'
import {flowStyle,flowCSS} from './flow'
import {flowChildren} from '../document'
import {Photo} from './Photo'
import {useRef,useEffect,useState,type MouseEvent} from 'react'
import type {Design,DesignNode} from '../document'
import {TextBlock,siteThemeStyle,typographyCSS} from './Text'

import {anchor,hasTarget,href,linkHref,type PageJump} from '../document'
export {pageFile,relative,anchor,href} from '../document'
export type Jump=PageJump

import {WorkCard,workCSS} from './WorkCard'
export const siteCSS=workCSS+responsiveCSS+layerCSS+entriesCSS+typographyCSS+flowCSS+`
.folio-site{container-type:inline-size;box-sizing:border-box;background:#fff;color:#242238;font:18px/1.6 system-ui,sans-serif;overflow-wrap:anywhere;min-height:100%}
.folio-body{padding:clamp(18px,5%,72px)}
.folio-site *{box-sizing:border-box}
.folio-site :is(nav,main){max-width:var(--folio-reading-width,960px);margin-inline:auto}
.folio-site nav{padding-bottom:42px;font-size:16px}
.folio-site .folio-menu{display:none;min-height:44px;padding:0 16px;font:500 16px system-ui;border:1px solid currentColor;color:inherit;border-radius:8px;background:transparent;cursor:pointer}
.folio-navigation{display:flex;align-items:center;gap:12px 28px;flex-wrap:wrap}
@container (width < 768px){
 .folio-site nav{padding-bottom:24px}
 .folio-site nav[data-ready] .folio-menu{display:block}
 .folio-site nav[data-ready] [aria-expanded=false]+.folio-navigation{display:none}
 .folio-navigation{align-items:stretch;flex-direction:column;gap:0}
 .folio-navigation a{min-height:44px;display:flex;align-items:center;padding:8px 0}
}
.folio-site nav a{color:inherit;text-decoration:none}
.folio-site nav a[aria-current],.folio-site nav a:hover{text-decoration:underline;text-underline-offset:6px}
.folio-site section{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;margin-bottom:36px;scroll-margin:24px}
.folio-site :focus-visible{outline:3px solid #6241dd;outline-offset:5px}
.folio-site p{margin:0;white-space:pre-wrap}
.folio-site img{max-width:100%;height:auto}
.folio-link{display:inline-block;justify-self:start;background:var(--folio-accent,#242238);color:white;border-radius:var(--folio-radius,8px);padding:10px 20px;text-decoration:none;font:500 16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere;max-width:100%}
`
export type SiteProps={doc:Design,pageId:string,navigate?:(target:Jump)=>void,media?:(assetId:string)=>string}
export function Site({doc:d,pageId,navigate,media}:SiteProps){
 const page=d.pages[pageId]
 const [expanded,setExpanded]=useState(false)
 const button=useRef<HTMLButtonElement>(null)
 useEffect(()=>{
   const toggle=button.current, root=toggle?.closest('.folio-site')
   if(!navigate||!toggle||!root)return
   const escape=(event:KeyboardEvent)=>{
     if(event.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){
       event.preventDefault()
       event.stopPropagation()
       setExpanded(false)
       toggle.focus()
     }
   }
   const resize=new ResizeObserver(()=>{
     if(toggle.offsetWidth===0){
       setExpanded(false)
       if(document.activeElement===toggle)root.querySelector('a')?.focus()
     }
   })
   resize.observe(root)
   document.addEventListener('keydown',escape,true)
   return ()=>{resize.disconnect();document.removeEventListener('keydown',escape,true)}
 },[!!navigate,d.site.navigation.length])
 const go=(target:Jump)=>({
   href:href(d,pageId,target),
   onClick:navigate?(e:MouseEvent<HTMLAnchorElement>)=>{e.preventDefault();setExpanded(false);navigate(target)}:undefined
 })
 function render(id:string){
   const n:DesignNode=d.nodes[id]
   if(n.layout.hidden)return null
   switch(n.kind){
    case 'section':return <section className="folio-flow" data-phone-gap={n.phone?.gap} style={flowStyle(n)} tabIndex={-1} aria-label={n.text||undefined} key={id} id={anchor(d,id)}>{flowChildren(n).map(render)}</section>
    case 'shape':return <Shape key={id} node={n}/>
    case 'group':return free(n)?<Freeform key={id} doc={d} node={n} render={render}></Freeform>:<div className="folio-flow" data-phone-gap={n.phone?.gap} style={flowStyle(n)} key={id}>{flowChildren(n).map(render)}</div>
    case 'heading':
    case 'text':return <TextBlock key={id} node={n} doc={d} pageId={pageId} navigate={navigate}/>
    case 'link':{
      const link=n.link
      if(link?.kind==='page'&&hasTarget(d,link))return <a key={id} className="folio-link" {...go(link)}>{n.text}</a>
      const destination=linkHref(d,pageId,link)
      if(destination)return <a key={id} className="folio-link" href={destination}>{n.text}</a>
      return <span key={id}>Unresolved link · {n.text}</span>
    }
    case 'project':return <WorkCard key={id} doc={d} pageId={pageId} node={n} media={media} navigate={navigate}/>
    case 'image':return n.assetId&&media?<Photo key={id} node={n} src={media(n.assetId)}/>:<span key={id}>Missing image</span>
    default:return <span key={id}>Unsupported item · {n.kind}</span>
   }
 }
 return <div className="folio-site" style={siteThemeStyle(d.site.theme)}><div className="folio-body">
   {!!d.site.navigation.length&&<nav aria-label="Site" data-ready={navigate?'true':undefined}>
    <button className="folio-menu" ref={button} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>Menu</button>
    <div className="folio-navigation">{d.site.navigation.map(id=>
    <a key={id} aria-current={id===pageId?'page':undefined} {...go({pageId:id})}>{d.site.navigationLabels?.[id]??d.pages[id].name}</a>
   )}</div></nav>}
   <main tabIndex={-1}><EntryTitle doc={d} pageId={pageId}/>{page.sections.map(render)}<EntryList doc={d} pageId={pageId} navigate={navigate}/></main>
 </div></div>
}
