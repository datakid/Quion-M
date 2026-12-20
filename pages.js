importScripts('imports.js')
function fail(message){throw Error(message)}
let directory,columns,total=0,pageCount=0
async function stage(file,key){
 if(file.size>536870912)fail('File exceeds 512 MiB')
 directory=await (await navigator.storage.getDirectory()).getDirectoryHandle(key,{create:true})
 const head=new Uint8Array(await file.slice(0,2).arrayBuffer()),encoding=head[0]===255&&head[1]===254?'utf-16le':head[0]===254&&head[1]===255?'utf-16be':'utf-8'
 let batch=[],size=0,start=0,previous=0
 const queue=[],encoder=new TextEncoder()
 function flush(){if(batch.length){queue.push({start,rows:batch});batch=[];size=0;start=total}}
 const parser=delimitedParser(/\.tsv$/i.test(file.name)?'\t':',',row=>{
  if(!columns){if(new Set(row).size!==row.length||row.some(c=>!c.trim()))fail('Use unique nonempty headers');columns=row;return}
  if(row.length!==columns.length)fail('Unexpected field count at row '+(total+2))
  batch.push(row);total++;for(const v of row)size+=v.length
  if(batch.length>=250||size>=524288)flush()
 })
 async function drain(){for(const data of queue){const handle=await directory.getFileHandle(String(pageCount++),{create:true}),writer=handle.createSyncAccessHandle();try{const bytes=encoder.encode(JSON.stringify(data));if(writer.write(bytes)!==bytes.length)fail('Storage full')}finally{writer.close()}}queue.length=0}
 const decoder=new TextDecoder(encoding,{fatal:true})
 for(let i=0;i<file.size;i+=262144){parser.write(decoder.decode(await file.slice(i,i+262144).arrayBuffer(),{stream:true}));await drain();if(performance.now()-previous>120){previous=performance.now();postMessage({progress:Math.floor(i/file.size*100),total})}}
 parser.write(decoder.decode());parser.finish();flush();await drain();if(!total)fail('No data rows')
}
self.onmessage=async({data:{file,key,page=0}})=>{
 try{if(file)await stage(file,key);const f=await (await directory.getFileHandle(String(page))).getFile();postMessage({...JSON.parse(await f.text()),columns,total,pageCount,page})}catch(e){postMessage({error:e.message})}
}
