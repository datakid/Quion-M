import '../../m.js'
import {evaluate} from '../../engines/m/index.js'
import {inspect,validateProject} from '../kit-io/project.js'
const {hostFor,table,Tbl}=globalThis.quoinModel
function check(d){
 if(!d.code.trim())throw Error('Empty source')
 if(d.code.length>500000)throw Error('Source exceeds 500,000 characters')
}
function process(p,run,progress){
 validateProject(p);const doc=p.docs.find(d=>d.id===p.active),book=p.book
 check(doc);let result,notes=['Structural checks only · experimental interpreter']
  const queries=p.docs.filter(x=>x.lang==='m').map(({name,code})=>({name,code}));if(new Set(queries.map(x=>x.name)).size!==queries.length)throw Error('Duplicate query name')
  const revive=v=>v&&typeof v==='object'&&typeof(v.$quoinDate??v.$quionDate)==='string'&&Object.keys(v).length===1?new Date((v.$quoinDate??v.$quionDate)):v
  const sources=Object.entries(book).map(([id,[c,...r]])=>({id,c,r:r.map(row=>row.map(revive)),file:id,sheet:id,headers:true})),host=hostFor(sources),req={queries,active:doc.name},meta=evaluate({...req,inspect:true},host)
  notes=[...meta.steps.map(s=>'Step · '+s.name),...meta.refs.map(s=>'Reference · '+s)]
  if(run){progress('Evaluating M');const t=table(evaluate(req,host));if(t.r.length>100000||t.c.length>500||t.r.length*t.c.length>2000000)throw Error('Preview budget exceeded');result={out:[t.c,...t.r.map(r=>t.c.map(k=>r[k] instanceof Tbl?'Table':typeof r[k]==='function'?'Function':r[k]))],logs:[]}}
 if(!run)return {notes}
 const {out,logs}=result
 if(!Array.isArray(out)||out.length>100001||out.some(r=>!Array.isArray(r)||r.length>500)||out.reduce((n,r)=>n+r.length,0)>2000000)throw Error('Result exceeds preview budget')
 return {notes:[...notes,...logs.slice(0,500)],out}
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
