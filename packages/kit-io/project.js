import {entries} from './index.js'
export async function decode(file){
 const files=await entries(file)
 const take=path=>{if(!files.has(path))throw Error('Missing archive part: '+path);const data=files.get(path);files.delete(path);return data}
 const {docs,data,backup,...p}=JSON.parse(take('manifest.json'))
 if(p.format!=='quion-kit'||p.app!=='m'||p.schemaVersion!==1||p.engineVersion!=='kit-1'||data!=='data/book.json'||!Array.isArray(docs)||!docs.length||docs.length>96)throw Error('Expected an M workspace, version 1')
 p.book=JSON.parse(take(data))
 if(backup!==undefined){if(backup!=='legacy/original.json')throw Error('Invalid backup');p.original=take(backup)}
 p.docs=docs.map(({path,length,...d})=>{
  if(d.lang!=='m'||!d.name?.trim()||!/^[-\w]{1,80}$/.test(d.id)||path!==`source/${d.id}.pq`)throw Error('Invalid M source')
  const code=take(path)
  if(new TextEncoder().encode(code).length!==length)throw Error('Incorrect source length')
  return {...d,code}
 })
 if(files.size||!p.docs.some(d=>d.id===p.active)||!Object.values(p.book).every(rows=>Array.isArray(rows)&&rows.length&&rows.every(r=>Array.isArray(r)&&r.length<=500)))throw Error('Invalid workspace data')
 return p
}
