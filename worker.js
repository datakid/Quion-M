import './m.js'
import {evaluate} from './engines/m/index.js'
const {hostFor,table,Tbl}=globalThis.quionModel
self.onmessage=({data})=>{
 const {payload,protocol,requestId,projectId,revision}=data
 const reply={protocol,requestId,projectId,revision}
 try{
  const value=evaluate({...payload,items:data.budget?.items??payload.items,limit:data.budget?.steps??payload.limit,inspect:data.operation==='preflight'||payload.inspect},hostFor(payload.sources))
  if(data.operation==='preflight'||payload.inspect){self.postMessage({...reply,result:value});return}
  if(typeof value==='function')throw Error('Function defined. Invoke it from another query to preview a value.')
  const result=table(value),nested=[]
  if(result.c.length>500||result.r.length>100000||result.r.length*result.c.length>2000000)throw Error('Preview exceeds the result budget')
  for(const [i,row] of result.r.entries())for(const key of result.c)if(row[key] instanceof Tbl)nested.push([i,key])
  self.postMessage({...reply,result:{grid:result,nested}})
 }catch(e){self.postMessage({...reply,error:{query:e.query,at:e.at,end:e.end,frames:e.frames,hard:e.hard!==false,message:(e.query?e.query+' · ':'')+e.message+(e.at!=null?' (offset '+e.at+')':'')}})}
}
self.postMessage({protocol:1,type:'ready'})
