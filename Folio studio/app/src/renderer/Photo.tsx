import type {DesignNode} from '../document'

export function Photo({node,src}:{node:DesignNode,src:string}){
 const {width,height,focalX=50,focalY=50}=node.layout
 return <figure style={{margin:0,maxWidth:'100%',width:width??'100%'}}>
   <img data-phone-crop={node.phone?.crop} src={src} alt={node.decorative?'':node.alt||'Image'}
     width={width} height={height}
     style={{...{'--phone-crop':node.phone?.crop},display:'block',width:'100%',height:'auto',aspectRatio:width&&height?width+'/'+height:undefined,
       // Keep broken-image fallback text from increasing the authored frame height.
       minHeight:width&&height?0:undefined,
       objectFit:node.crop??'contain',objectPosition:focalX+'% '+focalY+'%',
       clipPath:node.mask==='circle'?'circle(closest-side at center)':undefined,
       borderRadius:node.mask==='circle'?'50%':node.style?.radius}}/>
   {node.caption&&<figcaption style={{marginTop:'0.5em',overflowWrap:'anywhere'}}>{node.caption}</figcaption>}
 </figure>
}
