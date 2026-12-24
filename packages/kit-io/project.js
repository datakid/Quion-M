import {zipFiles,entries,unpack,readSource} from './index.js'
import {traverse} from './container.js'
export const languages={m:'Power Query M',d:'DAX',v:'VBA'},ext={m:'pq',d:'dax',v:'bas'}
const ok=(test,reason='Invalid project structure')=>{if(!test)throw Error(reason)},uid=()=>crypto.randomUUID(),text=x=>typeof x==='string',id=x=>text(x)&&/^[a-zA-Z0-9_-]{1,80}$/.test(x),app=x=>Object.hasOwn(languages,x),decoder=new TextDecoder('utf-8',{fatal:true})
export const part=(lang,name,code,extension=ext[lang])=>({id:uid(),lang,name,code,extension})
export function blank(lang,name='Untitled'){
 const doc=part(lang,'Main','');return {format:'quion-kit',app:lang,schemaVersion:1,engineVersion:'kit-1',id:uid(),revision:0,name,docs:[doc],active:doc.id,book:{},sheet:null,settings:{},lineage:[]}
}
export function validateProject(p){
 ok(p.format==='quion-kit'&&p.schemaVersion===1&&p.engineVersion==='kit-1'&&app(p.app),'Unsupported project or version')
 ok(id(p.id)&&Number.isSafeInteger(p.revision)&&p.revision>=0&&text(p.name)&&Array.isArray(p.docs)&&p.docs.length&&p.docs.length<=96)
 const ids=new Set
 for(const d of p.docs){ok(id(d.id)&&!ids.has(d.id)&&app(d.lang)&&text(d.code)&&text(d.name)&&d.name.trim()&&(d.extension===ext[d.lang]||d.lang==='v'&&['cls','frm'].includes(d.extension)));ids.add(d.id)}
 ok(p.docs.some(d=>d.id===p.active&&d.lang===p.app),'Invalid selection')
 ok(p.book&&typeof p.book==='object'&&!Array.isArray(p.book)&&Object.keys(p.book).length<=128&&(!Object.keys(p.book).length?p.sheet===null:Object.hasOwn(p.book,p.sheet)))
 let cells=0
 for(const [name,rows] of Object.entries(p.book))ok(name.trim()&&Array.isArray(rows)&&rows.length&&rows.every(r=>Array.isArray(r)&&r.length<=500&&(cells+=r.length)<=2000000),'Invalid or oversized sheet')
 ok(Array.isArray(p.lineage)&&p.settings&&typeof p.settings==='object');return p
}
export function encode(p){
 validateProject(p);const files=new Map,{book,docs,original,...meta}=p
 const manifest={...meta,docs:docs.map(({code,...d})=>{const path=`source/${d.id}.${d.extension}`;files.set(path,code);return {...d,path,length:new TextEncoder().encode(code).length}}),data:'data/book.json'}
 if(original!==undefined){ok(text(original));manifest.backup='legacy/original.json';files.set(manifest.backup,original)}
 files.set(manifest.data,JSON.stringify(book));files.set('manifest.json',JSON.stringify(manifest,null,2));return zipFiles(files)
}
export async function decode(file){
 const files=await entries(file),take=path=>{ok(files.has(path),'Missing or duplicate part: '+path);const body=files.get(path);files.delete(path);return body}
 const {docs,data,backup,...p}=JSON.parse(take('manifest.json'))
 ok(data==='data/book.json'&&Array.isArray(docs)&&docs.length<=96);p.book=JSON.parse(take(data));if(backup!==undefined){ok(backup==='legacy/original.json');p.original=take(backup)}
 p.docs=docs.map(({path,length,...d})=>{ok(path===`source/${d.id}.${d.extension}`);const code=take(path);ok(new TextEncoder().encode(code).length===length);return {...d,code}})
 ok(!files.size,'Unmapped archive entries');return validateProject(p)
}
const ident=s=>'#"'+s.replaceAll('"','""')+'"'
function reconstruct(steps){
 ok(Array.isArray(steps)&&steps.length&&steps.every(s=>text(s.k)&&text(s.code)))
 if(steps.length===1&&steps[0].raw)return steps[0].code
 const t=steps[0].template
 if(t&&steps.length===t.keys.length&&steps.every((s,i)=>s.k===t.keys[i]&&Number.isInteger(s.start))){let out=t.src;for(let i=steps.length-1;i>=0;i--){const s=steps[i];if(s.code!==t.codes[i])out=out.slice(0,s.start)+' '+s.code+out.slice(s.end)}return out}
 return 'let\n    '+steps.map(s=>ident(s.k)+' = '+s.code).join(',\n    ')+'\nin\n    '+ident(steps.at(-1).k)
}
export function migrate(raw){
 const a=JSON.parse(raw),p=blank('m');ok(a&&a.schemaVersion===undefined&&!a.format,'Unknown legacy version');p.original=raw
 if(Array.isArray(a.queries)){
  ok(Array.isArray(a.sources)&&Array.isArray(a.groups)&&Number.isInteger(a.index));p.name=a.name;p.docs=a.queries.map(q=>({...part('m',q.name,reconstruct(q.steps)),group:q.group,reconstructed:true}));p.active=p.docs[a.index]?.id
  p.book=Object.fromEntries(a.sources.map(s=>[s.id,[s.c,...s.r]]));ok(Object.keys(p.book).length===a.sources.length,'Duplicate source IDs');p.sheet=Object.keys(p.book)[0]??null;p.settings.groups=a.groups
 }else{
  ok(Array.isArray(a.docs)&&['DAX','VBA'].includes(a.mode));p.name=a.title;p.docs=a.docs.map(d=>{ok(['DAX','VBA'].includes(d.mode));return part(d.mode==='DAX'?'d':'v',d.name,d.code)});p.app=a.mode==='DAX'?'d':'v';p.active=p.docs[a.current[a.mode]]?.id;p.book=a.book;p.sheet=a.active??null;p.settings={current:a.current,size:a.size}
 }
 return validateProject(p)
}
export function inventory(p){return {sourceId:p.id,revision:p.revision,format:p.format,parts:[...p.docs.map(d=>({id:d.id,kind:d.lang,name:d.name,path:`source/${d.id}.${d.extension}`,status:d.extension==='frm'?'unsupported':'found',encoding:'UTF-8',diagnostics:d.reconstructed?['Reconstructed from M steps']:[]})),...Object.keys(p.book).map(name=>({id:'sheet:'+name,name,kind:'table',path:'data/book.json',status:'found',diagnostics:[]}))],issues:p.original?['Includes original legacy data']:[]}}
export async function inspect(file,signal){
 ok(file.size<=8388608,'File exceeds 8 MiB');const name=file.name||'Project',suffix=name.split('.').pop().toLowerCase(),base=name.replace(/\.[^.]+$/,'')||'Main'
 if(await file.slice(0,2).text()==='PK'){
  const files=await traverse(file,signal),manifest=files.get('manifest.json')
  if(!manifest)return {container:[...files].filter(([k])=>!k.endsWith('/')).map(([path,b])=>({path,bytes:b.length,status:/vbaProject.bin$/i.test(path)?'blocked':'unsupported'}))}
  const m=JSON.parse(decoder.decode(manifest));if(m.format!=='quion-preview')return {project:await decode(file)}
  const a=await unpack(file),p=blank('m',a.name);p.docs=a.queries.map(q=>{if(q.data)Object.defineProperty(p.book,q.name,{value:[q.data.columns,...q.data.rows],enumerable:true,configurable:true,writable:true});return {...part('m',q.name,q.code??`Quion.Source(${ident(q.name).slice(1)})`),id:q.id,group:q.group}});p.sheet=Object.keys(p.book)[0]??null;p.active=a.active;return {project:validateProject(p)}
 }
 if(['csv','tsv'].includes(suffix))return {table:(await readSource(file)).data,name:base}
 const raw=decoder.decode(await file.arrayBuffer());ok(!raw.includes('\u0000'),'Expected UTF-8 source')
 if(['quion','json'].includes(suffix)||/^\s*\{\s*"(?:queries|name|title|docs)"\s*:/.test(raw)){
  if(Array.isArray(JSON.parse(raw)))return {table:(await readSource(file)).data,name:base}
  return {project:migrate(raw)}
 }
 const lang={m:'m',pq:'m',bas:'v',cls:'v',frm:'v',dax:'d'}[suffix];ok(lang,'Unsupported file type');return {doc:part(lang,base,raw,lang==='v'?suffix:ext[lang])}
}
