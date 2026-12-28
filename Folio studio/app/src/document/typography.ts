import {parse,type Design,type DesignNode} from './schema'
import type {Snapshot} from './commands'

export type TextMark=NonNullable<DesignNode['marks']>[number]
export type TextLink=NonNullable<DesignNode['link']>
export type TextKind='paragraph'|'quote'|'bullet-list'|'numbered-list'|`h${1|2|3|4|5|6}`
export type TextRange={from:number,to:number}
export const isTextNode=(node:DesignNode|undefined)=>node?.kind==='heading'||node?.kind==='text'

export function nodeLinks(node:DesignNode):TextLink[]{
 const links=node.link?[node.link]:[]
 for(const mark of node.marks??[])if(mark.kind==='link')links.push(mark.link)
 return links
}

// For copy, move and restore commands working on a cloned document.
export function mapNodeLinks(node:DesignNode,map:(link:TextLink)=>TextLink|undefined):DesignNode{
 if(node.link)node.link=map(node.link)
 const marks:NonNullable<DesignNode['marks']>=[]
 for(const mark of node.marks??[]){
   if(mark.kind!=='link')marks.push(mark)
   else{
     const link=map(mark.link)
     if(link)marks.push({...mark,link})
   }
 }
 if(node.marks)node.marks=marks
 return node
}

function patchText(snapshot:Snapshot,id:string,patch:Partial<DesignNode>):Snapshot{
 const {doc}=snapshot
 if(!isTextNode(doc.nodes[id]))throw Error('Choose a text block.')
 return {...snapshot,doc:parse({...doc,nodes:{...doc.nodes,[id]:{...doc.nodes[id],...patch}}})}
}

export function setTextKind(snapshot:Snapshot,id:string,kind:TextKind){
 return kind.startsWith('h')
  ?patchText(snapshot,id,{kind:'heading',headingLevel:Number(kind.slice(1)),textFormat:undefined})
  :patchText(snapshot,id,{kind:'text',headingLevel:undefined,textFormat:kind as DesignNode['textFormat']})
}

export function editTypography(snapshot:Snapshot,style:Design['site']['theme'],id?:string){
 if(id)return patchText(snapshot,id,{style})
 return {...snapshot,doc:parse({...snapshot.doc,site:{...snapshot.doc.site,theme:style}})}
}

export function coversMark(marks:TextMark[],range:TextRange,kind:TextMark['kind']){
 let cursor=range.from
 for(const mark of marks.filter(mark=>mark.kind===kind).sort((a,b)=>a.from-b.from)){
  if(mark.to<=cursor)continue
  if(mark.from>cursor)return false
  cursor=mark.to
  if(cursor>=range.to)return true
 }
 return false
}

export function formatText(snapshot:Snapshot,id:string,range:TextRange,kind:TextMark['kind'],link?:TextLink){
 const node=snapshot.doc.nodes[id]
 if(!isTextNode(node)||range.from<0||range.to>(node.text?.length??0)||range.from>=range.to)return snapshot
 const marks=node.marks??[]
 const remainder=marks.flatMap(mark=>{
  if(mark.kind!==kind||mark.to<=range.from||mark.from>=range.to)return [mark]
  const pieces:TextMark[]=[]
  if(mark.from<range.from)pieces.push({...mark,to:range.from})
  if(mark.to>range.to)pieces.push({...mark,from:range.to})
  return pieces
 })
 if(kind==='link'){
  if(link)remainder.push({...range,kind,link})
 }else if(!coversMark(marks,range,kind))remainder.push({...range,kind})
 return patchText(snapshot,id,{marks:remainder.sort((a,b)=>a.from-b.from||a.to-b.to)})
}

// Preserve formatting of unchanged text. A replacement inside one formatted
// range inherits it. Boundary insertions stay outside neighboring styles.
export function remapTextMarks(marks:TextMark[]|undefined,old:string,next:string){
 if(!marks?.length||old===next)return marks
 let from=0
 while(from<old.length&&from<next.length&&old[from]===next[from])from++
 let tail=0
 while(tail<old.length-from&&tail<next.length-from&&old[old.length-1-tail]===next[next.length-1-tail])tail++
 const end=old.length-tail,delta=next.length-old.length,newEnd=end+delta
 return marks.flatMap(mark=>{
  if(mark.to<=from)return [mark]
  if(mark.from>=end)return [{...mark,from:mark.from+delta,to:mark.to+delta}]
  if(mark.from<from&&mark.to>end)return [{...mark,to:mark.to+delta}]
  if(mark.from<from)return [{...mark,to:from}]
  if(mark.to>end)return [{...mark,from:newEnd,to:mark.to+delta}]
  return []
 })
}
