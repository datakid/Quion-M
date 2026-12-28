function toolIcon(a){
 const tile=['Choose Columns','Remove Columns','Keep Rows','Remove Rows','Split Column','Enter Data','Group By'].indexOf(a)
 if(tile>=0)return art(a).replaceAll(/#(?:51617a|6451d5)/g,'currentColor').replaceAll(/#(?:4c73c6|e25c53|149e78|dc594e|6654db|158969|4371c2|159675|159972|dc554e)/g,'var(--tool)').replace('#f4f7ff','var(--surface)')
 return icon(symbols[a],24)
}
function viewBar(){
 const profile=view['Column Profile']
 $('#views').innerHTML=[['Table View','table-2','Preview',!profile],['Column Profile','chart-column','Profile',profile],['Query Dependencies','workflow','Dependencies'],['Source Map','database','Sources'],['Step Diff','diff','Step diff']].map(([a,i,label,on])=>btn(a,icon(i,15)+label,on?'on':'')).join('')
}
function dependencies(){
 const link=x=>`<button type="button" class="link" data-jump="${project.queries.indexOf(x)}">${icon('table-2')} ${esc(x.name)}</button>`
 const audit=projectAudit(),graph=new Map(audit.map(x=>[x.name,x.refs]))
 function cycle(start){const todo=[[start]],seen=new Set;while(todo.length){const path=todo.pop(),name=path.at(-1);if(seen.has(name))continue;seen.add(name);for(const ref of graph.get(name)||[]){if(ref===start)return [...path,start].join(' → ');todo.push([...path,ref])}}return ''}
 const rows=project.queries.map((x,i)=>{
  try{
   const {refs,unknown}=audit[i]
   const path=cycle(x.name)
   return `<div class="dep">${link(x)} ${icon('arrow-left')} ${refs.map(n=>link(project.queries.find(y=>y.name===n))).join('')||(unknown.length?'No resolved inputs':'Local expression')}${unknown.length?'<p class="bad">Review: '+esc(unknown.join(' · '))+'</p>':''}${path?'<p>Potential cycle · '+esc(path)+'</p>':''}</div>`
  }catch(e){return `<div class="dep">${link(x)} ${esc(e.message)}</div>`}
 }).join('')
 modal('Query dependencies','Static references only, including unused steps. Select a query to open it. Arrows point from input to consumer.'+rows)
 all('[data-jump]').forEach(b=>b.onclick=()=>{dialog.close();openQuery(+b.dataset.jump)})
}
function sourceMap(){
 modal('Source map','Local snapshots only. Replace a snapshot or bind an unresolved local file below.'+project.sources.map((s,i)=>`<details><summary>${esc(s.id)} · ${fmt(s.r.length)} rows</summary>${esc(s.file)} · ${esc(s.mapping||'Original snapshot')}<p>${esc(s.c.join(' · '))}</p>Literal matches: ${esc(project.queries.filter(x=>script(x.steps).includes(str(s.id))).map(x=>x.name).join(', ')||'none')}<br><button type="button" class="remap" data-map="${i}">${icon('refresh-cw')}Replace snapshot</button></details>`).join('')+missingSources()+btn('New Source',icon('plus')+'New source'))
 all('[data-bind]').forEach(b=>b.onclick=()=>bindSource(b.dataset.bind))
 all('[data-map]').forEach(b=>b.onclick=()=>remapSource(+b.dataset.map))
}
async function diffStep(){
 if(!step||error||runtime.pending)return notify('Select a completed step after Source to compare.')
 const rev=revision,prev=q.steps[step-1],now=q.steps[step]
 const diff=runtime
 try{
  const {grid:before}=await diff.request(project.name,rev,{...requestFor(q,step-1),sources:project.sources})
  if(rev!==revision)return
  const shared=before.c.filter(k=>grid.c.includes(k)),changes=[],n=Math.min(100,before.r.length,grid.r.length)
  const types=shared.filter(k=> (before.t?.[k]??'any')!==(grid.t?.[k]??'any')).map(k=>`${k}: ${before.t?.[k]??'any'} → ${grid.t?.[k]??'any'}`)
  for(let i=0;i<n;i++)for(const k of shared){
   const a=before.r[i][k],b=grid.r[i][k]
   if(!eq(a,b)&&changes.length<30)changes.push(`${i+1} · ${k}: ${display(a)} → ${display(b)} (${infer(a)} → ${infer(b)})`)
  }
  const identity=row=>JSON.stringify(shared.map(k=>{const v=row[k];return v instanceof Date?['date',v.getTime()]:v instanceof Tbl?'table':v??null}))
  const only=(rows,others)=>{const left=new Map;for(const row of others){const key=identity(row);left.set(key,(left.get(key)||0)+1)}return rows.filter(row=>{const key=identity(row),count=left.get(key)||0;if(count)left.set(key,count-1);return !count})}
  const gone=shared.length?only(before.r,grid.r):[],fresh=shared.length?only(grid.r,before.r):[],reordered=shared.length&&!gone.length&&!fresh.length&&before.r.some((row,i)=>identity(row)!==identity(grid.r[i]))
  const sample=(title,rows)=>rows.length?`<p>${title}: ${rows.length}</p><pre>${esc(rows.slice(0,5).map(row=>shared.map(k=>display(row[k])).join(' · ')).join('\n'))}</pre>`:''
  const summary=shared.length?gone.length||fresh.length?sample('Rows no longer present',gone)+sample('New or changed rows',fresh):`<p>${reordered?'Same rows in a different order.':'Same rows in the same order.'}</p>`:''
  modal('Step diff',`${esc(prev.k)} → ${esc(now.k)}<p>${before.r.length} → ${grid.r.length} rows · ${before.c.length} → ${grid.c.length} columns</p>${summary}Added: ${esc(grid.c.filter(k=>!before.c.includes(k)).join(', ')||'none')}<br>Removed: ${esc(before.c.filter(k=>!grid.c.includes(k)).join(', ')||'none')}<br>Declared type changes: ${esc(types.join(' · ')||'none')}<p>Positional sample · ${n} shared rows · first 30 differences. Nested values not compared deeply.</p><pre>${esc(changes.join('\n')||'No differences in shared sample.')}</pre>${shared.length?select('Compare by unique key',shared,'diffKey')+'<button type="button" class="remap" id="compareKey">Compare by key</button><pre id="keyResult" role="status" hidden></pre>':''}`)
  if($('#compareKey'))$('#compareKey').onclick=()=>{
   const key=$('[name=diffKey]').value,output=$('#keyResult');output.hidden=false
   function index(rows){const m=new Map;for(const row of rows){const v=row[key];if(v==null||typeof v==='number'&&!Number.isFinite(v)||typeof v==='object'&&!(v instanceof Date))fail('Use a non-null scalar key');const tag=infer(v)+':'+JSON.stringify(v);if(m.has(tag))fail('Duplicate key: '+display(v));m.set(tag,row)}return m}
   try{
    const left=index(before.r),right=index(grid.r),lines=[];let added=0,removed=0,changed=0
    for(const [k,r] of right){if(!left.has(k)){added++;continue}for(const c of shared){const a=left.get(k)[c],b=r[c];if(!eq(a,b)){changed++;if(lines.length<30)lines.push(`${display(r[key])} · ${c}: ${display(a)} → ${display(b)}`)}}}
    for(const k of left.keys())if(!right.has(k))removed++
    output.textContent=`${added} added rows · ${removed} removed rows · ${changed} changed cells\n`+lines.join('\n')
   }catch(e){output.textContent=e.message}
  }
 }catch(e){if(rev===revision)notify(e.message)}
}
document.addEventListener('keydown',e=>{
 if(!q||dialog.open)return
 if(e.key==='Escape')runtime.cancel()
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
  e.preventDefault();commands()
 }
})
function commands(){
  const actions=unique([...Object.values(tabs).flatMap(groups=>groups.flatMap(g=>g.slice(1).flat())),...menus.File,'Source Map','Step Diff','Theme']).filter(a=>a!=='-')
  modal('Commands',input('Find command','','find')+'<div id="commands"></div>',()=>$('#commands button')?.click(),'Select')
  const search=$('[name=find]');search.oninput=()=>{$('#commands').innerHTML=actions.filter(a=>a.toLowerCase().includes(search.value.toLowerCase())).map(a=>btn(a,commandIcon(a)+esc(a))).join('')||'No matching commands'};search.oninput();search.focus()
}
