import {EditorView,basicSetup} from './cm.js'
const signatures={
 'Table.SelectRows':'table, condition', 'Table.AddColumn':'table, newColumnName, columnGenerator, optional columnType',
 'Table.Group':'table, key, aggregatedColumns', 'Table.TransformColumnTypes':'table, typeTransformations, optional culture',
 'Table.TransformColumns':'table, transformOperations','Table.Sort':'table, comparisonCriteria','Table.SelectColumns':'table, columns',
 'Table.NestedJoin':'table1, key1, table2, key2, newColumnName, optional joinKind', 'Table.Join':'table1, key1, table2, key2, optional joinKind',
 'Table.ExpandTableColumn':'table, column, columnNames, optional newColumnNames', 'Text.Combine':'texts, optional separator',
 'Text.Contains':'text, substring, optional comparer','Number.FromText':'text, optional culture','List.Accumulate':'list, seed, accumulator',
 'List.Transform':'list, transform','List.Select':'list, selection','List.Generate':'initial, condition, next, optional selector','List.Sum':'list',
 'File.Contents':'path','Excel.Workbook':'snapshot, optional useHeaders','Quion.Source':'snapshotName','Value.Metadata':'value','Value.ReplaceMetadata':'value, metadata'
}
export function outline(code,lang){
 const pattern={m:/^\s*(#".*?"|[\w.]+)\s*=/gm,d:/^\s*(EVALUATE|RETURN|VAR\s+\w+|MEASURE\s+[^=]+)/gim,v:/^\s*(?:(?:Private|Public)\s+)?((?:Function|Sub|Dim|Const|Property)\s+\w+)/gim}[lang]
 return [...code.replace(/\r\n/g,'\n').matchAll(pattern)].slice(0,150).map(m=>({name:m[1],at:m.index+m[0].indexOf(m[1])}))
}
export function createEditor(parent,source,onChange,{functions={},queries=[],parse}={}){
 const newline=source.includes('\r\n')?'\r\n':'\n',help=document.createElement('div')
 const names=[...new Set([...Object.keys(functions),...Object.keys(signatures),...queries])].sort()
 const signature=name=>Object.hasOwn(signatures,name)?name+'('+signatures[name]+')':queries.includes(name)?name+' · Query':Object.hasOwn(functions,name)?name+' · '+(typeof functions[name]==='function'?'Library function':'Constant'):''
 const view=new EditorView({parent,doc:source,extensions:[basicSetup,EditorView.contentAttributes.of({'aria-label':parse?'M source':'Source code',spellcheck:'false'}),EditorView.updateListener.of(u=>{if(u.docChanged)onChange(u.state.doc.toString().replaceAll('\n',newline));if(u.docChanged||u.selectionSet)refresh()})]})
 help.className='mHelp';help.setAttribute('role','status');help.setAttribute('aria-label','M suggestions');if(parse)parent.after(help)
 function refresh(){
  if(!parse)return
  const {doc,selection}=view.state,end=selection.main.head,before=doc.sliceString(Math.max(0,end-300),end),prefix=before.match(/[#\p{L}\d_.]+$/u)?.[0]||'',call=before.match(/([\w.]+)\([^()]*$/)?.[1]
  help.replaceChildren();const label=document.createElement('span');label.textContent=signature(call)||signature(prefix);help.append(label)
  if(prefix.length<2)return
  let local=[];try{const root=parse(doc.toString());if(root.k==='let')local=root.items.map(x=>x.token.v)}catch{}
  const options=[...new Set([...local,...names])].filter(n=>n!==prefix&&n.toLowerCase().startsWith(prefix.toLowerCase())).slice(0,8)
  for(const name of options){const b=document.createElement('button');b.type='button';b.textContent=name;b.title=signature(name);b.onclick=()=>{const from=end-prefix.length,insert=name+(typeof functions[name]==='function'&&!local.includes(name)?'(':'');view.dispatch({changes:{from,to:end,insert},selection:{anchor:from+insert.length}});view.focus()};help.append(b)}
 }
 view.scrollDOM.tabIndex=0
 view.dom.onmousemove=e=>{if(!parse)return;const pos=view.posAtCoords({x:e.clientX,y:e.clientY});if(pos==null)return;const line=view.state.doc.lineAt(pos),i=pos-line.from;view.dom.title=signature((line.text.slice(0,i).match(/[\w.]+$/)?.[0]||'')+(line.text.slice(i).match(/^[\w.]+/)?.[0]||''))}
 refresh()
 return {focus:()=>view.focus(),destroy(){help.remove();view.destroy()},jump(offset){const anchor=Math.min(view.state.doc.length,Math.max(0,offset));view.dispatch({selection:{anchor},scrollIntoView:true});view.focus()},insert(text){view.dispatch(view.state.replaceSelection(text));view.focus()}}
}
