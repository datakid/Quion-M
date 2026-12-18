import {evaluate,catalogue} from '../../engines/m/index.js'
self.onmessage=({data})=>{
 const {payload,...head}=data,start=performance.now()
 try{
  const result=payload.catalogue?{catalogue}:evaluate(payload)
  self.postMessage({...head,result:{...result,ms:performance.now()-start}})
 }catch(e){const {message,query,at,end}=e;self.postMessage({...head,error:{message,query,at,end}})}
}
