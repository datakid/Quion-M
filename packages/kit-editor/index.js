import {EditorView,basicSetup} from './cm.js'
export function createEditor(parent,source,onChange){
 const newline=source.includes('\r\n')?'\r\n':'\n'
 const view=new EditorView({parent,doc:source,extensions:[basicSetup,EditorView.contentAttributes.of({'aria-label':'M source',spellcheck:'false'}),EditorView.updateListener.of(u=>{if(u.docChanged)onChange(u.state.doc.toString().replaceAll('\n',newline))})]})
 return {focus:()=>view.focus(),destroy:()=>view.destroy(),jump(offset){const anchor=Math.min(view.state.doc.length,Math.max(0,offset));view.dispatch({selection:{anchor},scrollIntoView:true});view.focus()},insert(text){view.dispatch(view.state.replaceSelection(text));view.focus()}}
}
