import {useLayoutEffect,useRef,useState} from 'react'
import {putPhoto,type DesignNode,type PhotoFields} from '../document'
import {Photo} from '../renderer'
import {readPhoto,type LocalImage} from './media'
import type {Outbox} from './outbox'
import type {useEditor} from './useEditor'
import './photos.css'

type ImageProps={node:DesignNode,outbox:Outbox}
export function ImageFrame({node,outbox}:ImageProps){
 return node.assetId?<Photo node={node} src={outbox.media.src(node.assetId)}/>:<span>Missing image</span>
}

export function PhotoSettings({node,open}:{node:DesignNode,open:()=>void}){
 return <>
   <strong>Image</strong><small>Content · All sizes</small>
   <p>{node.decorative?'Decorative image':node.alt||'Add a description'}</p>
   {node.caption&&<small>Caption · {node.caption}</small>}
   <button onClick={open}>Replace image</button>
   <button onClick={open}>Edit description and crop</button>
 </>
}

type Props={editor:ReturnType<typeof useEditor>,outbox:Outbox,replace?:string,close:()=>void}
export function PhotoDialog({editor,outbox,replace,close}:Props){
 const dialog=useRef<HTMLDialogElement>(null)
 const old=replace?editor.state.doc.nodes[replace]:undefined
 const [image,setImage]=useState<LocalImage>()
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 const [alt,setAlt]=useState(old?.alt??'')
 const [caption,setCaption]=useState(old?.caption??'')
 const [decorative,setDecorative]=useState(old?.decorative??false)
 const [crop,setCrop]=useState<PhotoFields['crop']>(old?.crop??'contain')
 const [src,setSrc]=useState('')
 useLayoutEffect(()=>{dialog.current!.showModal()},[])
 useLayoutEffect(()=>{
   if(!image){setSrc('');return}
   const url=URL.createObjectURL(image.blob)
   setSrc(url)
   return ()=>URL.revokeObjectURL(url)
 },[image])
 async function choose(file:File){
   setError('')
   setBusy(true)
   setImage(undefined)
   try{setImage(await readPhoto(file))}
   catch(e){setError(e instanceof Error?e.message:'Choose a different image.')}
   finally{setBusy(false)}
 }
 function submit(){
   try{
     const next=putPhoto(editor.state,{alt:decorative?'':alt.trim(),caption:caption.trim(),decorative,crop},replace,image)
     if(image)outbox.media.remember(image)
     editor.command(next)
     close()
   }catch{setError('This image could not be added. Check available design space.')}
 }
 const preview=src||(old?.assetId?outbox.media.src(old.assetId):undefined)
 const ratio=old?.layout.width&&old.layout.height?old.layout.width+'/'+old.layout.height:
   image?image.asset.width+'/'+image.asset.height:'4/3'
 return <dialog className="photo-dialog" ref={dialog} aria-labelledby="image-title" onCancel={close}>
   <form onSubmit={e=>{e.preventDefault();submit()}}>
     <h2 id="image-title">{old?'Edit image':'Add image'}</h2>
     <label>Image file
       <input type="file" disabled={busy} accept="image/png,image/jpeg,image/webp"
         onChange={e=>{const file=e.target.files?.[0];if(file)void choose(file)}}/>
     </label>
     {busy?<p role="status">Reading image…</p>:preview?
       <img className="photo-preview" src={preview} style={{objectFit:crop,aspectRatio:ratio}} alt="Selected file preview"/>:
       <small>PNG, JPEG or WebP up to 10 MiB and 20 million pixels.</small>}
     {error&&<p role="alert">{error}</p>}
     {old&&image&&<small>Check the crop and description for this replacement.</small>}
     <label>Image description<textarea rows={2} disabled={decorative} value={alt}
       placeholder="Describe what matters in this photo" onChange={e=>setAlt(e.target.value)}/></label>
     <label className="decorative"><input type="checkbox" checked={decorative} onChange={e=>setDecorative(e.target.checked)}/> Decorative image</label>
     <label>Caption (optional)<input value={caption} onChange={e=>setCaption(e.target.value)}/></label>
     <label>Crop<select value={crop} onChange={e=>setCrop(e.target.value as PhotoFields['crop'])}>
       <option value="contain">Fit whole image</option><option value="cover">Fill frame</option>
     </select></label>
     <footer>
       <button type="button" onClick={close}>Cancel</button>
       <button className="primary" disabled={busy||(!image&&!old)||!!error}>{old?'Apply changes':'Insert image'}</button>
     </footer>
   </form>
 </dialog>
}
