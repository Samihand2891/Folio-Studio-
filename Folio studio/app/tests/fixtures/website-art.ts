import sharp from 'sharp'

// Original geometric test prints, provided as ordinary uploads by the synthetic
// creator. The candidate service has no illustration generator or network access.
const repeat=(count:number,draw:(i:number)=>string)=>Array.from({length:count},(_,i)=>draw(i)).join('')
const portrait='<rect width="400" height="400" fill="#eac380"/>'+
  '<path fill="#1a3c43" d="M0 400Q13 307 118 296L220 247L325 310L400 400Z"/>'+
  '<path fill="#c56e4a" d="M127 268L153 152Q175 47 266 116L277 163L313 217L282 221Q285 278 236 277L219 322L118 296Z"/>'+
  '<path fill="#212c34" d="M125 285Q23 187 81 106T221 42Q326 44 280 147Q223 92 178 195L149 192Z"/>'+
  '<circle cx="157" cy="195" r="20" fill="#d78459"/><path d="M228 179H258" stroke="#192630" stroke-width="7"/>'
const orchard='<rect width="960" height="480" fill="#183d39"/>'+
  repeat(8,i=>'<path d="M'+(95+109*i)+' 480q-40 -277 40 -480" stroke="#a2b893" fill="none" stroke-width="3"/>')+
  repeat(32,i=>{
    const x=(i%8)*124+46,y=Math.floor(i/8)*134+38+16*Math.sin(i)
    return '<g transform="translate('+x+' '+y+') rotate('+(27*i)+')"><ellipse rx="64" ry="43" fill="'+
      ['#7e994a','#477962','#c7c47d'][i%3]+'"/><path d="M-65 0H64" stroke="#183d39" stroke-width="2"/>'+
      (i%3?'<circle cx="24" cy="-8" r="27" fill="#ec7a44"/><circle cx="19" cy="-18" r="8" fill="#f4af64"/>':'')+'</g>'
  })
const river='<rect width="960" height="480" fill="#b6d2cc"/>'+
  repeat(57,i=>'<path d="M-20 '+(i*11-120)+'q170 -75 315 18t222 21t265 3t220 -31" stroke="#407e7c" stroke-width="1.5" fill="none"/>')+
  '<path d="M-10 378Q300 458 356 236T638 146T980 94" fill="none" stroke="#fbefce" stroke-width="86"/>'+
  '<path d="M-10 378Q300 458 356 236T638 146T980 94" fill="none" stroke="#32697a" stroke-width="64"/>'
const transit='<rect width="960" height="480" fill="#ffda9a"/>'+
  repeat(6,i=>'<path d="M-10 '+(80*i+18)+'H'+(250+i*28)+'l245 -260H990" transform="translate(0 75)" fill="none" stroke="'+
    ['#d44930','#d87832','#1d4247'][i%3]+'" stroke-width="15"/>')+
  repeat(7,i=>'<circle cx="'+(210+i*95)+'" cy="'+(93+i%3*80)+'" r="14" fill="#fff6da" stroke="#1d4247" stroke-width="6"/>')

export function print(id:'portrait'|'orchard'|'river'|'transit'){
  const size=id==='portrait'?'400 400':'960 480'
  const content={portrait,orchard,river,transit}[id]
  return sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+'">'+content+'</svg>')).png().toBuffer()
}
