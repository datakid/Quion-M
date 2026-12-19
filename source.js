import {zipFiles,download} from './packages/kit-io/index.js'
import {traverse} from './packages/kit-io/container.js'
export const additions=`brand/LUCIDE-LICENSE.txt apps/m/bridge.js apps/m/bridge.css apps/m/index.html apps/d/index.html apps/v/index.html engines/dv.js packages/kit-editor/index.js packages/kit-editor/cm.js packages/kit-editor/LICENSE packages/kit-io/container.js packages/kit-io/workbook.js packages/kit-io/host.js packages/kit-io/project.js packages/kit-runtime/worker.js packages/kit-ui/index.js packages/kit-ui/grid.js packages/kit-ui/kit.css packages/contracts.d.ts package.json kit.test.js tree.json upstream.zip`.split(' ')
export const changed='README.md index.html data.js m.js parser.js packages/kit-io/index.js packages/kit-runtime/index.js source.js'.split(' ')
async function read(path){
 const r=await fetch(new URL(path,import.meta.url),{cache:'no-store'})
 if(!r.ok||(!path.endsWith('.html')&&r.headers.get('content-type')?.includes('text/html')))throw Error('Could not package '+path)
 return new Uint8Array(await r.arrayBuffer())
}
export async function bundle(notify){
 notify('Reading original Quion-M inventory…')
 const files=new Map,paths=[...changed,...additions]
 for(let i=0;i<paths.length;i+=5)await Promise.all(paths.slice(i,i+5).map(async path=>files.set(path,await read(path))))
 const {tree,sha,truncated}=JSON.parse(new TextDecoder().decode(files.get('tree.json')))
 if(truncated||sha!=='5504a3df64aaed89c087e63d981195ebc578abd1')throw Error('Invalid baseline inventory')
 const original=await traverse(new Blob([files.get('upstream.zip')]))
 for(const {type,path,size} of tree){
  if(type!=='blob')continue
  const bytes=original.get(`Quion-M-${sha}/${path}`)
  if(!bytes||bytes.length!==size)throw Error('Missing or changed baseline: '+path)
  if(!files.has(path))files.set(path,bytes)
 }
 const archive=zipFiles(new Map([...files].map(([path,bytes])=>['Quion-M/'+path,bytes])),24*1024*1024)
 download('Quion-M-source.zip',archive);notify(`Source ZIP requested · ${files.size} files · no workspace data`)
}
