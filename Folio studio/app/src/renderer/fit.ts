// This function is also shipped as a classic script. Keep it self-contained.
export function watchComposition(art:HTMLElement){
 const root=art.closest<HTMLElement>('.folio-site,.page')
 if(!root||typeof ResizeObserver==='undefined')return
 let disposed=false
 const measure=()=>{
  if(disposed)return
  const phone=root.classList.contains('page')?root.dataset.phone==='true':root.offsetWidth<768
  const mode=phone?art.dataset.phoneMode:root.classList.contains('page')?'freeform':'auto'
  art.dataset.fit='layers'
  delete art.dataset.collision
  const rect=art.getBoundingClientRect()
  const boxes:DOMRect[]=[]
  let conflict=false
  for(const el of art.children as HTMLCollectionOf<HTMLElement>){
   const isShape=el.dataset.kind==='shape'
   const box=el.getBoundingClientRect()
   if(isShape)continue
   if(!box.width||box.left<rect.left-1||box.right>rect.right+1||el.scrollWidth>el.clientWidth+1||
     boxes.some(b=>Math.min(b.right,box.right)-Math.max(b.left,box.left)>1&&Math.min(b.bottom,box.bottom)-Math.max(b.top,box.top)>1)){
     conflict=true
     el.dataset.conflict='true'
   }else delete el.dataset.conflict
   boxes.push(box)
  }
  if(mode==='stack'||(mode!=='freeform'&&conflict))art.dataset.fit='stack'
  if(conflict&&mode!=='stack')art.dataset.collision='true'
 }
 const observer=new ResizeObserver(measure)
 observer.observe(root)
 observer.observe(art)
 art.addEventListener('load',measure,true)
 document.fonts?.addEventListener('loadingdone',measure)
 measure()
 return ()=>{
  disposed=true
  observer.disconnect()
  art.removeEventListener('load',measure,true)
  document.fonts?.removeEventListener('loadingdone',measure)
 }
}
