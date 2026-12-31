import '../../m.js'
import {evaluate} from '../../engines/m/index.js'
import {dax,vba} from '../../engines/dv.js'
import {inspect,validateProject} from '../kit-io/project.js'
const {hostFor,table,Tbl}=globalThis.quionModel
function check(d){
 if(d.extension==='frm')throw Error('Unsupported: forms are preserved as source only')
 if(!d.code.trim())throw Error('Empty source')
 if(d.code.length>500000)throw Error('Source exceeds 500,000 characters')
 if(d.lang==='m')return
 let stack=[],quote='',src=d.code,masked=''
 for(let i=0;i<src.length;i++){
  let c=src[i]
  if(quote){if(c===quote){if(src[i+1]===quote)i++;else quote=''}masked+=' ';continue}
  if(d.lang==='v'&&c==="'"||d.lang==='d'&&['//','--'].includes(src.slice(i,i+2))){while(i<src.length&&src[i]!=='\n')i++;masked+='\n';continue}
  if(c==='"'||c==="'"){quote=c;masked+=' ';continue}
  if(c==='['){quote=']';masked+=' ';continue}
  if(c==='(')stack.push(i)
  if(c===')'&&stack.pop()===undefined)throw Object.assign(Error('Unexpected )'),{at:i})
  masked+=c
 }
 if(quote||stack.length)throw Object.assign(Error('Unclosed delimiter'),{at:stack.at(-1)??src.length})
 if(d.lang==='v'&&(/\b(?:Declare|CreateObject|GetObject|Shell|Kill|Open|Call|Function|Do|While|With|Select Case|GoTo|On Error)\b/i.test(masked)||(masked.match(/^\s*(?:(?:Private|Public) )?Sub /gim)||[]).length>1))throw Error('Unsupported: use a single Sub with local worksheet operations')
}
function process(p,run,progress){
 validateProject(p);const doc=p.docs.find(d=>d.id===p.active),book=p.book
 check(doc);let result,notes=['Structural checks only · experimental interpreter']
 if(p.app==='m'){
  const queries=p.docs.filter(x=>x.lang==='m').map(({name,code})=>({name,code}));if(new Set(queries.map(x=>x.name)).size!==queries.length)throw Error('Duplicate query name')
  const revive=v=>v&&typeof v==='object'&&typeof v.$quionDate==='string'&&Object.keys(v).length===1?new Date(v.$quionDate):v
  const sources=Object.entries(book).map(([id,[c,...r]])=>({id,c,r:r.map(row=>row.map(revive)),file:id,sheet:id,headers:true})),host=hostFor(sources),req={queries,active:doc.name},meta=evaluate({...req,inspect:true},host)
  notes=[...meta.steps.map(s=>'Step · '+s.name),...meta.refs.map(s=>'Reference · '+s)]
  if(run){progress('Evaluating M');const t=table(evaluate(req,host));if(t.r.length>100000||t.c.length>500||t.r.length*t.c.length>2000000)throw Error('Preview budget exceeded');result={out:[t.c,...t.r.map(r=>t.c.map(k=>r[k] instanceof Tbl?'Table':typeof r[k]==='function'?'Function':r[k]))],logs:[]}}
 }else if(run){
  progress(p.app==='d'?'Evaluating DAX':'Running on workbook copy')
  if(p.app==='v'&&!p.sheet)throw Error('Bind a sheet before running VBA')
  result=p.app==='d'?dax(doc.code,book):vba(doc.code,book,p.sheet)
 }
 if(!run)return {notes}
 const {out,logs}=result
 if(!Array.isArray(out)||out.length>100001||out.some(r=>!Array.isArray(r)||r.length>500)||out.reduce((n,r)=>n+r.length,0)>2000000)throw Error('Result exceeds preview budget')
 return {notes:[...notes,...logs.slice(0,500)],out,sheet:result.name}
}
self.onmessage=async({data})=>{
 const {protocol,requestId,projectId,revision,engine,operation,payload}=data,reply={protocol,requestId,projectId,revision,engine,operation},progress=message=>postMessage({...reply,type:'progress',message})
 try{
  if(protocol!==1||!['inspect','preflight','run','benchmark'].includes(operation))throw Error('Unsupported operation')
  progress('Inspecting revision '+revision)
  let result
  if(operation==='inspect')result=await inspect(payload)
  else if(operation==='benchmark'){for(let i=0;i<=100;i+=5){progress(i+'%');await new Promise(r=>setTimeout(r,100))}result={notes:['Worker complete']}}
  else {if(payload.app!==engine||payload.revision!==revision||payload.id!==projectId)throw Error('Revision mismatch');result=process(payload,operation==='run',progress)}
  postMessage({...reply,type:'done',result})
 }catch(e){postMessage({...reply,type:'error',error:{message:e.message,at:e.at,query:e.query}})}
}
self.postMessage({protocol:1,type:'ready'})
