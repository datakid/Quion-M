try{document.body.classList.toggle('ink',localStorage.getItem('quoin-m-theme')==='ink')}catch{}
Object.assign(symbols,{'New Project':'file-plus','Open Project':'folder-open','Download Project':'save','Rename Project':'pencil','Import Workbook':'file-spreadsheet','Inspect Workbook Queries':'file-search','Text / CSV':'file-text','JSON File':'braces','Blank Query':'file-plus','Combine Files':'files','Export':'download','Export Section':'files','Download Source ZIP':'file-archive','Excel Workbook':'file-spreadsheet','All Queries':'sheets','CSV':'file-text','Query Properties':'settings-2','Rename Query':'pencil','Duplicate':'copy','Reference':'link','Delete Query':'trash-2','New Group':'folder-plus','Move to Group':'folder-input','Edit Step':'settings','Rename Step':'pencil','Insert Step':'plus','Move Up':'arrow-up','Move Down':'arrow-down','Delete Step':'trash-2','Delete Until End':'trash-2','Copy Cell':'copy','Copy Column':'copy','Copy Table':'copy','Source Map':'database','Step Diff':'diff','Theme':'moon','Keep Value':'check','Exclude Value':'x','Drill Down':'arrow-down-right'})
function commandIcon(name){return icon(own(symbols,name)?symbols[name]:/^Remove/.test(name)?'minus-circle':/^Keep/.test(name)?'list-filter':'chevron-right',16)}
function navigateOptions(e,box,close){
 const items=[...box.querySelectorAll('button')],i=items.indexOf(document.activeElement)
 if(!items.length)return
 const key=e.key
 if(key==='Tab'){close(false);return}
 if(key==='Escape'||key==='ArrowLeft'){e.preventDefault();e.stopImmediatePropagation();close(true);return}
 if(key==='ArrowRight'&&items[i]?.querySelector('.more')){items[i].click();return}
 let next=key==='ArrowDown'?i+1:key==='ArrowUp'?i<0?items.length-1:i-1:key==='Home'?0:key==='End'?items.length-1:null
 if(next===null&&key.length===1&&key.trim()&&!e.ctrlKey&&!e.metaKey)next=items.findIndex(b=>b.textContent.trim().toLowerCase().startsWith(key.toLowerCase()))
 if(next===null)return
 e.preventDefault();e.stopPropagation();items[(next+items.length)%items.length]?.focus()
}
function popup(items,el,fun=act){
 const rect=el?.getBoundingClientRect?.()||el||{left:innerWidth/2-100,bottom:innerHeight/3},origin=document.activeElement
 const hints={'Download Project':'Ctrl S','Commands':'Ctrl K'}
 menu.innerHTML=items.map((s,i)=>s==='-'?'<hr>':`<button type="button" role="menuitem" class="${s.startsWith('Delete')?'danger':''}" data-option="${i}">${fun===act?commandIcon(s):icon('database',16)}${esc(s)}${fun===act&&own(menus,s)?'<span class="more">'+icon('chevron-right',14)+'</span>':own(hints,s)?'<kbd>'+hints[s]+'</kbd>':''}</button>`).join('')
 menu.hidden=false;menu.scrollTop=0
 menu.style.left=Math.max(5,Math.min(rect.left,innerWidth-menu.offsetWidth-6))+'px'
 menu.style.top=Math.max(5,Math.min(rect.bottom+5,innerHeight-menu.offsetHeight-6))+'px'
 menu.onkeydown=e=>navigateOptions(e,menu,restore=>{menu.hidden=true;if(restore)origin?.focus()})
 menu.onclick=e=>{e.stopPropagation();const b=e.target.closest('[data-option]');if(!b)return;menu.hidden=true;origin?.focus({preventScroll:true});try{fun(items[b.dataset.option],rect)}catch(err){notify(err.message)}}
 menu.querySelector('button')?.focus({preventScroll:true})
}
let choiceList
function dismiss(){choiceList?.remove();choiceList=null}
function enhanceSelects(){
 for(const s of all('article select:not([hidden])')){
  const button=document.createElement('button');button.type='button';button.className='choice';button.setAttribute('aria-haspopup','listbox')
  const update=()=>{button.innerHTML=esc(s.value)+down;button.setAttribute('aria-label',s.parentElement.firstChild.textContent+': '+s.value)}
  s.hidden=true;s.after(button);update();s.addEventListener('change',update)
  button.onclick=()=>{
   dismiss();const r=button.getBoundingClientRect(),box=document.createElement('div');choiceList=box;box.className='choices';box.setAttribute('role','listbox')
   box.innerHTML=[...s.options].map((o,i)=>`<button type="button" role="option" aria-selected="${o.selected}" data-index="${i}">${esc(o.textContent)}${o.selected?icon('check'):''}</button>`).join('')
   dialog.append(box);box.style.width=r.width+'px';box.style.left=r.left+'px';box.style.top=(r.bottom+box.offsetHeight+6<innerHeight?r.bottom+4:Math.max(4,r.top-box.offsetHeight-4))+'px'
   box.onkeydown=e=>navigateOptions(e,box,restore=>{dismiss();if(restore)button.focus()})
   box.onclick=e=>{const b=e.target.closest('[data-index]');if(!b)return;s.selectedIndex=+b.dataset.index;dismiss();button.focus();s.dispatchEvent(new Event('change',{bubbles:true}))}
   box.querySelector('[aria-selected=true]')?.focus()
  }
 }
}
new MutationObserver(enhanceSelects).observe($('article'),{childList:true,subtree:true})
dialog.addEventListener('close',dismiss)
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.choices'))dismiss();if(!e.target.closest('#menu'))menu.hidden=true},true)
$('article').addEventListener('scroll',dismiss)
window.addEventListener('resize',dismiss)
async function editor(){
 let source=script(q.steps),instance,timer,offset=0
 const pending=$('.code textarea')?.value
 if(pending!=null&&pending!==q.steps[step].code.replace(/\r\n/g,'\n')){const ss=structuredClone(q.steps);ss[step].code=pending;source=script(ss)}
 modal('Advanced Editor',`<div class="editorTools"><b>${esc(q.name)}</b><button type="button" id="insertFn">${icon('braces')}Insert function</button><button type="button" id="formatCode">${icon('align-left')}Format</button></div><div id="cm"></div><button type="button" id="valid" aria-live="polite"></button>`,()=>applySteps(steps(source)),'Done',true)
 const parent=$('#cm'),status=$('#valid')
 const check=()=>{
  try{engine.evaluate({active:q.name,queries:project.queries.map(x=>({name:x.name,code:x===q?source:script(x.steps)})),inspect:true},hostFor(project.sources));status.textContent='Syntax and names checked · Not executed';status.className='';offset=0}
  catch(e){
   const other=e.query&&e.query!==q.name,dependency=other&&project.queries.find(x=>x.name===e.query)
   const code=dependency?script(dependency.steps):source
   offset=other?0:e.at??0;status.className='bad'
   const lines=code.slice(0,e.at??0).split(/\r\n?|\n/)
   const location=e.at==null?'':` · Line ${lines.length}, column ${lines.at(-1).length+1}`
   status.textContent=`${e.query||q.name} · ${e.message}${location}${other?' · Check dependency':''} · Done saves the draft`
  }
 }
 const update=v=>{source=v;clearTimeout(timer);timer=setTimeout(check,170)}
 const dispose=()=>{clearTimeout(timer);instance?.destroy()}
 dialog.addEventListener('close',dispose,{once:true})
 status.onclick=()=>instance?.jump(source.slice(0,offset).replaceAll('\r\n','\n').length)
 const load=async()=>{
  try{const {createEditor}=await import('./packages/kit-editor/index.js');const {default:library}=await import('./packages/kit-editor/library.js');if(!dialog.open||!parent.isConnected)return;instance=createEditor(parent,source,update,{functions:hostFor([]).bindings,queries:project.queries.map(x=>id(x.name)),columns:grid?.c??[],library,parse})}catch{parent.innerHTML='<textarea spellcheck="false" aria-label="M source"></textarea>';const t=parent.firstChild;t.value=source;t.oninput=()=>update(t.value);instance={focus:()=>t.focus(),destroy:()=>t.remove(),jump:i=>{t.focus();t.setSelectionRange(i,i)},insert:v=>{t.setRangeText(v,t.selectionStart,t.selectionEnd,'end');update(t.value);t.focus()}}}
  instance.focus();check()
 }
 $('#formatCode').onclick=async()=>{try{const {format}=await import('./engines/m/format.js'),next=format(source);parse(next);source=next;dispose();load()}catch(e){status.className='bad';status.textContent=e.message}}
 $('#insertFn').onclick=e=>{
  const b=e.currentTarget,box=document.createElement('div');dismiss();choiceList=box;box.className='choices';box.innerHTML='<input aria-label="Find function" placeholder="Find function"><div></div>';dialog.append(box)
  const rect=b.getBoundingClientRect();box.style.width='min(300px,86vw)';box.style.left=Math.max(4,Math.min(rect.left,innerWidth-box.offsetWidth-6))+'px';box.style.top=rect.bottom+'px'
  const names=Object.entries(hostFor([]).bindings).filter(([,v])=>typeof v==='function').map(([name])=>name).sort(),search=box.firstChild
  search.oninput=()=>box.lastChild.innerHTML=names.filter(n=>n.toLowerCase().includes(search.value.toLowerCase())).map(n=>`<button type="button">${esc(n)}</button>`).join('');search.oninput();search.focus()
  box.onclick=e=>{if(e.target.matches('button')){instance?.insert(e.target.textContent+'(');dismiss()}}
  box.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();dismiss();instance?.focus()}if(e.key==='Enter'&&e.target===search){e.preventDefault();box.querySelector('button')?.click()}}
 }
 await load()
}
const previewCache=new Map,sourceIds=new WeakMap
let cacheHit=false,sourceCounter=0
async function previewResult(rev){
 runtime.cancel();cacheHit=false
 const request=requestFor(q,step),sources=project.sources
 let key
 try{
  const {dependencies:paths,inputs}=engine.evaluate({...request,inspect:true},hostFor(sources))
  const code=request.queries.filter(x=>paths.includes(x.name))
  const snapshots=inputs.some(name=>['Quoin.Source','Quion.Source','File.Contents','Web.Contents','Excel.CurrentWorkbook'].includes(name))?sources:[]
  if(!inputs.includes('DateTime.LocalNow'))key=JSON.stringify([request.active,request.step,request.culture,code,snapshots.map(x=>{if(!sourceIds.has(x))sourceIds.set(x,++sourceCounter);return sourceIds.get(x)})])
 }catch{}
 if(key&&previewCache.has(key)){cacheHit=true;return previewCache.get(key)}
 const result=await runtime.request(project.name,rev,{...request,sources})
 if(key&&rev===revision&&result.grid.r.length*Math.max(1,result.grid.c.length)<=30000&&!result.nested.length){if(previewCache.size>=8)previewCache.delete(previewCache.keys().next().value);previewCache.set(key,result)}
 return result
}
