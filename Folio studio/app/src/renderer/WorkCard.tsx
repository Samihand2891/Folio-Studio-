import {linkHref,type Design,type DesignNode,type PageJump} from '../document'
import {Photo} from './Photo'

export const workCSS=`
.folio-work{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;min-width:0;overflow-wrap:anywhere;text-align:left}
.folio-work h2,.folio-work p{margin:0;white-space:pre-wrap}
.folio-work h2{font-size:1.35em;line-height:1.25}
.folio-work a{color:var(--folio-accent,currentColor);text-underline-offset:4px}
.folio-work figcaption{font-size:.85em}
.folio-work-index{container:project-row / inline-size}
.folio-index-row{display:grid;grid-template-columns:minmax(0,1fr);gap:6px 16px;align-items:start;
  padding-top:16px;border-top:1px solid color-mix(in srgb,currentColor 22%,transparent);font-size:.93em}
.folio-index-row>*{min-width:0}
.folio-index-row h2{font-size:1.15em}
.folio-index-row[data-photo]{grid-template-columns:min(26%,108px) minmax(0,1fr)}
.folio-index-row figure{grid-row:span 2}
@container project-row (min-width:560px){
 .folio-index-row{grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:22px}
 .folio-index-row[data-photo]{grid-template-columns:minmax(0,.85fr) minmax(0,1fr) minmax(0,2fr)}
 .folio-index-row figure{grid-row:auto}
}
`
export function WorkCard({doc,pageId,node:n,media,editor,navigate}:{
 doc:Design,pageId:string,node:DesignNode,media?:(id:string)=>string,editor?:boolean,navigate?:(target:PageJump)=>void
}){
 const record=doc.records[n.recordId??'']
 if(!record)return <span>Missing project</span>
 const link=n.link,url=linkHref(doc,pageId,link)
 const row=n.layout.mode==='columns'
 const content=<>
   {record.assetId&&media&&<Photo node={n} src={media(record.assetId)}/>}
   <h2>{url&&!editor?<a href={url} onClick={navigate&&link?.kind==='page'?e=>{e.preventDefault();navigate(link)}:undefined}>{record.title}</a>:record.title}</h2>
   {!n.hideBody&&record.body&&<p>{record.body}</p>}
 </>
 return <article className={row?'folio-work folio-work-index':'folio-work'}>
   {editor&&(n.state!=='included'||record.state!=='included')&&<small>Draft project · excluded from website</small>}
   {row?<div className="folio-index-row" data-photo={record.assetId&&media?'true':undefined}>{content}</div>:content}
 </article>
}
