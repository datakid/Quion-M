import {$,esc,icon,decorate,grid,display} from '../../packages/kit-ui/index.js'
import {editor} from '../../packages/kit-editor/index.js'
import {Runtime} from '../../packages/kit-runtime/index.js'
import {pack,unpack,readSource,download,delimited} from '../../packages/kit-io/index.js'
import {sample} from './sample.js'
const runtime=new Runtime(new URL('./worker.js',import.meta.url)),dialog=document.querySelector('dialog'),main=document.querySelector('main'),uid=()=>crypto.randomUUID()
let project=sample(),revision=0,serial=0,dirty=false,result,meta,selected=null,redraw,working=false,inspectTimer
const active=()=>project.queries.find(q=>q.id===project.active)
const glyph=q=>q.data?'db':q.group==='Parameters'?'sliders':'grid'
decorate()
const edit=editor(s=>{active().code=s;dirty=true;revision++;invalidate();state('Edited · run to preview');inspectTimer=setTimeout(()=>execute(true,null,true),500)})
function state(text,bad=false){$('state').classList.toggle('bad',bad);$('state').innerHTML=icon(bad?'help':working?'clock':'ok')+esc(text)}
function modal(title,html){$('title').textContent=title;$('content').innerHTML=html;if(!dialog.open)dialog.showModal()}
const close=() => dialog.close()
$('close').onclick=close
function notice(title,text){modal(title,`<p>${esc(text)}</p>`)}
function choices(title,items,search=false){modal(title,(search?'<input autofocus placeholder="Type a command…" id="search">':'')+'<div class="choices">'+items.map(([name,,key])=>`<button>${esc(name)}${key?`<kbd>${esc(key)}</kbd>`:''}</button>`).join('')+'</div>');const buttons=[...document.querySelectorAll('.choices button')];buttons.forEach((b,i)=>b.onclick=()=>{close();items[i][1]()});if(search){$('search').oninput=e=>buttons.forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(e.target.value.toLowerCase()));$('search').onkeydown=e=>{if(e.key==='Enter')buttons.find(b=>!b.hidden)?.click()};$('search').focus()}}
function form(title,html,cb,action='Confirm'){modal(title,`<form>${html}<p id="warning"></p><button class="primary">${action}</button></form>`);document.querySelector('form').onsubmit=e=>{e.preventDefault();try{cb(new FormData(e.target));close()}catch(err){$('warning').textContent=err.message}}}
function field(label,value=''){return `<label>${esc(label)}<input name="name" required autofocus maxlength="120" value="${esc(value)}"></label>`}
function unique(name){if(!name||project.queries.some(q=>q.name===name))throw Error('Enter a unique, nonempty name.');return name}
function tree(){
 $('project').innerHTML=icon('folder')+`<span>${esc(project.name)}</span>`+icon('down');$('count').textContent=project.queries.length
 $('queries').innerHTML=['Queries','Sources','Parameters'].map(g=>{const list=project.queries.filter(q=>q.group===g);return list.length?`<details open><summary>${icon('down')}${icon('folder')}${g}<small>${list.length}</small></summary>${list.map(q=>`<button data-id="${q.id}" class="${q===active()?'active':''}">${icon(glyph(q))}<span>${esc(q.name)}</span></button>`).join('')}</details>`:''}).join('')
 $('tab').innerHTML=icon(glyph(active()))+`<span>${esc(active().name)}</span>`
}
$('queries').onclick=e=>{const b=e.target.closest('button');if(b)select(b.dataset.id)}
function select(id,auto=false){project.active=id;revision++;invalidate();tree();edit.set(active().code||'');main.classList.toggle('source',!!active().data);main.classList.remove('full','leftOpen','rightOpen');execute(!auto&&!active().data)}
function busy(value){working=value;$('run').innerHTML=value?icon('stop')+'Cancel':icon('play')+'Run query'}
function clearPreview(text){redraw=null;result=null;$('viewport').onscroll=null;$('viewport').innerHTML=`<div class="empty">${esc(text)}</div>`;$('dimensions').textContent='';$('find').hidden=true;$('find').value='';$('timing').innerHTML='';for(const key of ['copy','export','filter'])$(key).disabled=true}
function invalidate(){clearTimeout(inspectTimer);serial++;runtime.cancel();busy(false);meta=null;selected=null;clearPreview('Run query to preview this revision.');inspector()}
function inspector(){const steps=meta?.steps||[];$('nsteps').textContent=steps.length;$('steps').innerHTML=steps.map((x,i)=>`<button data-step="${i}" class="${i===selected?'active':''}"><small>${String(i+1).padStart(2,'0')}</small><span>${esc(x.name)}</span>${i===selected?icon('check'):''}</button>`).join('')||'<p>No applied steps</p>'
 $('dependencies').innerHTML=meta?.refs.length?meta.refs.map((name,i)=>`<button data-ref="${i}">${icon(glyph(project.queries.find(q=>q.name===name)))}<span>${esc(name)}</span>${icon('arrow')}</button>`).join(''):'<p>No references</p>'
 $('summary').innerHTML=result?`<div class="bar"><strong>Result</strong></div><dl><dt>Type</dt><dd>${result.kind||'Table'}</dd><dt>Rows</dt><dd>${result.rows.length.toLocaleString('en-US')}</dd><dt>Columns</dt><dd>${result.columns.length}</dd><dt>Evaluation</dt><dd>${result.ms.toFixed(1)} ms</dd></dl>`:''
}
$('dependencies').onclick=e=>{const b=e.target.closest('button');if(b)select(project.queries.find(q=>q.name===meta.refs[b.dataset.ref]).id)}
$('steps').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.step,s=meta.steps[i];edit.select(s.at,s.end);main.classList.remove('rightOpen');execute(false,i)}
async function execute(inspect=false,step=null,silent=false){
 clearTimeout(inspectTimer);const ticket=++serial,q=active();if(!inspect)clearPreview('Evaluating…');busy(true);state(inspect?'Checking…':'Evaluating…')
 try{const out=await runtime.request(project.id,revision,{queries:project.queries,active:q.name,step,inspect});if(ticket!==serial)return;busy(false);meta=out
 if(inspect){state(silent?'Edited · run to preview':'Syntax and names checked');inspector();return}
 result=out;selected=step??out.steps.findIndex(x=>x.name===out.final);inspector();state(step===null?'Query successful':'Step successful');$('timing').innerHTML=icon('clock')+out.ms.toFixed(1)+' ms';for(const k of ['copy','export','filter'])$(k).disabled=false;preview()
 }catch(err){if(ticket!==serial)return;busy(false);state(err.message,true);clearPreview((err.query?err.query+': ':'')+err.message);if(err.at!=null&&!silent&&(!err.query||q.name===err.query))edit.select(err.at,err.end);inspector()}
}
function preview(){if(!result)return;const text=$('find').value.toLowerCase(),rows=text?result.rows.filter(r=>r.some(x=>display(x).toLowerCase().includes(text))):result.rows;$('dimensions').textContent=`${rows.length.toLocaleString('en-US')} rows  ×  ${result.columns.length} columns`;redraw=grid($('viewport'),{columns:result.columns,rows},notice)}
new ResizeObserver(()=>{if(result)preview()}).observe($('viewport'))
$('run').onclick=()=>working?runtime.cancel():execute();$('check').onclick=()=>execute(true)
$('filter').onclick=()=>{const f=$('find');f.hidden=!f.hidden;if(!f.hidden)f.focus();else{f.value='';preview()}};$('find').oninput=preview
function serialize(sep){return [result.columns,...result.rows].map(row=>row.map(x=>{let s=x===null?'':display(x);if(typeof x==='string'&&/^\s*[=+@-]/.test(s))s="'"+s;return /[\t,"\n\r]/.test(s)?'"'+s.replaceAll('"','""')+'"':s}).join(sep)).join('\r\n')}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(serialize('\t'));state('Copied complete result')}catch{notice('Copy failed','Clipboard access is unavailable. Use CSV export.')}}
$('export').onclick=()=>download(active().name+'.csv',serialize(','))
$('expand').onclick=()=>main.classList.toggle('full');$('theme').onclick=()=>document.body.classList.toggle('light')
$('showLeft').onclick=()=>{main.classList.remove('rightOpen');main.classList.toggle(innerWidth<=760?'leftOpen':'noLeft')};$('showRight').onclick=()=>{main.classList.remove('leftOpen');main.classList.toggle(innerWidth<=1000?'rightOpen':'noRight')}
const resize=h=>$('workspace').style.setProperty('--height',Math.max(128,Math.min(h,$('workspace').clientHeight-196))+'px')
$('split').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);e.target.onpointermove=e=>resize(e.clientY-$('codeArea').getBoundingClientRect().top);e.target.onlostpointercapture=()=>e.target.onpointermove=null}
$('split').onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key))resize($('codeArea').clientHeight+(e.key==='ArrowDown'?25:-25))}
function commit(q){if(project.queries.length>=100)throw Error('Maximum 100 queries');unique(q.name);q.id=uid();project.queries.push(q);dirty=true;select(q.id)}
function add(group='Queries',code='let\n    Source = {1..10}\nin\n    Source'){form('New '+(group==='Queries'?'query':'parameter'),field('Name'),f=>commit({name:f.get('name').trim(),group,code}),'Create')}
$('add').onclick=()=>choices('Add',[['New query',()=>add()],['New parameter',()=>add('Parameters','0')],['Import local source',()=>pick(false)],['Paste tab-separated data',paste]])
function paste(){form('Paste data',field('Source name')+'<label>Tab-separated rows, including headers<textarea name="data" required></textarea></label>',f=>commit({group:'Sources',name:f.get('name').trim(),data:delimited(f.get('data'),'\t')}),'Import')}
function replace(next,auto=false){if(dirty&&!confirm('Replace this workspace? Download a copy first to keep changes.'))return;project=next;dirty=false;select(project.active,auto)}
function pick(all){const file=$('file');file.value='';file.accept=(all?'.quion,':'')+'.csv,.tsv,.json,.m,.pq';file.onchange=async()=>{const f=file.files[0];if(!f)return;try{if(/\.quion$/i.test(f.name)){replace(await unpack(f));return}const item=await readSource(f);form('Import '+f.name,field('Name',f.name.replace(/\.[^.]+$/,''))+`<p>${item.data?`${item.data.rows.length} rows × ${item.data.columns.length} columns. CSV and TSV values remain text.`:'Source opens as a draft. No code is run.'}</p>`,values=>commit({...item,group:item.data?'Sources':'Queries',name:values.get('name').trim()}),'Import')}catch(e){notice('Cannot open file',e.message)}};file.click()}
$('open').onclick=()=>pick(true);$('import').onclick=()=>pick(false)
$('save').onclick=()=>{try{download(project.name+'.quion',pack(project));state('Project download requested')}catch(e){notice('Cannot save',e.message)}}
function blank(){const id=uid();replace({id:uid(),active:id,name:'Untitled',queries:[{id,group:'Queries',name:'Query1',code:''}]})}
$('project').onclick=()=>choices('Project',[['Rename project',()=>form('Rename project',field('Project name',project.name),f=>{project.name=f.get('name').trim()||'Untitled';dirty=true;tree()})],['New project',blank],['Open project or source',()=>pick(true)],['Download project',()=> $('save').click()],['Open sample project',()=>replace(sample(),true)]])
$('menu').onclick=()=>{const q=active();choices(q.name,[['Rename',()=>form('Rename query',field('Name',q.name)+'<p>Other expressions are not rewritten.</p>',f=>{const name=f.get('name').trim();if(name!==q.name){q.name=unique(name);dirty=true;select(q.id)}})],['Duplicate',()=>form('Duplicate',field('Name',q.name+' Copy'),f=>commit({...q,name:f.get('name').trim()}))],...(!q.data?[['Download M source',()=>download(q.name+'.m',q.code)]]:[]),['Delete',()=>{if(project.queries.length<2)return notice('Cannot delete','Keep at least one query.');if(confirm('Delete '+q.name+'? References will not be rewritten.')){project.queries=project.queries.filter(x=>x!==q);dirty=true;select(project.queries[0].id)}}]])}
$('transform').onclick=()=>{if(!result||result.kind!=='Table'||!meta?.final||active().data||selected!==meta.steps.length-1||!meta.steps.length||meta.final!==meta.steps.at(-1).name)return notice('Add a step','Run a let expression that returns its last named step before adding a transformation.')
 const last=meta.steps.at(-1),s=$('code').value,tail=s.slice(last.end),prev=tail.match(/^(\s*in\s+)(#"(?:[^"]|"")*"|[\p{L}_][\p{L}_.\d]*)(\s*)$/u);if(!prev)return notice('Use M Editor','This expression needs a manual edit to preserve its source.')
 form('Add transformation','<label>Operation<select name="op"><option>Sort ascending</option><option>Sort descending</option><option>Remove column</option><option>Keep first 10 rows</option></select></label><label>Column<select name="column">'+result.columns.map(c=>`<option>${esc(c)}</option>`).join('')+'</select></label>',f=>{const op=f.get('op'),c='"'+f.get('column').replaceAll('#(','#(#)(').replaceAll('"','""')+'"',p=prev[2],expr=op.startsWith('Sort')?`Table.Sort(${p}, {{${c}, Order.${op.includes('descending')?'Descending':'Ascending'}}})`:op.startsWith('Remove')?`Table.RemoveColumns(${p}, {${c}})`:`Table.FirstN(${p}, 10)`;let i=meta.steps.length+1;while(s.includes('Step'+i))i++;edit.replace(s.slice(0,last.end)+`,\n    Step${i} = ${expr}`+prev[1]+'Step'+i+prev[3]);execute()},'Apply and run')}
$('brand').onclick=$('help').onclick=()=>{modal('Quion M · Preview',`<p>Local workbench for Power Query M. Independent project, not affiliated with Microsoft.</p><p>Open UTF-8 M expressions, CSV, TSV, JSON record arrays or a preview .quion archive. Save downloads a copy; there is no autosave. Use trusted, small files.</p><p>Ctrl K · commands<br>Ctrl Enter · run<br>Ctrl S · download project<br>Escape · cancel</p><p>Check validates syntax and references for a subset of M, not full compatibility. Preview sorting and search are temporary. Copy and export use all result rows in query order.</p><button id="library" class="outline">View M symbols</button><button id="checks">Run local checks</button>`);$('checks').onclick=runChecks;$('library').onclick=async()=>{try{const r=await new Runtime(new URL('./worker.js',import.meta.url)).request(project.id,revision,{catalogue:true});notice('Experimental symbols · partial support',r.catalogue.sort().join('\n'))}catch(e){notice('Unavailable',e.message)}}}
async function runChecks(){
 modal('Local checks','<p id="progress">Starting…</p>')
 const progress=$('progress')
 try{
  const {checks}=await import('./checks.js')
  const results=await checks(name=>progress.textContent=name)
  progress.textContent=`${results.filter(r=>r.startsWith('PASS')).length} / ${results.length} passed\n\n${results.join('\n')}`
 }catch(e){progress.textContent=e.message}
}
$('palette').onclick=()=>choices('Commands',[['Run local checks',runChecks],['New project',blank],['New query',()=>add()],['Open file',()=>pick(true),'Ctrl O'],['Download project',()=> $('save').click(),'Ctrl S'],['Run query',()=>execute(),'Ctrl Enter'],['Check expression',()=>execute(true)],['Paste data',paste],['Toggle theme',()=> $('theme').click()],['Help',()=> $('help').click()],...project.queries.map(q=>['Go to '+q.name,()=>select(q.id)])],true)
window.onkeydown=e=>{if(dialog.open)return;if(e.key==='Escape'){runtime.cancel();main.classList.remove('rightOpen','leftOpen','full')}if(e.ctrlKey||e.metaKey){const action=({k:'palette',s:'save',o:'open',enter:'run'})[e.key.toLowerCase()];if(typeof action==='string'){e.preventDefault();$(action).click()}}}
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}}
select(project.active,true)
