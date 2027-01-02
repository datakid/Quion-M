function sourceAudit(items){
 const host=hostFor([]),names=new Set(items.map(x=>x.name)),trees=new Map,library=new Set([...Object.keys(host.bindings),'Value.Metadata','Value.ReplaceMetadata'])
 const parsed=items.map(({name,code})=>{try{const tree=parse(code);if(!trees.has(name))trees.set(name,tree);return tree}catch{return null}})
 function resolve(n,scope,seen=new Set){
  if(!n||seen.has(n)||seen.size>64)return
  seen.add(n)
  if(n.k==='literal'&&typeof n.value==='string')return n.value
  if(n.k==='ref'){if(scope.has(n.name)){const entry=scope.get(n.name);if(entry)return resolve(entry.node,entry.scope,seen);return}return resolve(trees.get(n.name),new Map,seen)}
  if(n.op==='meta')return resolve(n.left,scope,seen)
  if(n.op==='&'){const a=resolve(n.left,scope,new Set(seen)),b=resolve(n.right,scope,new Set(seen));if(a!==undefined&&b!==undefined&&a.length+b.length<=8192)return a+b}
 }
 function target(node,scope,seen=new Set){
  if(node?.k!=='ref'||seen.has(node)||seen.size>=64)return
  seen.add(node)
  if(scope.has(node.name)){
   const binding=scope.get(node.name)
   return binding&&target(binding.node,binding.scope,seen)
  }
  if(names.has(node.name))return target(trees.get(node.name),new Map,seen)
  if(library.has(node.name))return node.name
 }
 return items.map(({name,code},index)=>{
  const tree=parsed[index],paths=[],refs=[],unknown=[]
  if(!tree){try{parse(code)}catch(e){return {name,paths,refs,unknown:[`${e.message} @ ${e.at??0}`],kind:'Draft'}}}
  function walk(n,scope,step){
   if(!n)return
   if(n.k==='let'||n.k==='record'){
    scope=new Map(scope);for(const item of n.items)scope.set(item.name,{node:item.value,scope})
    for(const item of n.items)walk(item.value,scope,n===tree?item.name:step)
   }
   if(n.k==='fn'||n.k==='each'){scope=new Map(scope);for(const key of n.params||['_'])scope.set(key,null)}
   if(n.k==='ref'&&!scope.has(n.name)){
    if(names.has(n.name))refs.push(n.name)
    else if(!library.has(n.name))unknown.push(`${n.name} @ ${n.t.at}–${n.t.end}`)
   }
   if(n.k==='call'){
    const key=target(n.base,scope),range=host.arity.get(key)
    if(range&&(n.args.length<range[0]||n.args.length>range[1]))unknown.push(`Unsupported overload: ${key} @ ${n.base.t.at}–${n.base.t.end}`)
    if(key==='File.Contents'||key==='Web.Contents')paths.push({path:resolve(n.args[0],scope),step,at:n.base.t.at})
   }
   for(const key of ['left','right','body','base','index','test','yes','no','alt','handler'])walk(n[key],scope,step)
   for(const arg of n.args||(n.k==='{'?n.items:[]))walk(arg,scope,step)
  }
  walk(tree,new Map,'Result')
  return {name,paths,refs:unique(refs),unknown,kind:tree.k==='fn'?'Function':tree.op==='meta'&&tree.right.items?.some(x=>x.name==='IsParameterQuery'&&x.value.value===true)?'Parameter':'Query'}
 })
}
function projectAudit(){return sourceAudit(project.queries.map(x=>({name:x.name,code:script(x.steps)})))}
function auditLine(a){return `<p>${esc(a.kind)} · Inputs: ${esc(a.refs.join(', ')||'none')}</p>`+a.paths.map(p=>`<p>${esc(p.step)} → ${esc(p.path??'Dynamic path')} · ${p.path!==undefined&&project.sources.some(s=>s.path===p.path)?'Bound':'Unresolved'}</p>`).join('')+a.unknown.map(n=>`<p class="bad">${esc(n)}</p>`).join('')}
async function keepOriginal(file){
 if(!navigator.storage?.getDirectory)return null
 try{const dir=await (await navigator.storage.getDirectory()).getDirectoryHandle('quion-originals',{create:true}),key=crypto.randomUUID(),handle=await dir.getFileHandle(key,{create:true}),write=await handle.createWritable();await file.stream().pipeTo(write);return key}catch{return null}
}
async function originalCopy(x){
 try{if(!/^[\da-f-]{36}$/i.test(x.originalKey))throw Error();const dir=await (await navigator.storage.getDirectory()).getDirectoryHandle('quion-originals'),file=await (await dir.getFileHandle(x.originalKey)).getFile();download(file,x.origin)}catch{notify('Original not available in this browser profile.')}
}
function browseLarge(){
 if(!navigator.storage?.getDirectory)return notify('Large CSV requires browser private file storage on HTTPS or localhost.')
 const picker=document.createElement('input');picker.type='file';picker.accept='.csv,.tsv'
 picker.onchange=()=>{
  const file=picker.files[0];if(!file)return
  const key='quion-pages-'+crypto.randomUUID(),worker=new Worker('pages.js');let current
  modal('Browse large CSV',`<b>${esc(file.name)}</b><p>Local page storage · first row as headers · text only. Only the selected page will become a query.</p><div id="pages" role="status">Reading…</div>`,()=>{
   if(!current)fail('Wait for a page to load')
   checkpoint();source(file.name+' · page '+(current.page+1),current.columns,current.rows,'',file.name);openQuery(project.index)
  },'Import page',true)
  const panel=$('#pages');$('#cancel').textContent='Stop and close'
  dialog.addEventListener('close',()=>{worker.terminate();navigator.storage.getDirectory().then(d=>d.removeEntry(key,{recursive:true})).catch(()=>{})},{once:true})
  worker.onerror=e=>panel.textContent=e.message||'Could not read file'
  worker.onmessage=({data})=>{
   if(data.error){panel.textContent=data.error;return}
   if(data.progress!=null){panel.textContent=data.progress+'% · '+fmt(data.total)+' rows';return}
   current=data;const {page,pageCount,total,start,columns,rows}=data
   panel.innerHTML=`<p>${fmt(start+1)}–${fmt(start+rows.length)} of ${fmt(total)} rows · ${columns.length} columns</p><button type="button" ${page?'':'disabled'}>Previous</button> Page ${page+1} of ${pageCount} <button type="button" ${page+1<pageCount?'':'disabled'}>Next</button><pre style="overflow:auto;white-space:pre;max-height:38vh">${esc([columns,...rows].map(r=>r.map(v=>v.slice(0,100)).join('\t')).join('\n'))}</pre>`
   panel.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{current=null;panel.textContent='Reading page…';worker.postMessage({page:page+(i?1:-1)})})
  };worker.postMessage({file,key})
 };picker.click()
}
function inventory(){
 const audit=projectAudit(),files=new Map
 const dependents=new Map(audit.map(x=>[x.name,[]]))
 for(const x of audit)for(const ref of x.refs)dependents.get(ref)?.push(x.name)
 function impact(name){
  const pending=[...dependents.get(name)],seen=new Set
  while(pending.length){const next=pending.pop();if(seen.has(next))continue;seen.add(next);for(const d of dependents.get(next))pending.push(d)}
  const cycle=seen.delete(name)
  return `<p>Used by: ${esc(dependents.get(name).join(', ')||'none')} · ${seen.size} downstream${cycle?' · Potential dependency cycle':''}</p>`
 }
 for(const x of project.queries)if(x.originalKey)files.set(x.originalKey,x)
 modal('Query inventory',`<p>${audit.length} expressions · Static analysis only. Offsets start at zero.</p>`+[...files.values()].map((x,i)=>`<button type="button" data-original="${i}">${icon('download')}Original · ${esc(x.origin)}</button>`).join('')+audit.map((a,i)=>`<details><summary>${esc(a.name)} · ${esc(project.queries[i].origin||'Local')} · ${a.unknown.length} issues</summary>${auditLine(a)}${impact(a.name)}<button aria-label="Open ${esc(a.name)}" type="button" data-openquery="${i}">Open query</button></details>`).join(''),null,'Close',true)
 all('[data-original]').forEach(b=>b.onclick=()=>originalCopy([...files.values()][+b.dataset.original]))
 all('[data-openquery]').forEach(b=>b.onclick=()=>{dialog.close();openQuery(+b.dataset.openquery)})
}
