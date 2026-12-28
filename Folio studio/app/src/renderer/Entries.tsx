import type {MouseEvent} from 'react'
import {entries,href,type Design,type PageJump} from '../document'

type Props={doc:Design,pageId:string,navigate?:(target:PageJump)=>void,editor?:boolean}

function DateLabel({value}:{value:string}){
 const date=new Date(value+'T00:00:00Z')
 return <time dateTime={value}>{date.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}</time>
}

export function EntryTitle({doc,pageId}:Props){
 const p=doc.pages[pageId]
 if(!p.entryDate)return null
 return <header className="entry-title"><DateLabel value={p.entryDate}/><h1>{p.name}</h1></header>
}

export function EntryList({doc,pageId,navigate,editor}:Props){
 const list=entries(doc,pageId)
 const p=doc.pages[pageId]
 function destination(id:string,title:string){
   if(editor)return <span>{title}</span>
   const to={pageId:id}
   const click=navigate?(e:MouseEvent<HTMLAnchorElement>)=>{e.preventDefault();navigate(to)}:undefined
   return <a href={href(doc,pageId,to)} onClick={click}>{title}</a>
 }
 return <>
   {!!list.length&&<ul className="entry-list">{list.map(item=><li key={item.id}>
     <DateLabel value={item.entryDate!}/>
     <div>{destination(item.id,item.name)}{editor&&item.state!=='included'&&<small> · {item.state}</small>}</div>
   </li>)}</ul>}
   {p.entryDate&&p.parentId&&<div className="entry-return">{destination(p.parentId,'← Back to '+doc.pages[p.parentId].name)}</div>}
 </>
}

export const entriesCSS=`
.entry-list,.entry-title,.entry-return{font-family:var(--folio-font,Georgia,serif);font-size:var(--folio-font-size,18px);overflow-wrap:anywhere}
.entry-list{margin:1em 0;padding:0;list-style:none}
.entry-list li{display:grid;grid-template-columns:8em minmax(0,1fr);gap:1em;padding:.8em 0;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent)}
.entry-list a,.entry-return a,.entry-list span,.entry-return span{color:var(--folio-accent,#286752);text-decoration:underline;text-underline-offset:4px}
.entry-title{margin-bottom:1.4em}
.entry-title h1,.studio .entry-title h1{margin:8px 0;font:inherit;font-size:2.2em;line-height:1.2}
.entry-title time,.entry-list time{font:500 .77em/2 system-ui,sans-serif}
@container (width < 560px){.entry-list li{grid-template-columns:minmax(0,1fr);gap:0}}
`
