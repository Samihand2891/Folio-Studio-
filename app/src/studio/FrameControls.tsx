import {useState} from 'react'
import {changeFrame,type DesignNode} from '../document'
import type {useEditor} from './useEditor'

export function FrameControls({node,editor}:{node:DesignNode,editor:ReturnType<typeof useEditor>}){
 const {width=400,height=300,focalX=50,focalY=50}=node.layout
 const [size,setSize]=useState({width:String(width),height:String(height)})
 const [linked,setLinked]=useState(true)
 const [ratio,setRatio]=useState(width/height)
 const [error,setError]=useState('')
 const dimension=(key:'width'|'height')=><label>{key==='width'?'Width':'Height'} (px)
   <input type="number" name={key} value={size[key]} min={1} max={5000} required
     onChange={e=>{
      const value=e.currentTarget.value
      const next={...size,[key]:value}
      if(linked&&value){
       const other=key==='width'?'height':'width'
       next[other]=String(Math.max(1,Math.round(Number(value)*(key==='width'?1/ratio:ratio))))
      }
      setSize(next)
     }}/>
 </label>
 return <form className="frame-settings" onSubmit={e=>{
   e.preventDefault()
   const data=new FormData(e.currentTarget)
   try{
    const next=changeFrame(editor.state,node.id,{
     width:Number(size.width),height:Number(size.height),
     crop:data.get('fit')==='cover'?'cover':'contain',mask:data.get('mask')==='circle'?'circle':'rectangle',
     focalX:Number(data.get('x')),focalY:Number(data.get('y'))
    })
    if(JSON.stringify(next.doc.nodes[node.id])!==JSON.stringify(node))editor.command(next)
    setError('')
   }catch(err){setError(err instanceof Error&&err.message.startsWith('Reduce')?err.message:'Check frame dimensions and focus values.')}
 }}>
   <strong>Image frame · All sizes</strong>
   <div className="flow-numbers">{dimension('width')}{dimension('height')}</div>
   <label className="frame-lock"><input type="checkbox" checked={linked} onChange={e=>{
    setLinked(e.target.checked)
    if(e.target.checked&&Number(size.width)>0&&Number(size.height)>0)setRatio(Number(size.width)/Number(size.height))
   }}/> Keep proportions</label>
   <label>Image fit<select name="fit" defaultValue={node.crop??'contain'}>
     <option value="contain">Fit whole image</option>
     <option value="cover">Fill frame</option>
   </select></label>
   <label>Mask<select name="mask" defaultValue={node.mask??'rectangle'}>
    <option value="rectangle">Rectangle</option>
    <option value="circle">Circle</option>
   </select></label>
   <div className="flow-numbers">
    <label>Focus X (%)<input type="number" name="x" defaultValue={focalX} min={0} max={100} required/></label>
    <label>Focus Y (%)<input type="number" name="y" defaultValue={focalY} min={0} max={100} required/></label>
   </div>
   <small>With Fill frame, use 0 for the left or top edge and 100 for the right or bottom edge.</small>
   {error&&<small role="alert">{error}</small>}
   <button>Apply frame</button>
 </form>
}
