export class Runtime {
 constructor(url,{warm=false}={}){this.url=url;this.warm=warm;this.seq=0;this.worker=null;this.ids=new WeakMap;this.next=0;this.sent=new Set}
 cancel(){if(this.pending)this.pending(new Error('Cancelled'),undefined,true)}
 drop(){this.worker?.terminate();this.worker=null;this.sent=new Set}
 pack(payload){
  if(!Array.isArray(payload?.sources))return payload
  const sourceRefs=payload.sources.map(source=>{if(!this.ids.has(source))this.ids.set(source,++this.next);return this.ids.get(source)}),sourceData=[]
  payload.sources.forEach((source,i)=>{if(!this.sent.has(sourceRefs[i]))sourceData.push([sourceRefs[i],source])})
  this.sent=new Set(sourceRefs)
  return {...payload,sources:undefined,sourceRefs,sourceData}
 }
 request(projectId,revision,payload,{operation='run',engine='m',onEvent=()=>{},budget={},transfer=[],signal}={}){
  this.cancel()
  return new Promise((resolve,reject)=>{
   const reusable=this.warm&&operation!=='workbook'
   const worker=reusable&&this.worker?this.worker:new Worker(this.url,{type:operation==='workbook'?'classic':'module'}),requestId=++this.seq
   if(reusable)this.worker=worker
   const ms=Math.min(600000,Math.max(100,Number(budget.ms)||120000)),abort=()=>finish(new DOMException('Cancelled','AbortError'),undefined,true)
   const finish=(error,result,broken)=>{if(this.pending!==finish)return;clearTimeout(timer);signal?.removeEventListener('abort',abort);if(!reusable)worker.terminate();else if(broken)this.drop();this.pending=null;if(error)reject(error);else resolve(result)}
   const timer=setTimeout(()=>finish(new Error('Stopped after '+ms+' ms'),undefined,true),ms)
   this.pending=finish
   if(signal?.aborted)return abort()
   signal?.addEventListener('abort',abort,{once:true})
   worker.onmessageerror=()=>finish(new Error('Invalid worker response'),undefined,true)
   worker.onerror=e=>finish(new Error(e.message||'Worker failed to load'),undefined,true)
   worker.onmessage=e=>{const m=e.data;if(m.protocol!==1||m.requestId!==requestId||m.projectId!==projectId||m.revision!==revision)return;if(m.engine!=null&&(m.engine!==engine||m.operation!==operation))return;if(['progress','page','diagnostic'].includes(m.type)){try{onEvent(m)}catch(e){finish(e,undefined,true)}return}finish(m.error,m.result)}
   try{worker.postMessage({protocol:1,projectId,revision,requestId,payload:reusable?this.pack(payload):payload,operation,engine,budget:{...budget,ms}},transfer)}catch(e){finish(e,undefined,true)}
  })
 }
}
