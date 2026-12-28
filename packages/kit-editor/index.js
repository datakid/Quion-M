import {EditorView,basicSetup} from './cm.js'
const signatures={
 'Table.SelectRows':'table, condition', 'Table.AddColumn':'table, newColumnName, columnGenerator, optional columnType',
 'Table.Group':'table, key, aggregatedColumns', 'Table.TransformColumnTypes':'table, typeTransformations, optional culture',
 'Table.TransformColumns':'table, transformOperations','Table.Sort':'table, comparisonCriteria','Table.SelectColumns':'table, columns',
 'Table.NestedJoin':'table1, key1, table2, key2, newColumnName, optional joinKind', 'Table.Join':'table1, key1, table2, key2, optional joinKind',
 'Table.ExpandTableColumn':'table, column, columnNames, optional newColumnNames', 'Text.Combine':'texts, optional separator',
 'Text.Contains':'text, substring, optional comparer','Number.FromText':'text, optional culture','List.Accumulate':'list, seed, accumulator',
 'List.Transform':'list, transform','List.Select':'list, selection','List.Generate':'initial, condition, next, optional selector','List.Sum':'list',
 'File.Contents':'path','Excel.Workbook':'snapshot, optional useHeaders','Quoin.Source':'snapshotName','Value.Metadata':'value','Value.ReplaceMetadata':'value, metadata'
}
export function outline(code,lang){
 const pattern={m:/^\s*(#".*?"|[\w.]+)\s*=/gm}[lang]
 return [...code.replace(/\r\n/g,'\n').matchAll(pattern)].slice(0,150).map(m=>({name:m[1],at:m.index+m[0].indexOf(m[1])}))
}
const lexeme=/"(?:[^"]|"")*"?|\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|#"(?:[^"]|"")*"?|[#\p{L}_\d][\p{L}\p{N}_.]*|\S/gu
export function context(before){
 const stack=[]
 let previous='',open=null
 for(const match of before.matchAll(lexeme)){
  const token=match[0]
  if(token.startsWith('//')||token.startsWith('/*'))continue
  if(token[0]==='"'&&(token.length<2||(token.match(/"/g).length%2)))open={text:token.slice(1)}
  else if('([{'.includes(token))stack.push({open:token,name:previous,commas:0,at:match.index+1})
  else if(')]}'.includes(token))stack.pop()
  else if(token===','&&stack.length)stack.at(-1).commas++
  previous=token
 }
 const inner=stack.at(-1),call=[...stack].reverse().find(f=>f.open==='('&&/^[\p{L}_#][\p{L}\p{N}_.]*$/u.test(f.name))
 const field=!open&&inner?.open==='['&&!/[=,;]/.test(before.slice(inner.at))?before.slice(inner.at).replace(/^\s+/,''):null
 return {call:call?.name,argument:call?.commas??0,field,quoted:open&&call?.name.startsWith('Table.')?open.text:null}
}
function parameters(signature){
 if(!signature.startsWith('('))return null
 let depth=0,start=1
 const list=[]
 for(let i=0;i<signature.length;i++){
  const c=signature[i]
  if('([{'.includes(c))depth++
  else if(')]}'.includes(c)){if(--depth===0){list.push(signature.slice(start,i).trim());return {list:list.filter(Boolean),result:signature.slice(i+1)}}}
  else if(c===','&&depth===1){list.push(signature.slice(start,i).trim());start=i+1}
 }
 return null
}
export function createEditor(parent,source,onChange,{functions={},queries=[],columns=[],library={},parse}={}){
 const newline=source.includes('\r\n')?'\r\n':'\n',help=document.createElement('div')
 const names=[...new Set([...Object.keys(functions),...Object.keys(signatures),...queries])].sort()
 const described=name=>Object.hasOwn(library,name)?library[name]:null
 const signature=name=>described(name)?.[0]?name+described(name)[0]:Object.hasOwn(signatures,name)?name+'('+signatures[name]+')':queries.includes(name)?name+' · Query':Object.hasOwn(functions,name)?name+' · '+(typeof functions[name]==='function'?'Library function':'Constant'):''
 const hint=name=>[signature(name),described(name)?.[1]].filter(Boolean).join('\n')
 let accept=null
 const view=new EditorView({parent,doc:source,extensions:[basicSetup,EditorView.contentAttributes.of({'aria-label':parse?'M source':'Source code',spellcheck:'false'}),EditorView.updateListener.of(u=>{if(u.docChanged)onChange(u.state.doc.toString().replaceAll('\n',newline));if(u.docChanged||u.selectionSet)refresh()})]})
 help.className='mHelp';help.setAttribute('role','status');help.setAttribute('aria-label','M suggestions');if(parse)parent.after(help)
 function label(name,argument){
  const span=document.createElement('span'),parts=name&&parameters(described(name)?.[0]??'')
  span.className='mSignature';span.title=hint(name)
  if(!parts){span.textContent=name?signature(name):'';return span}
  span.append(name+'(')
  parts.list.forEach((part,i)=>{if(i)span.append(', ');const node=document.createElement(i===argument?'strong':'span');node.textContent=part;span.append(node)})
  span.append(')'+parts.result+(described(name)[1]?' — '+described(name)[1]:''))
  return span
 }
 function refresh(){
  if(!parse)return
  const {doc,selection}=view.state,end=selection.main.head,before=doc.sliceString(0,end),found=context(before)
  const word=before.slice(-200).match(/[#\p{L}\d_.]+$/u)?.[0]||'',column=found.field??found.quoted,prefix=column??word
  accept=null;help.replaceChildren()
  let local=[];try{const root=parse(doc.toString());if(root.k==='let')local=root.items.map(x=>x.token.v)}catch{}
  const pool=column!==null?columns.filter(c=>!/[\]"]/.test(c)):[...new Set([...local,...names])],needle=prefix.toLowerCase()
  const wanted=column!==null?true:prefix.length>=2
  const options=!wanted?[]:[...pool.filter(n=>n!==prefix&&n.toLowerCase().startsWith(needle)),...pool.filter(n=>!n.toLowerCase().startsWith(needle)&&n.toLowerCase().includes(needle))].slice(0,8)
  for(const name of options){
   const button=document.createElement('button');button.type='button';button.textContent=name;button.title=column!==null?'Column':hint(name)
   const apply=()=>{const from=end-prefix.length,insert=name+(column===null&&typeof functions[name]==='function'&&!local.includes(name)?'(':'');view.dispatch({changes:{from,to:end,insert},selection:{anchor:from+insert.length}});view.focus()}
   button.onclick=apply;accept??=prefix?apply:null;help.append(button)
  }
  const shown=column===null&&signature(word)?word:found.call
  help.append(label(shown,shown===found.call?found.argument:-1))
 }
 view.scrollDOM.tabIndex=0
 view.dom.addEventListener('keydown',e=>{if(e.key==='Tab'&&!e.shiftKey&&!e.ctrlKey&&!e.altKey&&accept){e.preventDefault();e.stopPropagation();accept()}},true)
 view.dom.onmousemove=e=>{if(!parse)return;const pos=view.posAtCoords({x:e.clientX,y:e.clientY});if(pos==null)return;const line=view.state.doc.lineAt(pos),i=pos-line.from;view.dom.title=hint((line.text.slice(0,i).match(/[\w.]+$/)?.[0]||'')+(line.text.slice(i).match(/^[\w.]+/)?.[0]||''))}
 refresh()
 return {focus:()=>view.focus(),destroy(){help.remove();view.destroy()},jump(offset){const anchor=Math.min(view.state.doc.length,Math.max(0,offset));view.dispatch({selection:{anchor},scrollIntoView:true});view.focus()},insert(text){view.dispatch(view.state.replaceSelection(text));view.focus()}}
}
