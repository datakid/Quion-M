import {tokens} from './index.js'
const openers={'(':')','[':']','{':'}'}
const word=/^(?:#?"|#?[\p{L}_\d]|\.\d)/u
const keywords=new Set(['let','in','if','then','else','each','and','or','not','is','as','meta','otherwise','try','catch','error','type','section','shared'])
const binary=new Set(['=','<>','<','>','<=','>=','+','-','*','/','&','=>','??','and','or','is','as','meta'])
const comment=v=>v.startsWith('//')||v.startsWith('/*')
function scan(source){
 const items=[];let newline=true
 for(const t of tokens(source)){
  if(/^\s+$/.test(t.v)){if(t.v.includes('\n'))newline=true;continue}
  items.push({v:t.v,own:comment(t.v)&&newline});newline=false
 }
 return items
}
function tree(items){
 let at=0,depth=0
 function sequence(stops){
  const parts=[]
  while(at<items.length){
   const item=items[at],v=item.v
   if(stops.has(v))break
   if(openers[v]){parts.push(group(v,openers[v]));continue}
   if(v==='let'){parts.push(block());continue}
   at++;parts.push(item)
  }
  return parts
 }
 function list(close){
  const entries=[],stops=new Set([',',close])
  for(;;){
   const parts=sequence(stops),comma=items[at]?.v===','
   if(comma)at++
   entries.push({parts,comma})
   if(!comma)return entries
  }
 }
 function enter(){if(++depth>200)throw Error('Expression is too deeply nested to format')}
 function group(open,close){
  enter();at++
  const entries=list(close)
  if(items[at]?.v!==close)throw Error('Unbalanced '+open)
  at++;depth--
  return {open,close,entries}
 }
 function block(){
  enter();at++
  const entries=list('in')
  if(items[at]?.v!=='in')throw Error('let without in')
  at++
  const body=sequence(new Set([',',')',']','}','in']));depth--
  return {let:true,entries,body}
 }
 const parts=sequence(new Set)
 if(at<items.length)throw Error('Unexpected '+items[at].v)
 return parts
}
const first=node=>node.let?'let':node.open??node.v
const last=node=>node.let?(node.body.length?last(node.body.at(-1)):'in'):node.close??node.v
function space(before,previous,next){
 if(previous===null)return ''
 const a=last(previous),b=first(next)
 if([',',';',')',']','}','?','..'].includes(b)||a==='..'||a==='@'||a==='!')return ''
 if(['(','[','{'].includes(a))return ''
 const value=v=>word.test(v)&&!keywords.has(v)||[')',']','}','?','_'].includes(v)
 if((b==='('||b==='['||b==='{')&&value(a)&&!(a==='table'&&before&&['type','nullable'].includes(last(before))))return ''
 if((a==='-'||a==='+')&&(before===null||binary.has(last(before))||keywords.has(last(before))||[',','(','[','{'].includes(last(before))))return ''
 return ' '
}
function flat(parts){
 let out=''
 for(let i=0;i<parts.length;i++){
  const node=parts[i]
  if(node.let||node.v&&comment(node.v))return null
  let piece=node.v
  if(node.open){
   const inner=[]
   for(const entry of node.entries){const text=flat(entry.parts);if(text===null)return null;inner.push(text+(entry.comma?',':''))}
   piece=node.open+inner.join(' ')+node.close
  }
  out+=space(parts[i-2]??null,parts[i-1]??null,node)+piece
  if(out.length>4000)return null
 }
 return out
}
export function format(source,limit=100){
 const items=scan(source),root=tree(items)
 const lines=[]
 let line=[],width=0,empty=true
 const add=text=>{if(!text)return;line.push(text);width+=text.length;if(empty&&/[^ \t]/.test(text))empty=false}
 const flush=()=>{lines.push(line.join(''));line=[];width=0;empty=true}
 const write=text=>{const pieces=text.split('\n');add(pieces[0]);for(let i=1;i<pieces.length;i++){flush();add(pieces[i])}}
 const blank=()=>empty
 const newline=indent=>{if(!empty)flush();line=[];width=0;add(' '.repeat(indent))}
 function sequence(parts,indent){
  const text=flat(parts)
  if(text!==null&&width+text.length<=limit){write(text);return}
  const conditional=parts.some(p=>p.v==='if'),arrow=parts.findIndex(p=>p.v==='=>')
  for(let i=0;i<parts.length;i++){
   const node=parts[i],previous=parts[i-1]??null
   if(node.v&&comment(node.v)){
    if(node.own){if(!blank())newline(indent)}else if(!blank())write(' ')
    const alone=blank()
    write(node.v)
    if(node.v.startsWith('//')||alone)newline(indent)
    continue
   }
   const broken=node.let&&previous!==null||conditional&&node.v==='else'||arrow>=0&&i===arrow+1&&node.let
   if(broken){if(!blank())newline(indent+(node.let?4:0))}
   else if(!blank())write(space(parts[i-2]??null,previous,node))
   const inner=broken&&node.let?indent+4:indent
   if(node.let)block(node,inner)
   else if(node.open)group(node,indent)
   else write(node.v)
  }
 }
 function entries(list,indent){
  for(const entry of list){
   newline(indent)
   sequence(entry.parts,indent)
   if(entry.comma)write(',')
  }
 }
 function group(node,indent){
  const text=flat([node])
  if(text!==null&&width+text.length<=limit){write(text);return}
  write(node.open)
  if(node.entries.length===1&&node.entries[0].parts.length===0){write(node.close);return}
  entries(node.entries,indent+4)
  newline(indent);write(node.close)
 }
 function block(node,indent){
  write('let')
  entries(node.entries,indent+4)
  newline(indent);write('in')
  newline(indent+4);sequence(node.body,indent+4)
 }
 sequence(root,0)
 const result=[...lines,line.join('')].join('\n').replace(/[ \t]+$/gm,'').trim()
 const meaning=text=>JSON.stringify(scan(text).map(t=>t.v))
 if(meaning(result)!==meaning(source))throw Error('Formatting would change the code, so nothing was changed')
 return result
}
