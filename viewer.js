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
 const rows=project.queries.map(x=>{
  try{
   const {refs}=engine.evaluate({...requestFor(x),inspect:true},hostFor(project.sources))
   return `<div class="dep">${link(x)} ${icon('arrow-left')} ${refs.map(n=>link(project.queries.find(y=>y.name===n))).join('')||'Local expression'}</div>`
  }catch(e){return `<div class="dep">${link(x)} ${esc(e.message)}</div>`}
 }).join('')
 modal('Query dependencies','Select a query to open it. Arrows point from input to consumer.'+rows)
 all('[data-jump]').forEach(b=>b.onclick=()=>{dialog.close();openQuery(+b.dataset.jump)})
}
function sourceMap(){
 modal('Source map','Local snapshots only. File paths, stubs and remote sources are not automatically mapped.'+project.sources.map(s=>`<details><summary>${esc(s.id)} · ${fmt(s.r.length)} rows</summary>${esc(s.file)}<p>${esc(s.c.join(' · '))}</p>Literal matches: ${esc(project.queries.filter(x=>script(x.steps).includes(str(s.id))).map(x=>x.name).join(', ')||'none')}</details>`).join('')+btn('New Source',icon('plus')+'New source'))
}
async function diffStep(){
 if(!step||error||runtime.pending)return notify('Select a completed step after Source to compare.')
 const rev=revision,prev=q.steps[step-1],now=q.steps[step]
 const diff=new runtime.constructor('worker.js')
 try{
  const {grid:before}=await diff.request(project.name,rev,{...requestFor(q,step-1),sources:project.sources})
  if(rev!==revision)return
  const changes=[],n=Math.min(100,before.r.length,grid.r.length)
  for(let i=0;i<n;i++)for(const k of grid.c)if(before.c.includes(k)){
   const a=before.r[i][k],b=grid.r[i][k]
   if(!eq(a,b)&&changes.length<30)changes.push(`${i+1} · ${k}: ${display(a)} → ${display(b)} (${infer(a)} → ${infer(b)})`)
  }
  modal('Step diff',`${esc(prev.k)} → ${esc(now.k)}<p>${before.r.length} → ${grid.r.length} rows · ${before.c.length} → ${grid.c.length} columns</p>Added: ${esc(grid.c.filter(k=>!before.c.includes(k)).join(', ')||'none')}<br>Removed: ${esc(before.c.filter(k=>!grid.c.includes(k)).join(', ')||'none')}<p>Positional sample · ${n} shared rows · first 30 differences. Nested values not compared deeply.</p><pre>${esc(changes.join('\n')||'No differences in shared sample.')}</pre>`)
 }catch(e){notify(e.message)}
}
document.addEventListener('keydown',e=>{
 if(!q||dialog.open)return
 if(e.key==='Escape')runtime.cancel()
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
  e.preventDefault()
  const actions=unique([...Object.values(tabs).flatMap(groups=>groups.flatMap(g=>g.slice(1).flat())),...menus.File,'Source Map','Step Diff','Theme']).filter(a=>a!=='-')
  modal('Commands',input('Find command','','find')+'<div id="commands"></div>',()=>$('#commands button')?.click(),'Select')
  const search=$('[name=find]');search.oninput=()=>{$('#commands').innerHTML=actions.filter(a=>a.toLowerCase().includes(search.value.toLowerCase())).map(a=>btn(a)).join('')};search.oninput();search.focus()
 }
})
