import {linkHref,type Design,type DesignNode,type PageJump} from '../document'
import {Photo} from './Photo'

export const workCSS=`
.folio-work{display:grid;gap:10px;min-width:0;overflow-wrap:anywhere;text-align:left}
.folio-work h2,.folio-work p{margin:0;white-space:pre-wrap}
.folio-work h2{font-size:1.35em;line-height:1.25}
.folio-work a{color:var(--folio-accent,currentColor);text-underline-offset:4px}
.folio-work figcaption{font-size:.85em}
`
export function WorkCard({doc,pageId,node:n,media,editor,navigate}:{
 doc:Design,pageId:string,node:DesignNode,media?:(id:string)=>string,editor?:boolean,navigate?:(target:PageJump)=>void
}){
 const record=doc.records[n.recordId??'']
 if(!record)return <span>Missing project</span>
 const link=n.link,url=linkHref(doc,pageId,link)
 return <article className="folio-work">
   {editor&&(n.state!=='included'||record.state!=='included')&&<small>Draft project · excluded from website</small>}
   {record.assetId&&media&&<Photo node={n} src={media(record.assetId)}/>}
   <h2>{url&&!editor?<a href={url} onClick={navigate&&link?.kind==='page'?e=>{e.preventDefault();navigate(link)}:undefined}>{record.title}</a>:record.title}</h2>
   {!n.hideBody&&record.body&&<p>{record.body}</p>}
 </article>
}
