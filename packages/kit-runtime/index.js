export class Runtime {
 constructor(url){this.url=url;this.seq=0}
 cancel(){if(this.pending)this.pending(new Error('Cancelled'))}
 request(projectId,revision,payload){
  this.cancel()
  return new Promise((resolve,reject)=>{
   const worker=new Worker(this.url,{type:'module'}),requestId=++this.seq
   const finish=(error,result)=>{if(this.pending!==finish)return;clearTimeout(timer);worker.terminate();this.pending=null;if(error)reject(error);else resolve(result)}
   const timer=setTimeout(()=>finish(new Error('Stopped after 8 seconds')),8000)
   this.pending=finish
   worker.onerror=e=>finish(new Error(e.message||'Worker failed to load'))
   worker.onmessage=e=>{const m=e.data;if(m.protocol!==1||m.requestId!==requestId||m.projectId!==projectId||m.revision!==revision)return;finish(m.error,m.result)}
   try{worker.postMessage({protocol:1,projectId,revision,requestId,payload})}catch(e){finish(e)}
  })
 }
}
