import {$,esc} from '../kit-ui/index.js'
export function editor(change){
 const input=$('code'),paint=$('color'),lines=$('lines');let past=[],future=[],current=''
 function cursor(){const a=input.value.slice(0,input.selectionStart).split('\n');$('cursor').textContent=`Ln ${a.length}, Col ${a.at(-1).length+1}`}
 function sync(){paint.style.transform=`translate(${-input.scrollLeft}px,${-input.scrollTop}px)`;lines.style.transform=`translateY(${-input.scrollTop}px)`}
 function render(){const s=input.value;lines.textContent=s.split('\n').map((_,i)=>i+1).join('\n');paint.innerHTML=Array.from(s.matchAll(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|#?"(?:[^"]|"")*"|[\w#.]+|[^\w#.]/g),m=>{const v=m[0],c=v.startsWith('//')||v.startsWith('/*')?'comment':v.startsWith('"')?'string':/^(let|in|then|else|if|each|type|try|otherwise|true|false|null|and|or|not|error)$/.test(v)?'keyword':/^\d/.test(v)?'digit':v.includes('.')?'func':/^[[\]{}(),=<>+*]$/.test(v)?'punct':'';return c?`<span class="${c}">${esc(v)}</span>`:esc(v)}).join('')+'\n';$('undo').disabled=!past.length;$('redo').disabled=!future.length;sync();cursor()}
 function update(){current=input.value;render();change(current)}
 input.oninput=()=>{past.push(current);if(past.length>80)past.shift();future=[];update()};input.onscroll=sync;input.onkeyup=input.onclick=input.onselect=cursor
 function move(a,b){if(a.length){b.push(current);input.value=a.pop();update()}}
 $('undo').onclick=()=>move(past,future);$('redo').onclick=()=>move(future,past)
 input.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}}
 return {set(s){past=[];future=[];input.value=s;current=input.value;input.setSelectionRange(0,0);input.scrollTop=input.scrollLeft=0;render()},replace(s){input.value=s;input.oninput()},select(start,end){input.focus();input.setSelectionRange(start,end);input.scrollTop=Math.max(0,(input.value.slice(0,start).split('\n').length-4)*23);cursor()}}
}
