import {Fragment,type CSSProperties,type ReactNode,type MouseEvent} from 'react'
import {linkHref,type Design,type DesignNode,type TextLink} from '../document'

type Theme=Design['site']['theme']
type LinkTarget=Extract<TextLink,{kind:'page'}>
const fonts={serif:'Georgia, serif',sans:'system-ui, sans-serif',mono:'ui-monospace, SFMono-Regular, monospace'}
const headingSizes=[48,36,30,24,20,18]
type CSSVars=CSSProperties & Record<`--folio-${string}`,string|number|undefined>

export function siteThemeStyle(theme:Theme):CSSVars{
 return {
   color:theme.color,backgroundColor:theme.background,textAlign:theme.align,
   '--folio-font':theme.font?fonts[theme.font]:undefined,
   '--folio-font-size':theme.fontSize===undefined?undefined:theme.fontSize+'px',
   '--folio-reading-width':theme.readingWidth?theme.readingWidth+'px':undefined,
   '--folio-spacing':theme.spacing===undefined?undefined:theme.spacing+'px',
   '--folio-accent':theme.accent,
   '--folio-radius':theme.radius===undefined?undefined:theme.radius+'px',
   '--folio-text-weight':theme.bold===undefined?undefined:theme.bold?700:400,
   '--folio-text-italic':theme.italic===undefined?undefined:theme.italic?'italic':'normal'
 }
}

export function textStyle(node:DesignNode):CSSProperties{
 const heading=node.kind==='heading'
 const font=node.style?.font
 const level=node.headingLevel??1
 const scale=(heading?headingSizes[level-1]:18)/18
 const italic=node.style?.italic
 return {
   color:node.style?.color,fontFamily:font?fonts[font]:heading?'var(--folio-font, Georgia, serif)':'var(--folio-font, system-ui, sans-serif)',
   fontSize:node.style?.fontSize??`calc(var(--folio-font-size, 18px) * ${scale})`,
   fontWeight:node.style?.bold===undefined?'var(--folio-text-weight, 400)':node.style.bold?700:400,
   fontStyle:italic===undefined?`var(--folio-text-italic, ${node.textFormat==='quote'?'italic':'normal'})`:italic?'italic':'normal',
   lineHeight:heading?1.2:1.6,textAlign:node.style?.align,
   backgroundColor:node.style?.background,borderRadius:node.style?.radius,
   letterSpacing:'normal',whiteSpace:'pre-wrap',overflowWrap:'anywhere',minWidth:0,margin:0
 }
}

type Props={
 node:DesignNode,doc?:Design,pageId?:string,navigate?:(target:LinkTarget)=>void,
 editor?:boolean
}
export function TextBlock({node,doc,pageId,navigate,editor}:Props){
 const text=node.text??''
 const marks=node.marks??[]
 const style={...textStyle(node),'--phone-type':node.phone?.fontSize+'px'}
 function inline(start:number,end:number){
   const boundaries=new Set([start,end])
   for(const mark of marks){
     if(mark.from>start&&mark.from<end)boundaries.add(mark.from)
     if(mark.to>start&&mark.to<end)boundaries.add(mark.to)
   }
   const offsets=[...boundaries].sort((a,b)=>a-b)
   return offsets.slice(0,-1).map((from,index)=>{
     const to=offsets[index+1]
     const active=marks.filter(mark=>mark.from<=from&&mark.to>=to)
     let content:ReactNode=text.slice(from,to)
     if(active.some(mark=>mark.kind==='bold'))content=<strong>{content}</strong>
     if(active.some(mark=>mark.kind==='italic'))content=<em>{content}</em>
     const link=active.find(mark=>mark.kind==='link')?.link
     if(link){
       const href=doc&&pageId?linkHref(doc,pageId,link):undefined
       const onClick=navigate&&link.kind==='page'?(event:MouseEvent<HTMLAnchorElement>)=>{
         event.preventDefault()
         navigate(link)
       }:undefined
       content=href&&!editor?<a className="folio-inline-link" href={href} onClick={onClick}>{content}</a>:
         <span className="folio-inline-link">{content}</span>
     }
     return <Fragment key={from}>{content}</Fragment>
   })
 }
 if(node.kind==='heading'){
   const Tag=`h${node.headingLevel??1}` as 'h1'|'h2'|'h3'|'h4'|'h5'|'h6'
   return <Tag data-phone-size={node.phone?.fontSize} className="folio-text" style={style}>{inline(0,text.length)}</Tag>
 }
 if(node.textFormat==='quote'){
   return <blockquote data-phone-size={node.phone?.fontSize} className="folio-text folio-quote" style={style}><p>{inline(0,text.length)}</p></blockquote>
 }
 if(node.textFormat==='bullet-list'||node.textFormat==='numbered-list'){
   const Tag=node.textFormat==='bullet-list'?'ul':'ol'
   let from=0
   return <Tag data-phone-size={node.phone?.fontSize} className="folio-text folio-list" style={style}>{text.split('\n').map((line,index)=>{
     const start=from
     from+=line.length+1
     return line.trim()?<li key={index}>{inline(start,start+line.length)}</li>:null
   })}</Tag>
 }
 return <p data-phone-size={node.phone?.fontSize} className="folio-text" style={style}>{inline(0,text.length)}</p>
}

export const typographyCSS=`
.folio-inline-link{color:var(--folio-accent,#5442a0);text-decoration:underline;text-underline-offset:.18em}
.folio-quote{border-inline-start:3px solid var(--folio-accent,#7662ba);padding-inline:1em}
.folio-list{padding-inline-start:1.35em}
`
