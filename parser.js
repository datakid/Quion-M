const lex=/\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|#?"(?:[^"]|"")*"|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|#?[\p{L}_][\p{L}_\d]*(?:\.[\p{L}_][\p{L}_\d]*)*|=>|<>|<=|>=|\.\.|\?\?|./gu
let engine,runtime,unpack,revision=0
const parse=src=>engine.parse(src)
function steps(src){
 try{
  const root=parse(src)
  if(root.k==='let'&&root.body.k==='ref'&&root.body.name===root.items.at(-1)?.name){
   const ss=root.items.map((item,i)=>{
    const at=engine.tokens(src.slice(item.token.end)).find(t=>t.v==='=').end+item.token.end
    return {k:item.name,code:src.slice(at,item.value.end).trimStart(),start:at,end:item.value.end}
   })
   ss[0].template={src,keys:ss.map(s=>s.k),codes:ss.map(s=>s.code)}
   return ss
  }
 }catch{}
 return [{k:'Result',code:src,raw:true}]
}
function script(ss){
 if(ss.length===1&&ss[0].raw)return ss[0].code
 const t=ss[0]?.template
 if(t&&ss.length===t.keys.length&&ss.every((s,i)=>s.k===t.keys[i]&&Number.isInteger(s.start))){
  let out=t.src
  for(let i=ss.length-1;i>=0;i--){const s=ss[i];if(s.code!==t.codes[i])out=out.slice(0,s.start)+' '+s.code+out.slice(s.end)}
  return out
 }
 return 'let\n    '+ss.map(s=>id(s.k)+' = '+s.code).join(',\n    ')+'\nin\n    '+id(ss.at(-1).k)
}
function requestFor(x,n){
 const active=x.name??fresh('Check',project.queries.map(y=>y.name))
 const queries=project.queries.filter(y=>y.name!==active).map(y=>({name:y.name,code:script(y.steps)}))
 const code=script(x.steps),partial=n!=null&&n<x.steps.length-1
 let scoped=false
 if(partial)try{const tree=parse(code);scoped=tree.k==='let'&&tree.items[n]?.name===x.steps[n].k}catch{}
 queries.push({name:active,code:partial&&!scoped?script(x.steps.slice(0,n+1)):code})
 return {queries,active,step:scoped?n:undefined,culture:project.culture??'en-US'}
}
function evaluate(x,n){const v=engine.evaluate(requestFor(x,n),hostFor(project.sources,project.culture));return v instanceof Tbl?settle(v).value:v}
function convertArchive(p){
 const sources=[],queries=p.queries.map(x=>{
  let code=x.code
  if(x.data){sources.push({id:x.name,c:x.data.columns,r:x.data.rows,file:'Preview archive',headers:true});code=`Quoin.Source(${str(x.name)})`}
  return {name:x.name,group:x.group,parameter:x.group==='Parameters',steps:steps(code)}
 })
 return {name:p.name,sources,queries,groups:unique(queries.map(x=>x.group)),index:p.queries.findIndex(x=>x.id===p.active)}
}
async function openArchive(file){
 const {entries}=await import('./packages/kit-io/index.js'),manifest=JSON.parse((await entries(file)).get('manifest.json'))
 if(!['quoin-kit','quion-kit'].includes(manifest.format))return convertArchive(await unpack(file))
 const {decode}=await import('./packages/kit-io/project.js'),p=await decode(file)
 if(p.docs.some(d=>d.lang!=='m'))fail('Only M archives are supported.')
 if(new Set(p.docs.map(d=>d.name)).size!==p.docs.length)fail('Duplicate M query names. Rename in Kit first.')
 const prev=p.original?JSON.parse(p.original):null,groups=Array.isArray(prev?.groups)?prev.groups.slice():[],sources=Object.entries(p.book).map(([id,[c,...r]])=>{const old=prev?.sources?.find(s=>s.id===id);return {file:'Kit',sheet:id,headers:true,...old,id,c,r:r.map(row=>row.map(v=>v&&typeof v==='object'&&Object.keys(v).length===1&&typeof(v.$quoinDate??v.$quionDate)==='string'?((t)=>t.includes('T')&&!isNaN(new Date(t))?new Date(t):date(t))(v.$quoinDate??v.$quionDate):v))}})
 const queries=p.docs.map((d,i)=>{const old=prev?.queries?.[i],group=d.group||'';if(group&&!groups.includes(group))groups.push(group);return {...old,name:d.name,group,steps:old?.steps&&script(old.steps)===d.code?old.steps:steps(d.code)}})
 return {name:p.name,groups,sources,queries,index:p.docs.findIndex(d=>d.id===p.active)}
}
async function boot(){
 engine=await import('./engines/m/index.js');({unpack}=await import('./packages/kit-io/index.js'))
 const {Runtime}=await import('./packages/kit-runtime/index.js')
 runtime=new Runtime('worker.js',{warm:true})
 try{start()}catch(e){starter();openQuery(0);notify('Storage unavailable. Use Download Project.')}
}
