import {useId,useState} from 'react'
import {linkSchema,sectionTitle,type Design,type DesignLink} from '../document'

type Props={
 doc:Design
 value?:DesignLink
 onChange:(link:DesignLink|undefined)=>void
 label?:string
 disabled?:boolean
 onTest?:()=>void
 excludePages?:ReadonlySet<string>
 excludeSections?:ReadonlySet<string>
}
const modes=['page','external','email'] as const

export function LinkPicker({doc,value,onChange,label='Destination',disabled,onTest,excludePages,excludeSections}:Props){
 const id=useId()
 const existingMode=value?.kind==='external'||value?.kind==='email'?value.kind:'page'
 const [mode,setMode]=useState<(typeof modes)[number]>(existingMode)
 const [error,setError]=useState('')
 const [input,setInput]=useState(value?.kind==='external'?value.url:value?.kind==='email'?value.address:'')
 const destination=value?.kind==='page'?value.pageId+':'+(value.sectionId??''):''
 function apply(){
   const raw=input.trim()
   const target=linkSchema.safeParse(mode==='email'?{kind:'email',address:raw}:{kind:'external',url:raw})
   if(!target.success||(target.data.kind==='external'&&!raw.toLowerCase().startsWith('https://'))){
     setError(mode==='email'?'Enter a valid email address.':'Enter a website address beginning with https://.')
     return
   }
   if(target.data.kind==='external'){
     const url=new URL(target.data.url)
     if(url.username||url.password){setError('Use an address without a username or password.');return}
   }
   setError('')
   onChange(target.data)
 }
 return <div className="link-picker">
   <label>Link type<select disabled={disabled} value={mode} onChange={event=>{
     const next=event.currentTarget.value as typeof mode
     setMode(next)
     setInput(next===existingMode?(value?.kind==='external'?value.url:value?.kind==='email'?value.address:''):'')
     setError('')
   }}>
     <option value="page">Page or section</option>
     <option value="external">HTTPS website</option>
     <option value="email">Email</option>
   </select></label>
   {mode==='page'?<label>{label}<select disabled={disabled} value={destination} onChange={event=>{
     const [pageId,sectionId]=event.currentTarget.value.split(':')
     if(!pageId)return
     onChange({kind:'page',pageId,sectionId:sectionId||undefined})
   }}>
     <option value="" disabled>Choose a destination</option>
     {doc.site.pageIds.filter(pageId=>!excludePages?.has(pageId)).map(pageId=><optgroup key={pageId} label={doc.pages[pageId].name}>
       <option value={pageId+':'}>{doc.pages[pageId].name} · Top</option>
       {doc.pages[pageId].sections.filter(sectionId=>!excludeSections?.has(sectionId)).map(sectionId=>
         <option key={sectionId} value={pageId+':'+sectionId}>{doc.pages[pageId].name} · {sectionTitle(doc,sectionId)}</option>)}
     </optgroup>)}
   </select></label>:<>
     <label>{mode==='email'?'Email address':'Website address'}<input value={input}
       disabled={disabled} aria-describedby={error?id:undefined} inputMode={mode==='email'?'email':'url'} maxLength={2048}
       onChange={event=>{setInput(event.currentTarget.value);setError('')}}
       onKeyDown={event=>{if(event.key==='Enter'&&!event.nativeEvent.isComposing){event.preventDefault();apply()}}}/></label>
     <button disabled={disabled} type="button" onClick={apply}>Apply link</button>
   </>}
   {error&&<small id={id} role="alert">{error}</small>}
   {value?.kind==='unresolved'&&<small role="status">{value.label} needs a new destination.</small>}
   {value?.kind==='page'&&doc.pages[value.pageId]?.state!=='included'&&<small>Destination is excluded from the website.</small>}
   {value&&value.kind!=='unresolved'&&<div className="link-actions">
     {onTest&&<button type="button" disabled={disabled} onClick={onTest}>Test in preview</button>}
     <button type="button" disabled={disabled} onClick={()=>onChange(undefined)}>Remove link</button>
   </div>}
 </div>
}
