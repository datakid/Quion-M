import './m.js'
import {evaluate} from './engines/m/index.js'
const {hostFor,table,Tbl,settle}=globalThis.quionModel
self.onmessage=({data})=>{
 const {payload,protocol,requestId,projectId,revision}=data
 const reply={protocol,requestId,projectId,revision}
 try{
  const value=evaluate({...payload,items:data.budget?.items??payload.items,limit:data.budget?.steps??payload.limit,inspect:data.operation==='preflight'||payload.inspect},hostFor(payload.sources,payload.culture))
  if(data.operation==='preflight'||payload.inspect){self.postMessage({...reply,result:value});return}
  if(typeof value==='function')throw Error('Function defined. Invoke it from another query to preview a value.')
  const input=table(value),nested=[]
  if(input.c.length>500||input.r.length>1000000||input.r.length*input.c.length>20000000)throw Error('Preview exceeds the result budget')
  const {value:result,errors}=settle(input)
  for(const [i,row] of result.r.entries())for(const key of result.c)if(row[key] instanceof Tbl)nested.push([i,key])
  self.postMessage({...reply,result:{grid:result,nested,errors}})
 }catch(e){self.postMessage({...reply,error:{query:e.query,at:e.at,end:e.end,frames:e.frames,hard:e.hard!==false,message:(e.query?e.query+' · ':'')+e.message+(e.at!=null?' (offset '+e.at+')':'')}})}
}
