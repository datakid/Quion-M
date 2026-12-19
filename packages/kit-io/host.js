import {download} from './index.js'
const unsupported=()=>{throw Error('Unavailable in this browser host')}
export class WebHost{
 recentFiles=[]
 watch=unsupported
 async openFile(){
  let file
  if(window.top===window&&window.showOpenFilePicker){const [h]=await window.showOpenFilePicker();file=await h.getFile()}
  else file=await new Promise((resolve,reject)=>{const i=document.createElement('input');i.type='file';i.onchange=()=>resolve(i.files[0]);i.oncancel=()=>reject(new DOMException('Cancelled','AbortError'));i.click()})
  this.recentFiles=[file,...this.recentFiles.filter(f=>f!==file)].slice(0,8);return file
 }
 async saveFile(name,blob){
  if(window.top!==window||!window.showSaveFilePicker){download(name,blob);return 'Download requested'}
  const handle=await window.showSaveFilePicker({suggestedName:name}),stream=await handle.createWritable()
  try{await stream.write(blob);await stream.close()}catch(e){await stream.abort().catch(()=>{});throw e}
  const copy=await handle.getFile(),a=new Uint8Array(await copy.arrayBuffer()),b=new Uint8Array(await blob.arrayBuffer())
  if(a.length!==b.length||!a.every((x,i)=>x===b[i]))throw Error('Saved file differs from original')
  return 'Copy verified'
 }
 async readDir(){if(!window.showDirectoryPicker)unsupported();const root=await window.showDirectoryPicker(),files=[];for await(const item of root.values()){if(files.length>=512)throw Error('Directory exceeds 512 items');files.push(item)}return files}
 async checkpoint(blob){
  if(!navigator.storage?.getDirectory)unsupported()
  const root=await navigator.storage.getDirectory(),key='quion-'+crypto.randomUUID()+'.quion',handle=await root.getFileHandle(key,{create:true}),w=await handle.createWritable()
  await w.write(blob);await w.close()
  const db=await this.db(),file=await handle.getFile();if(file.size!==blob.size)throw Error('Snapshot size mismatch')
  await new Promise((resolve,reject)=>{const tx=db.transaction('copies','readwrite');tx.objectStore('copies').add({key,time:Date.now(),size:file.size});tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)})
  return key
 }
 async db(){return new Promise((resolve,reject)=>{const req=indexedDB.open('quion-kit-1',1);req.onupgradeneeded=()=>req.result.createObjectStore('copies',{keyPath:'key'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
 async snapshots(){const db=await this.db();return new Promise((resolve,reject)=>{const req=db.transaction('copies').objectStore('copies').getAll();req.onsuccess=()=>resolve(req.result.sort((a,b)=>b.time-a.time));req.onerror=()=>reject(req.error)})}
 async restore(key){const root=await navigator.storage.getDirectory();return (await root.getFileHandle(key)).getFile()}
}
