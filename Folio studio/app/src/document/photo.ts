import {activeGroup,appendChild,initialRect} from './freeform'
import {hasLockedAncestor} from './flow'
import {parse,type Design,type DesignNode} from './schema'
import type {Snapshot} from './commands'

export type Asset=Design['assets'][string]
export type PhotoFields=Pick<DesignNode,'alt'|'decorative'|'crop'|'caption'>
export function putPhoto(snapshot:Snapshot,fields:PhotoFields,replace?:string,file?:{id:string,asset:Asset}):Snapshot{
 const doc=structuredClone(snapshot.doc)
 const previous=replace?doc.nodes[replace]:undefined
 if(replace&&previous?.kind!=='image')throw Error('Select a photo to replace.')
 if(!file&&!previous)throw Error('Choose an image.')
 const id=previous?.id??crypto.randomUUID()
 const assetId=file?.id??previous?.assetId
 if(file)doc.assets[file.id]=file.asset
 const group=activeGroup(snapshot)
 if(replace&&hasLockedAncestor(doc,replace))throw Error("Unlock the photo first.")
 if(!previous){
   const page=doc.pages[snapshot.pageId]
   let parent=group?.id??page.sections.find(key=>snapshot.selected===key||doc.nodes[key].children.includes(snapshot.selected??''))??page.sections.at(-1)
   if(!parent){
     parent=crypto.randomUUID()
     doc.nodes[parent]={id:parent,state:'included',kind:'section',children:[],layout:{mode:'stack'}}
     page.sections.push(parent)
   }
   const section=doc.nodes[parent]
   if(hasLockedAncestor(doc,parent))throw Error("Unlock the parent first.")
   appendChild(section,id)
 }
 const width=Math.min(560,file?.asset.width??560)
 const height=Math.round(width*(file?.asset.height??1)/(file?.asset.width??1))
 doc.nodes[id]={id,kind:'image',children:[],layout:{width,height:Math.max(1,Math.min(height,5000))},
    state:'included',...previous,...fields,assetId}
 if(!previous&&group){const {z,...layout}=initialRect(group,"image");doc.nodes[id].layout=layout;doc.nodes[id].z=z}
 const old=previous?.assetId
 if(old&&old!==assetId&&!Object.values(doc.nodes).some(n=>n.assetId===old)&&!Object.values(doc.records).some(r=>r.assetId===old))
   delete doc.assets[old]
 return {doc:parse(doc),pageId:snapshot.pageId,selected:id}
}

export type FrameValues=Pick<DesignNode,'crop'|'mask'>&Pick<DesignNode['layout'],'width'|'height'|'focalX'|'focalY'>
export function changeFrame(s:Snapshot,id:string,values:FrameValues):Snapshot{
 const n=s.doc.nodes[id]
 if(!n||!['image','project'].includes(n.kind)||hasLockedAncestor(s.doc,id))throw Error('Select an unlocked image.')
 const {crop,mask,...dimensions}=values
 const next={...n,crop,mask,layout:{...n.layout,...dimensions}}
 const parent=activeGroup({...s,selected:id})
 if(parent&&(next.layout.width??0)+(next.layout.x??0)>(parent.layout.width??720))throw Error('Reduce the frame width or move it left inside the group.')
 return {...s,doc:parse({...s.doc,nodes:{...s.doc.nodes,[id]:next}})}
}
