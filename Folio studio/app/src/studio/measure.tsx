import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {anchor,flowChildren,free,nodeLinks,type Design,type ReviewIssue} from '../document'
import {Site,siteCSS} from '../renderer'

export type Finding=ReviewIssue & {width?:number}
export const widths=[320,390,767,768,1023,1024,1440]
const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))

function inspect(doc:Design,pageId:string,root:HTMLElement,width:number,report:(issue:Finding)=>void){
 const viewport=root.getBoundingClientRect()
 const check=(id:string,el:HTMLElement)=>{
  const n=doc.nodes[id]
  const issue=(code:string,message:string,block=false)=>report({nodeId:id,pageId,width,code,message,severity:block?'block':'warning'})
  if(nodeLinks(n).some(l=>l.kind==='external'))issue('external','External destination has not been verified.')
  if(n.kind==='group'||n.kind==='section'){
   const children=flowChildren(n).filter(key=>!doc.nodes[key].layout.hidden)
   const layered=free(n)
   children.forEach((key,index)=>{
    const item=el.children[index] as HTMLElement
    if(item)check(key,layered?item.firstElementChild as HTMLElement:item)
   })
   return
  }
  if(!el||!el.getClientRects().length)return
  const box=el.getBoundingClientRect()
  if(n.kind==='shape'){
   const layer=el.closest('.folio-layer')
   if(layer&&Array.from(layer.parentElement!.children).some(other=>{
    if(other===layer)return false
    const b=other.getBoundingClientRect()
    return box.left<b.right&&box.right>b.left&&box.top<b.bottom&&box.bottom>b.top
   }))issue('decoration','Decorative shapes overlap. Check that this is intentional.')
   return
  }
  const targets=[el,...el.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6,a')]
  for(const target of targets){
   const bounds=target.getBoundingClientRect(),style=getComputedStyle(target)
   let ancestor:HTMLElement|null=target
   let ancestorClipped=false
   while(ancestor&&ancestor!==root){
    const css=getComputedStyle(ancestor),rect=ancestor.getBoundingClientRect()
    if((['hidden','clip'].includes(css.overflowX)&&(bounds.left<rect.left-1||bounds.right>rect.right+1))||
     (['hidden','clip'].includes(css.overflowY)&&(bounds.top<rect.top-1||bounds.bottom>rect.bottom+1)))ancestorClipped=true
    ancestor=ancestor.parentElement
   }
   const clipped=ancestorClipped||(['hidden','clip'].includes(style.overflowY)&&target.scrollHeight>target.clientHeight+1)||
    (['hidden','clip'].includes(style.overflowX)&&target.scrollWidth>target.clientWidth+1)
   if(clipped){issue('clipped','Content is clipped. Reduce the type size or enlarge the frame.',true);break}
   if(target.matches('a')&&(!target.textContent?.trim()||!bounds.width||!bounds.height)){
    issue('action','Give the link a visible label and a usable area.',true);break
   }
   if(bounds.left<viewport.left-1||bounds.right>viewport.right+1||target.scrollWidth>target.clientWidth+1)
    issue('overflow','Content extends beyond its frame. Check wrapping and width.')
  }
  const layer=el.closest<HTMLElement>('.folio-layer')
  if(layer?.parentElement?.dataset.fit==='layers'){
   for(const other of layer.parentElement.children as HTMLCollectionOf<HTMLElement>){
    if(other===layer||other.dataset.kind==='shape'||!other.offsetWidth)continue
    const z=Number(other.style.zIndex)-Number(layer.style.zIndex)
    if(z<0||(!z&&!(layer.compareDocumentPosition(other)&Node.DOCUMENT_POSITION_FOLLOWING)))continue
    const top=other.getBoundingClientRect()
    if(top.left>=box.right||top.right<=box.left||top.bottom<=box.top||top.top>=box.bottom)continue
    const covered=top.left<=box.left&&top.right>=box.right&&top.top<=box.top&&top.bottom>=box.bottom
    const face=other.firstElementChild as HTMLElement|null
    const css=face&&getComputedStyle(face)
    // Solid CSS backgrounds prove coverage; image alpha remains uncertain.
    const opaque=css?.opacity==='1'&&css.backgroundColor.startsWith('rgb(')
    const hidden=covered&&el.matches('a,h1,h2,h3,h4,h5,h6')&&opaque
    issue('overlap',hidden?'Essential content is covered. Move it or bring it forward.':'Content overlaps in this arrangement. Check readability.',!!hidden)
   }
  }
 }
 const sections=root.querySelectorAll<HTMLElement>('main > section')
 doc.pages[pageId].sections.forEach(id=>{
  const el=Array.from(sections).find(section=>section.id===anchor(doc,id))
  if(el)check(id,el)
 })
}

// Render one page at a time. An isolated shadow tree avoids editor styles, duplicate
// focus targets and arbitrary document selectors affecting visitor measurements.
export async function measure(doc:Design,signal:AbortSignal){
 const host=document.createElement('div')
 host.style.cssText='position:fixed;left:-20000px;top:0;pointer-events:none;opacity:0'
 host.inert=true
 const shadow=host.attachShadow({mode:'closed'})
 const sheet=document.createElement('style'),container=document.createElement('div')
 sheet.textContent=siteCSS
 shadow.append(sheet,container)
 document.body.appendChild(host)
 const root=createRoot(container)
 const issues=new Map<string,Finding>()
 try{
  await frame()
  for(const pageId of doc.site.pageIds){
   if(signal.aborted)break
   flushSync(()=>root.render(<Site key={pageId} doc={doc} pageId={pageId} media={id=>'/api/assets/'+encodeURIComponent(id)}/>))
   await document.fonts.ready
   // Intrinsic dimensions are reserved. Recheck once available images decode.
   const images=Array.from(container.querySelectorAll('img'))
   if(images.length)await Promise.race([
    Promise.allSettled(images.map(img=>img.decode())),
    new Promise(resolve=>setTimeout(resolve,2000))
   ])
   for(const width of widths){
    if(signal.aborted)break
    host.style.width=width+'px'
    await frame()
    await frame()
    if(signal.aborted)break
    inspect(doc,pageId,container,width,issue=>{
     const key=[issue.pageId,issue.nodeId,issue.code,issue.severity].join('/')
     if(!issues.has(key))issues.set(key,issue)
    })
   }
  }
  return [...issues.values()]
 }finally{root.unmount();host.remove()}
}
