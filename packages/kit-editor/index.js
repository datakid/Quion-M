import {EditorView,basicSetup} from './cm.js'
export function createEditor(parent,source,onChange){
 const newline=source.includes('\r\n')?'\r\n':'\n'
 const view=new EditorView({parent,doc:source,extensions:[basicSetup,EditorView.contentAttributes.of({'aria-label':'Source code',spellcheck:'false'}),EditorView.updateListener.of(u=>{if(u.docChanged)onChange(u.state.doc.toString().replaceAll('\n',newline))})]})
 return {focus:()=>view.focus(),destroy:()=>view.destroy(),jump(offset){const anchor=Math.min(view.state.doc.length,Math.max(0,offset));view.dispatch({selection:{anchor},scrollIntoView:true});view.focus()},insert(text){view.dispatch(view.state.replaceSelection(text));view.focus()}}
}
export function outline(code,lang){
 const pattern={m:/^\s*(#".*?"|[\w.]+)\s*=/gm,d:/^\s*(EVALUATE|RETURN|VAR\s+\w+|MEASURE\s+[^=]+)/gim,v:/^\s*(?:(?:Private|Public)\s+)?((?:Function|Sub|Dim|Const|Property)\s+\w+)/gim}[lang]
 return [...code.replace(/\r\n/g,'\n').matchAll(pattern)].slice(0,150).map(m=>({name:m[1],at:m.index+m[0].indexOf(m[1])}))
}
