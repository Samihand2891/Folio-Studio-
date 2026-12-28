import type {DesignNode} from '../document'
import {TextBlock} from './Text'

export function Heading({node}:{node:DesignNode}){
 return <TextBlock node={node}/>
}
