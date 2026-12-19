import {WebHost} from '../kit-io/host.js'
import {blank,part,languages,encode,decode,inventory,migrate,validateProject} from '../kit-io/project.js'
import {Runtime} from '../kit-runtime/index.js'
import {createEditor,outline} from '../kit-editor/index.js'
import {grid,matrix,million} from './grid.js'
import {bundle} from '../../source.js'
const $=s=>document.querySelector(s),root=document.documentElement,host=new WebHost(),runtime=new Runtime(new URL('../kit-runtime/worker.js',import.meta.url)),doc=()=>p.docs.find(d=>d.id===p.active)
const examples={m:'let\n    Source = Quion.Source("Sales"),\n    Summary = Table.Group(Source, {"Region"}, {{"Revenue", each List.Sum([Amount])}})\nin\n    Summary',d:'EVALUATE\n    SUMMARIZECOLUMNS(\n        Sales[Region],\n        "Revenue", SUM(Sales[Amount])\n    )\nORDER BY [Revenue] DESC',v:'Sub Revenue()\n    Dim i As Long\n    Cells(1, 3).Value = "Tax"\n    For i = 2 To UsedRange.Rows.Count\n        Cells(i, 3).Value = Cells(i, 2).Value * 0.2\n    Next i\n    Debug.Print Sum(Range("C2:C7"))\nEnd Sub'}
let p=blank(root.dataset.app,'Sales Analysis'),dirty=false,editor,dispose,mode='data',result,notes=[],token=0,time='',running=false
p.book={Sales:[['Region','Amount'],['West',1800],['East',2600],['North',1450],['East',750],['West',950],['South',1640]]};p.sheet='Sales';doc().code=examples[p.app];doc().name=p.app==='v'?'Revenue':'Revenue by Region'
const icon=name=>`<i data-lucide="${name}"></i>`,btn=(key,label,ic,cls='')=>`<button data-command="${key}" title="${key}" aria-label="${key}" class="${cls}">${icon(ic)}${label}</button>`
document.body.innerHTML=`<header><em></em><b>Quion</b><small></small><button id="title" data-command="Rename project"></button><a class="push" href="../../index.html" target="_blank">M workbench</a>${btn('Commands','Commands','search')}${btn('Theme','','moon')}${btn('Save copy','Save copy','download','primary')}</header><nav>${btn('Toggle panes','','panel-left')}${btn('New project','New','file-plus-2')}${btn('Open file','Open','folder-open')}${btn('New source','Source','square-plus')}${btn('Rename source','','pencil')}${btn('Preflight','Check','list-checks','push')}${btn('Cancel','','square')}${btn('Run','Run','play','primary')}</nav><main><aside class="rail"><h2>Explorer</h2><input id="filter" placeholder="Find in project" aria-label="Find in project"><h3>Sources</h3><div id="files"></div><h3>Tables</h3><div id="tables"></div><h3>Variants</h3><div id="variants"></div></aside><section class="split"><div id="tabs" class="bar"></div><div id="editor"></div><div class="bar" id="views"><button data-view="data">Source data</button><button data-view="result">Result</button><button data-view="trace">Trace</button><button data-view="inventory">Inventory</button><span class="push" id="size"></span></div><div id="output" tabindex="0" aria-label="Output"></div></section><aside><h2>Inspector</h2><h3>Outline</h3><div id="outline"></div><h3>Revision</h3><p id="revision"></p><h3>Execution</h3><p id="details"></p><h3>Shortcuts</h3><p>Ctrl K　 Commands<br>Ctrl Enter　 Run<br>Ctrl S　 Save copy<br>Esc　 Cancel</p></aside></main><footer><span id="status" role="status"></span><small class="push">Local only · Experimental coverage · Independent of Microsoft</small></footer><dialog aria-labelledby="prompt"><h2 id="prompt"></h2><input id="search" aria-label="Filter actions" placeholder="Type to filter…"><div id="choices"></div></dialog>`
lucide.createIcons()
const status=(s,bad=false)=>{$('#status').textContent=s;$('#status').classList.toggle('error',bad)},safe=fn=>async()=>{try{await fn()}catch(e){status(e.message||String(e),true)}}
function button(parent,label,fn,cls=''){const b=document.createElement('button');b.textContent=label;b.title=label;b.className=cls;b.onclick=safe(fn);parent.append(b);return b}
function choose(title,items){
 const modal=$('dialog'),search=$('#search');$('#prompt').textContent=title;search.value='';search.oninput=()=>{const list=$('#choices');list.replaceChildren();for(const [label,fn] of items)if(label.toLowerCase().includes(search.value.toLowerCase()))button(list,label,()=>{modal.close();return fn()})};search.oninput();search.onkeydown=e=>{if(e.key==='Enter')$('#choices button')?.click();if(e.key==='ArrowDown')$('#choices button')?.focus()};modal.showModal();search.focus()
}
function inspector(){
 $('#outline').replaceChildren();for(const item of outline(doc().code,p.app))button($('#outline'),item.name,()=>editor.jump(item.at))
 $('#revision').textContent=`${p.revision} · ${dirty?'Unsaved edits':'In memory'}\n${p.docs.length} sources · ${Object.keys(p.book).length} tables`
 $('#details').textContent=`${languages[p.app]} · experimental\n${p.app==='v'?'Writes affect the result copy only.':p.app==='d'?'Single-table semantics.':'Workbench M host.'}\n${time}`
 $('#title').textContent=p.name+(dirty?' *':'')
}
function files(){
 const match=name=>name.toLowerCase().includes($('#filter').value.toLowerCase());for(const id of ['files','tables','tabs','variants'])$('#'+id).replaceChildren()
 for(const d of p.docs){if(match(d.name))button($('#files'),d.lang.toUpperCase()+'   '+d.name,()=>select(d),d.id===p.active?'selected':'');if(d.lang===p.app)button($('#tabs'),d.name+'.'+d.extension,()=>select(d),d.id===p.active?'on':'')}
 for(const name of Object.keys(p.book))if(match(name))button($('#tables'),name,()=>{if(p.sheet!==name){p.sheet=name;change()}show('data');files();closeRail()},p.sheet===name?'selected':'')
 for(const [lang,label] of Object.entries(languages))button($('#variants'),lang.toUpperCase()+'   '+label,()=>{const existing=p.docs.find(d=>d.lang===lang);if(existing)select(existing);else add(part(lang,'Example '+lang.toUpperCase(),examples[lang]))},p.app===lang?'selected':'')
 $('#tabs .on')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function closeRail(){document.body.classList.remove('show')}
function show(next){
 mode=next;dispose?.();dispose=null;const out=$('#output');out.replaceChildren();$('#size').textContent='';document.querySelectorAll('[data-view]').forEach(el=>el.classList.toggle('on',el.dataset.view===mode))
 const describe=s=>{const line=document.createElement('p');line.textContent=s;out.append(line)}
 if(mode==='inventory'){const inv=inventory(p);for(const s of inv.issues)describe(s);for(const item of p.lineage)describe('Lineage · '+JSON.stringify(item));for(const x of inv.parts)describe([x.status,x.name,x.path,...x.diagnostics].join(' · '));return}
 if(mode==='trace'){for(const s of notes.length?notes:['Check or run a source to inspect this revision.'])describe(s);return}
 const data=mode==='data'?p.book[p.sheet]:result
 if(!data&&mode!=='stress')return describe(mode==='data'?'Open a CSV, TSV or JSON table to bind local data.':'Run the selected source to preview results.')
 const model=mode==='stress'?million:matrix(data,!(mode==='result'&&p.app==='v'))
 $('#size').textContent=`${model.rows.toLocaleString()} × ${model.cols}`;dispose=grid(out,model,status)
}
const workbooks=new Runtime(new URL('../kit-io/workbook.js',import.meta.url))
function cancel(){token++;runtime.cancel();workbooks.cancel();if(running)status('Cancelled');running=false}
function invalidate(){cancel();time='';result=null;notes=[]}
function change(){invalidate();dirty=true;p.revision++;if(mode!=='data')show('result');inspector();status('Edited · check or run revision '+p.revision)}
function render(){
 root.dataset.app=p.app;document.title=`Quion ${p.app.toUpperCase()} · ${p.name}`;$('header em').textContent=p.app.toUpperCase();$('header small').textContent='for '+languages[p.app];$('#filter').value='';editor?.destroy();editor=createEditor($('#editor'),doc().code,code=>{doc().code=code;change()});files();inspector();show(p.sheet?'data':'inventory');closeRail();status('Ready · '+languages[p.app]+' · source not executed')
}
function select(d){if(p.active!==d.id){p.active=d.id;p.app=d.lang;change();render()}closeRail();editor.focus()}
function add(d){if(p.docs.length>=96)throw Error('96 source limit');p.docs.push(d);select(d)}
function replace(next){validateProject(next);if(dirty&&!confirm('Discard unsaved edits in this Kit window?'))return;invalidate();p=next;dirty=false;render()}
async function job(operation,payload){
 cancel();const ticket=token,start=performance.now();running=true
 try{
  const response=await (operation==='workbook'?workbooks:runtime).request(p.id,p.revision,payload,{operation,engine:p.app,onEvent:e=>status(e.message)})
  if(ticket!==token)return
  if(operation==='inspect'||operation==='workbook')return response
  result=response.out;time=`${Math.round(performance.now()-start)} ms · revision ${p.revision}`;notes=[operation+' · '+time,...response.notes];show(result?'result':'trace');inspector();status(notes[0])
 }catch(e){if(ticket!==token)return;notes=['Error · '+e.message];result=null;show('trace');status(notes[0],true);if(Number.isInteger(e.at)&&(!e.query||e.query===doc().name))editor.jump(doc().code.slice(0,e.at).replace(/\r\n/g,'\n').length)}finally{if(ticket===token)running=false}
}
async function open(file){
 const staged=await job('inspect',file);if(!staged)return
 if(staged.container){notes=['Read-only container · no parts executed or bound',...staged.container.map(x=>`${x.status} · ${x.path} · ${x.bytes} bytes`)];show('trace');status('Container inventory only');if(staged.container.some(x=>x.path==='xl/workbook.xml')&&staged.container.some(x=>x.path==='[Content_Types].xml')&&confirm('Inspect worksheet values? Uses row one as headers. Embedded code is not imported.')){const data=await job('workbook',{file});if(data)choose('Bind worksheet values',data.sheets.map(x=>[x.name+' · '+x.table.rows.length+' rows',()=>bind(x,file.name)]))}return}
 if(staged.project){const next=staged.project;if(confirm(`${next.name} · ${next.docs.length} sources · ${Object.keys(next.book).length} tables\n${next.docs.slice(0,8).map(d=>d.name).join(', ')}\nOpen in memory without running?`))replace(next);else status('Open cancelled');return}
 if(staged.doc){add(staged.doc);return}
 bind(staged,file.name)
}
function bind({table,name},origin){
 let k=name,n=1;while(Object.hasOwn(p.book,k))k=name+' '+(++n)
 if(!confirm(`Bind ${k} · ${table.rows.length} rows × ${table.columns.length} columns?`))return
 const book={...p.book,[k]:[table.columns,...table.rows]};validateProject({...p,book,sheet:k});p.book=book;p.sheet=k;p.lineage.push({origin,table:k,revision:p.revision});change();render()
}
async function save(snapshot=false){
 const blob=encode(p),rev=p.revision,base=p,filename=p.name.replace(/[^\w .-]/g,'_')+'.quion'
 const message=snapshot?'Snapshot '+await host.checkpoint(blob):await host.saveFile(filename,blob)
 await decode(blob);if(base===p&&rev===p.revision&&message==='Copy verified'){dirty=false;inspector()}
 status(message+' · revision '+rev)
}
function rename(target){const name=prompt('Name',target.name)?.trim();if(name&&name!==target.name){target.name=name;change();files();document.title=`Quion ${p.app.toUpperCase()} · ${p.name}`}}
const commands={
 'New project':()=>{const name=prompt('New project name','Untitled')?.trim();if(name)replace(blank(p.app,name))},
 'Open file':async()=>open(await host.openFile()),'Recent files':()=>choose('Recent files · this session',host.recentFiles.map(f=>[f.name,()=>open(f)])),
 'New source':()=>{const name=prompt('Source name','Source '+(p.docs.length+1))?.trim();if(name)add(part(p.app,name,''))},'Rename source':()=>rename(doc()),'Rename project':()=>rename(p),
 'Save copy':()=>save(),'Save local snapshot':()=>save(true),'Restore snapshot':async()=>{const items=await host.snapshots();if(!items.length)return status('No local snapshots');choose('Snapshots',items.map(x=>[new Date(x.time).toLocaleString()+' · '+x.size+' bytes',async()=>open(await host.restore(x.key))]))},
 'Bind result as new table':()=>{if(!result?.[0]?.length)throw Error('Run a source first');const name=prompt('Table name','Result')?.trim();if(!name)return;const [headers,...data]=result,columns=headers.map(String);if(new Set(columns).size!==columns.length||columns.some(c=>!c.trim()))throw Error('Unique headers required');const rows=data.map(row=>Array.from({length:columns.length},(_,i)=>{const v=row[i];if(v instanceof Date)return v.toISOString();if(v==null)return null;if(typeof v==='boolean'||typeof v==='string'||Number.isFinite(v))return v;throw Error('Scalar cells required')}));if(data.some(r=>r.length>columns.length))throw Error('Missing headers');bind({name,table:{columns,rows}},doc().id)},
 'Export source':()=>host.saveFile(doc().name+'.'+doc().extension,new Blob([doc().code])).then(s=>status(s)),
 'Download Source ZIP':()=>bundle(status),
 'Toggle panes':()=>document.body.classList.toggle(innerWidth<=680?'show':'hide'),Theme:()=>root.classList.toggle('ink'),Preflight:()=>job('preflight',p),Run:()=>job('run',p),Cancel:cancel,
 'Grid test · 1,000,000 × 50':()=>{show('stress');$('#output').focus();status('Ctrl End → 50,000,000 · Shift arrows to select · Ctrl C to copy')},'Worker test':()=>job('benchmark',null),
 'M workbench':()=>window.open('../../index.html','_blank','noopener'),Commands:()=>choose('Commands',Object.entries(commands).filter(([k])=>k!=='Commands'))
}
for(const [key,lang] of Object.entries(languages))commands['Switch to '+lang]=()=>$('#variants').children[Object.keys(languages).indexOf(key)].click()
$('#filter').oninput=files
document.querySelectorAll('[data-command]').forEach(b=>b.onclick=safe(commands[b.dataset.command]));document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>show(b.dataset.view))
document.addEventListener('keydown',e=>{if($('dialog').open)return;const key=e.key==='Escape'?'Cancel':(e.ctrlKey||e.metaKey)&&({k:'Commands',s:'Save copy',enter:'Run',o:'Open file'})[e.key.toLowerCase()];if(key){e.preventDefault();e.stopPropagation();safe(commands[key])()}},true)
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
render()
if(location.hash==='#copy'&&window.opener){const receive=e=>{if(e.source!==window.opener||e.origin!==location.origin||e.data?.type!=='quion:m')return;window.removeEventListener('message',receive);safe(()=>replace(migrate(e.data.raw)))()};window.addEventListener('message',receive);window.opener.postMessage({type:'quion:ready'},location.origin)}
