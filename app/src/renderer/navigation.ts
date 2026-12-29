import {watchComposition} from './fit'
// The classic visitor script has no studio, module or server dependencies.
// All anchors remain available if script execution is disabled.
export const visitorScript=`(function(){
 document.querySelectorAll('.folio-art').forEach(${watchComposition.toString()})
 var nav=document.querySelector('.folio-site nav')
 if(!nav)return
 var button=nav.querySelector('.folio-menu')
 function expanded(){return button.getAttribute('aria-expanded')==='true'}
 function close(){button.setAttribute('aria-expanded','false')}
 nav.dataset.ready='true'
 button.addEventListener('click',function(){button.setAttribute('aria-expanded',String(!expanded()))})
 nav.addEventListener('click',function(e){if(e.target.closest('a'))close()})
 document.addEventListener('keydown',function(e){
   if(e.key==='Escape'&&expanded()){e.preventDefault();close();button.focus()}
 })
 window.addEventListener('resize',function(){
   if(button.offsetWidth===0){
     close()
     if(document.activeElement===button)nav.querySelector('a').focus()
   }
 })
})()`
