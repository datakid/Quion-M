import {encode,migrate} from '../../packages/kit-io/project.js'
import {download} from '../../packages/kit-io/index.js'
import {bundle} from '../../source.js'
const raw=()=>{if(!loaded&&!q)throw Error('Wait for the workspace to load');return JSON.stringify(project,function(k,v){return this[k] instanceof Date?{$quionDate:v}:v})}
function action(id,fn){document.getElementById(id).onclick=async()=>{document.getElementById('kit-menu').hidePopover();try{await fn()}catch(e){notify(e.message)}}}
action('software',()=>bundle(notify))
action('portable',()=>{const p=migrate(raw());download(p.name+'-kit.quion',encode(p));notify('Kit archive requested · includes source snapshots')})
action('copy-m',()=>{
 const value=raw(),child=window.open('apps/m/index.html#copy','_blank');if(!child)throw Error('Allow a new tab or download a Kit project')
 const send=e=>{if(e.origin!==location.origin||e.source!==child||e.data?.type!=='quion:ready')return;child.postMessage({type:'quion:m',raw:value},location.origin);window.removeEventListener('message',send)}
 window.addEventListener('message',send);setTimeout(()=>window.removeEventListener('message',send),30000)
})
