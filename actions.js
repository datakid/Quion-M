const dialog=$('dialog'),menu=$('#menu'),input=(label,v='',name='v',kind='text')=>`<label>${esc(label)}<input name="${name}" type="${kind}" value="${esc(v)}" ${kind==='number'?'step="any"':''}></label>`,area=(label,v='',name='code')=>`<label>${esc(label)}<textarea spellcheck="false" name="${name}">${esc(v)}</textarea></label>`,select=(label,items,name='v',v)=>`<label>${esc(label)}<select name="${name}">${items.map(k=>`<option ${v===k?'selected':''}>${esc(k)}</option>`).join('')}</select></label>`,checks=(l,d=[],name='keys')=>`<div class="list">${l.map(k=>`<label class="option"><input type="checkbox" name="${name}" value="${esc(k)}" ${d.includes(k)?'checked':''}>${esc(k)}</label>`).join('')}</div>`,chips=l=>'<div class="chips">'+l.map(k=>`<button type="button" data-insert="${esc(k)}">${esc(k)}</button>`).join('')+'</div>'
function notify(s){clearTimeout(timer);$('#toast').textContent=s;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,4200)}

function modal(title,html,fn,label='OK',wide=false){dialog.classList.toggle('wide',wide);$('h2').textContent=title;$('article').onchange=null;$('article').innerHTML=html;$('#warning').textContent='';$('#buttons').innerHTML=(fn?'<button type="button" id="cancel">Cancel</button>':'')+`<button class="primary">${fn?label:'Close'}</button>`;if(fn)$('#cancel').onclick=()=>dialog.close();modalAction=fn;dialog.showModal();$('article').scrollTop=0}
$('form').onsubmit=e=>{e.preventDefault();try{let fn=modalAction;fn?.(new FormData(e.target));if(fn===modalAction)dialog.close()}catch(err){$('#warning').textContent=err.message}}
const ask=(a,s,fn)=>modal(a,esc(s),fn),single=(a,label,v,fn,kind)=>modal(a,input(label,v,'v',kind),d=>fn(d.get('v'))),required=x=>String(x).trim()||fail('A value is required'),count=x=>Number.isInteger(+x)&&+x>=0?+x:fail('Use a non-negative whole number'),auto=s=>s==='null'?null:s==='true'||s==='false'?s==='true':s.trim()!==''&&Number.isFinite(+s)?+s:s
function uses(code,...names){return engine.references(parse(code)).filter(t=>names.includes(t.name)).length}
function keepsMeaning(before,after,old,next){if(old!==next&&uses(after,next)!==uses(before,old,next))fail(id(next)+' is already a name inside a later step, so this would change its result. Rename that inner name first.')}
function rewrite(code,old,next){const targets=engine.references(parse(code)).filter(t=>t.name===old),original=code;for(const t of targets.reverse())code=code.slice(0,t.at)+id(next)+code.slice(t.end);if(targets.length)keepsMeaning(original,code,old,next);return code}
function renameQuery(name,description=q.description){name=name.trim();if(!name||project.queries.some(v=>v!==q&&v.name===name)){settings();fail('Enter a unique query name')}const changes=[]
 if(name!==q.name){
  if(own(hostFor([]).bindings,name))fail('Name conflicts with a library symbol')
  for(const x of project.queries){let code=script(x.steps),refs
   try{refs=engine.references(parse(code))}catch{if(engine.tokens(code).some(t=>[id(q.name),'#'+str(q.name)].includes(t.v)))fail('Resolve draft in '+x.name+' before renaming');continue}
   const targets=refs.filter(t=>t.name===q.name);if(!targets.length)continue
   for(const t of targets.reverse())code=code.slice(0,t.at)+id(name)+code.slice(t.end)
   if(engine.references(parse(code)).filter(t=>t.name===name).length!==targets.length+refs.filter(t=>t.name===name).length)fail('Local name conflict in '+x.name)
   changes.push([x,steps(code)])
  }
  if(changes.length&&!confirm('Update references in '+changes.map(([x])=>x.name).join(', ')+'?'))return settings()
 }
 checkpoint();for(const [x,ss] of changes)x.steps=ss;q.name=name;q.description=description;render(true)}
function applySteps(ss,n=ss.length-1){if(unique(ss.map(s=>s.k)).length!==ss.length)fail('Step names must be unique');checkpoint();q.steps=ss;step=n;render(true)}
function add(k,code){let ss=structuredClone(q.steps),prev=ss[step].k;k=fresh(k,ss.map(s=>s.k));if(ss[step+1])ss[step+1].code=rewrite(ss[step+1].code,prev,k);ss.splice(step+1,0,{k,code});applySteps(ss,step+1)}
function replaceCode(s){let ss=structuredClone(q.steps);ss[step].code=required(s.replace(/^\s*=\s*/,''));applySteps(ss,step)}
function filterPanel(){let k=col(),values=[...new Map(grid.col(k).map(x=>[JSON.stringify(x),x])).values()].sort(compare),set=new Set(values),limit=150;modal('Filter · '+k,`<div class="chips">${btn('Ascending','Sort ascending')}${btn('Descending','Sort descending')}${btn('Condition','Filter by condition')}</div><br>${input('Search values','','search')}<label class="option"><input id="all" type="checkbox" checked>Select all</label><label class="option"><input id="empty" type="checkbox">Remove empty</label><hr><div class="list" id="values"></div><button type="button" id="more">Load more</button>`,()=>{let list=filtered().filter(v=>set.has(v));if(list.length===values.length)return;let pred=$('#empty').checked&&!$('[name=search]').value&&list.length===filtered().length?`${field(k)} <> null and ${field(k)} <> ""`:`List.Contains(${lit(list)}, ${field(k)})`;add('Filtered Rows',`Table.SelectRows(${id(q.steps[step].k)}, each ${pred})`)})
 let filtered=()=>values.filter(v=>(!$('#empty').checked||v!=null&&v!=='')&&display(v).toLowerCase().includes($('[name=search]').value.toLowerCase())),update=()=>{let a=filtered();$('#all').checked=a.every(v=>set.has(v));$('#values').innerHTML=a.slice(0,limit).map((v,i)=>`<label class="option"><input type="checkbox" data-val="${i}" ${set.has(v)?'checked':''}>${esc(display(v)||'(blank)')}</label>`).join('');$('#more').hidden=limit>=a.length};$('#more').onclick=()=>{limit+=150;update()};$('#empty').onchange=$('[name=search]').oninput=update;$('#all').onchange=e=>{filtered().forEach(x=>e.target.checked?set.add(x):set.delete(x));update()};$('#values').onchange=e=>{let x=filtered()[e.target.dataset.val];e.target.checked?set.add(x):set.delete(x);$('#all').checked=filtered().every(v=>set.has(v))};update()}
const operators=['=','<>','>','>=','<','<=','Contains','StartsWith','EndsWith'],condition=(k,op,x)=>operators.indexOf(op)<6?`${field(k)} ${op} ${x}`:`Text.${op}(${field(k)}, ${x})`,literal=(k,x)=>x==='null'?'null':type(k)==='text'?str(x):['date','datetime'].includes(type(k))?lit(date(x)):lit(auto(x))
function combine(a){let others=project.queries.filter(x=>x!==q).map(x=>x.name),start=a.endsWith('New')?id(q.name):id(q.steps[step].k),done=code=>{if(!a.endsWith('New'))return add(a,code);let ss=[{k:'Source',code}];evaluate({steps:ss});checkpoint();query(a.split(' ')[0],ss);openQuery(project.index)};if(!others.length)fail('Import or create another query first');if(a.startsWith('Append'))return modal(a,checks(others,[others[0]]),d=>{let ns=d.getAll('keys');if(!ns.length)fail('Select at least one query');done(`Table.Combine({${[start,...ns.map(id)].join(', ')}})`)})
 modal(a,select('Primary column',grid.c,'left',col())+select('Secondary query',others,'other')+'<div id="secondary"></div>'+select('Join kind',['LeftOuter','Inner','RightOuter','FullOuter','LeftAnti','RightAnti'],'kind')+input('Nested table column','Joined','name'),d=>done(`Table.NestedJoin(${start}, {${str(d.get('left'))}}, ${id(d.get('other'))}, {${str(d.get('right'))}}, ${str(required(d.get('name')))}, JoinKind.${d.get('kind')})`));let change=()=>{let a=evaluate(project.queries.find(x=>x.name===$('[name=other]').value));$('#secondary').innerHTML=select('Secondary column',a.c,'right',col())};$('[name=other]').onchange=change;change()}

function act(a,el){let k=col(),p=id(q.steps[step].k),c=grid.c,f=field(k),v=grid.r[cellRow]?.[k],ss=structuredClone(q.steps),names=project.queries.map(x=>x.name),other=names.filter(n=>n!==q.name),t=(name,fn,args='')=>add(name,`Table.${fn}(${p}${args?', '+args:''})`),addCol=(n,expr)=>t('Added '+n,'AddColumn',`${str(required(n))}, each ${expr}`),run=expr=>tab==='Add Column'?addCol(fresh(k+' '+a,c),expr.replace(/(^|[ (])_(?=[ ),]|$)/,(_,start)=>start+f)):t('Transformed '+a,'TransformColumns',`{{${str(k)}, each ${expr}}}`),numAsk=fn=>single(a,'Value',1,x=>fn(num(x)),'number'),newQ=(n,s)=>{checkpoint();query(n,s);openQuery(project.index)},choose=(label,items,fn,initial)=>modal(a,select(label,items,'v',initial),d=>fn(d.get('v')))
 if(tabNames.includes(a)&&a!=='File'){$('#ribbon').scrollLeft=0;tab=a;fold=false;return ribbon()}
 if(own(menus,a))return popup(menus[a],el)
 if(['Formula Bar','Query Settings','Queries Pane','Column Quality','Column Distribution','Column Profile','Monospaced','Whitespace','Table View','Top 1000 Rows','Entire Dataset'].includes(a)){if(a==='Table View')view['Column Profile']=false;else if(a.includes('Dataset')||a==='Top 1000 Rows')view.entire=a==='Entire Dataset';else view[a]=!view[a];return render()}
 if(['Import Workbook','JSON File','Text / CSV','Open Project','Import M','Combine Files'].includes(a))return pick(a)
 if(['Excel Workbook','All Queries','CSV','Export M','Download Project'].includes(a))return exportData(a)
 if(menus['Data Type'].includes(a)){let type=['any','text','Int64.Type','number','date','datetime','logical'][menus['Data Type'].indexOf(a)];return t('Changed Type','TransformColumnTypes','{'+sel.map(n=>`{${str(n)}, ${typ(type)}}`).join(', ')+'}')}
 if(menus.Statistics.includes(a))return add(a,a==='Distinct Count'?`List.Count(List.Distinct(${p}${f}))`:`List.${a}(${p}${f})`)
 if(menus['Move Column'].includes(a)){let columns=c.slice();columns.splice(active,1);columns.splice(a==='To Beginning'?0:a==='To End'?c.length:Math.max(0,active+(a==='Move Left'?-1:1)),0,k);return t('Reordered Columns','ReorderColumns',lit(columns))}
 if([...menus.Format,...menus.Extract].includes(a)){if(a.startsWith('Add '))return single(a,'Text','',x=>run(a==='Add Prefix'?str(x)+' & _':'_ & '+str(x)));if(a.includes('Delimiter'))return single(a,'Delimiter','-',x=>run(`Text.${a}(_, ${str(required(x))})`));if(a==='Middle')return modal(a,input('Start position',0,'i','number')+input('Length',3,'n','number'),d=>run(`Text.Middle(_, ${count(d.get('i'))}, ${count(d.get('n'))})`));if(['Start','End'].includes(a))return numAsk(n=>run(`Text.${a}(_, ${n})`));return run(`Text.${a}(_)`)}
 if([...menus.Standard,...menus.Scientific].includes(a)){let sym={Add:'+',Subtract:'-',Multiply:'*',Divide:'/'}[a];if(sym||['Power','Mod','Round'].includes(a))return numAsk(n=>run(sym?`_ ${sym} ${n}`:`Number.${a}(_, ${n})`));return run(`Number.${a}(_)`)}
 if(menus.Date.includes(a))return a==='AddDays'?numAsk(n=>run(`Date.AddDays(_, ${n})`)):run(`Date.${a}(_)`)
 switch(a){
 case 'Toggle Ribbon':fold=!fold;return ribbon()
 case 'Rename Project':return single(a,'Project name',project.name,n=>{checkpoint();project.name=required(n);render(true)})
 case 'New Project':return modal(a,input('Project name','Untitled Project')+'Download a copy first to keep your current workspace.',d=>{let name=required(d.get('v'));checkpoint();project={name,queries:[],sources:[],groups:[],index:0};query('Query',[{k:'Source',code:'#table({}, {})'}]);openQuery(0)})
 case 'Undo':case 'Redo':{let [from,to]=a==='Undo'?[undo,redo]:[redo,undo];if(from.length){to.push(project);project=from.pop();openQuery(project.index)}return}
 case 'Refresh Preview':previewCache.clear();return render()
 case 'Export Section':return exportSection()
 case 'Inspect Workbook Queries':return inspectWorkbook()
 case 'Commands':return commands()
 case 'Cancel Run':return runtime.cancel()
 case 'Theme':document.body.classList.toggle('ink');topbar();try{localStorage.setItem('quoin-m-theme',document.body.className)}catch{}return
 case 'Browse Large CSV':return browseLarge()
 case 'Query Inventory':return inventory()
 case 'Source Map':return sourceMap()
 case 'Download Source ZIP':return import('./source.js').then(m=>m.bundle(notify)).catch(e=>notify(e.message))
 case 'Step Diff':return diffStep()
 case 'Recent Sources':case 'Data Sources':{let list=project.sources.map(s=>s.id+' · '+s.file);if(!list.length)return notify('No imported sources');return popup(list,el,item=>{let key=project.sources[list.indexOf(item)].id;newQ(key,[{k:'Source',code:`Excel.CurrentWorkbook(){[Name=${str(key)}]}[Content]`}])})}
 case 'Enter Data':return modal(a,input('Query name','Table','name')+area('Paste tab-separated or CSV data with column headers'),d=>{let book=XLSX.read(required(d.get('code')),{type:'string',cellDates:true}),m=matrix(XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]],{header:1,defval:null}));checkpoint();source(required(d.get('name')),m.c,m.r);openQuery(project.index)},'Create')
 case 'Blank Query':newQ('Query',[{k:'Source',code:'#table({}, {})'}]);return editor()
 case 'Manage Parameters':{let ps=project.queries.filter(v=>v.parameter);return popup(['New Parameter',...ps.map(x=>x.name)],el,item=>{let par=ps.find(x=>x.name===item);modal(item,(par?'':input('Name','Parameter','name'))+input('M value',par?.steps[0].code||'"West"'),d=>{let code=required(d.get('v'));parse(code);checkpoint();let x=par||query(required(d.get('name')),[]);x.parameter=true;x.steps=[{k:'Value',code}];openQuery(project.index)})})}
 case 'Query Menu':return popup(['Query Properties','Rename Query','Duplicate','Reference','Delete Query','-','New Group','Move to Group','-','Merge Queries','Append Queries','Advanced Editor'],el)
 case 'Query Properties':return modal(a,input('Name',q.name)+area('Description',q.description),d=>renameQuery(d.get('v'),d.get('code')))
 case 'Rename Query':return single(a,'Name',q.name,n=>renameQuery(n))
 case 'Duplicate':return newQ(q.name,ss)
 case 'Reference':return newQ(q.name,[{k:'Source',code:id(q.name)}])
 case 'Delete Query':return ask(a,'Delete '+q.name+'?',()=>{checkpoint();project.queries.splice(project.index,1);if(!project.queries.length)query('Query',[{k:'Source',code:'#table({}, {})'}]);openQuery(0)})
 case 'New Group':return single(a,'Group name','',n=>{checkpoint();q.group=fresh(required(n),project.groups);project.groups.push(q.group);render(true)})
 case 'Move to Group':return choose('Group',['Other Queries',...project.groups],g=>{checkpoint();q.group=g==='Other Queries'?'':g;render(true)})
 case 'Properties':props=!props;return settings()
 case 'Applied Steps':applied=!applied;return settings()
 case 'Edit Step':return modal(a,area(q.steps[step].k,q.steps[step].code),d=>replaceCode(d.get('code')),'Apply',true)
 case 'Rename Step':return single(a,'Step name',ss[step].k,x=>{x=required(x);if(ss.some((s,i)=>i!==step&&s.k===x))fail('Step already exists');let code=script(ss);const tree=parse(code),changes=[];if(tree.k!=='let'||ss[0].raw)fail('Rename this binding in Advanced Editor');for(const node of [...tree.items.map(b=>b.value),tree.body])for(const ref of engine.references(node)){if(ref.name===x)fail('Would shadow an existing reference');if(ref.name===ss[step].k)changes.push(ref)}changes.push(tree.items[step].token);for(const t of changes.sort((a,b)=>b.at-a.at))code=code.slice(0,t.at)+id(x)+code.slice(t.end);const updated=steps(code);if(updated[0].raw)fail('Invalid step name');updated.forEach((s,i)=>keepsMeaning(ss[i].code,s.code,ss[step].k,x));applySteps(updated,step)})
 case 'Delete Step':case 'Delete Until End':if(!step)fail('Edit the source instead');return ask(a,'Remove '+ss[step].k+(a==='Delete Step'?'?':' and all following steps?'),()=>{let old=ss[step].k;ss.splice(step,a==='Delete Step'?1:ss.length);for(let s of ss.slice(step))s.code=rewrite(s.code,old,ss[step-1].k);applySteps(ss,step-1)})
 case 'Move Up':case 'Move Down':{let i=a==='Move Up'?step-1:step;if(i<1||i>=last())fail('Cannot move past the source or the final step');let prev=ss[i-1],one=ss[i],two=ss[i+1],next=ss[i+2];two.code=rewrite(two.code,one.k,prev.k);one.code=rewrite(one.code,prev.k,two.k);if(next)next.code=rewrite(next.code,two.k,one.k);ss.splice(i,2,two,one);evaluate({...q,steps:ss});return applySteps(ss,a==='Move Up'?step-1:step+1)}
 case 'Insert Step':add('Custom',p);$('.code textarea').select();return
 case 'Expand Formula':return $('#formula').classList.toggle('expanded')
 case 'Cancel Edit':return formula()
 case 'Apply Formula':return replaceCode($('.code textarea').value)
 case 'Advanced Editor':return editor()
 case 'Table Menu':return popup(['Copy Table','Use First Row as Headers','Transpose','Reverse Rows','Count Rows'],el)
 case 'Copy Table':case 'Copy Cell':case 'Copy Column':return navigator.clipboard.writeText(a==='Copy Table'?[c,...lib['Table.ToRows'](grid)].map(row=>row.map(display).join('\t')).join('\n'):a==='Copy Column'?grid.col(k).map(display).join('\n'):display(v)).then(()=>notify('Copied')).catch(()=>notify('Clipboard unavailable'))
 case 'Drill Down':return add(a,`${p}{${cellRow}}${f}`)
 case 'Keep Value':case 'Exclude Value':return t('Filtered Rows','SelectRows',`each ${f} ${a==='Keep Value'?'=':'<>'} ${lit(v)}`)
 case 'Filter':return filterPanel()
 case 'Condition':return modal('Filter by condition',select('Column',c,'column',k)+select('Operator',operators,'op')+input('Value'),d=>{let n=d.get('column');t('Filtered Rows','SelectRows','each '+condition(n,d.get('op'),literal(n,d.get('v'))))})
 case 'Ascending':case 'Descending':return t('Sorted Rows','Sort',`{{${str(k)}, Order.${a}}}`)
 case 'Choose Columns':return modal(a,checks(c,c),d=>{let cs=d.getAll('keys');if(!cs.length)fail('Select a column');t('Kept Columns','SelectColumns',lit(cs))})
 case 'Go to Column':return choose('Column',c,n=>{active=c.indexOf(n);sel=[n];draw();$('th.sel').scrollIntoView({inline:'center',block:'nearest'})})
 case 'Remove Selected Columns':return t('Removed Columns','RemoveColumns',lit(sel))
 case 'Remove Other Columns':return t('Kept Columns','SelectColumns',lit(sel))
 case 'Rename Column':return single(a,'New name',k,n=>t('Renamed Columns','RenameColumns',lit([[k,required(n)]])))
 case 'Duplicate Column':return t('Duplicated Column','DuplicateColumn',str(k)+', '+str(fresh(k+' Copy',c)))
 case 'Keep Top Rows':case 'Keep Bottom Rows':case 'Remove Top Rows':case 'Remove Bottom Rows':return numAsk(n=>t(a,({'Keep Top Rows':'FirstN','Keep Bottom Rows':'LastN','Remove Top Rows':'Skip','Remove Bottom Rows':'RemoveLastN'})[a],String(count(n))))
 case 'Keep Range of Rows':return modal(a,input('First row',1,'start','number')+input('Number of rows',10,'n','number'),d=>t(a,'Range',`${count(d.get('start')-1)}, ${count(d.get('n'))}`))
 case 'Remove Duplicates':return t('Removed Duplicates','Distinct',lit(sel))
 case 'Remove Blank Rows':return t('Removed Blank Rows','SelectRows','each List.NonNullCount(List.Select(Record.FieldValues(_), each _ <> "")) > 0')
 case 'Locale':return choose('Locale for dates and numbers',globalThis.quoinModel.cultures,culture=>{checkpoint();project.culture=culture;render(true)},project.culture??'en-US')
 case 'Remove Errors':return t('Removed Errors','RemoveRowsWithErrors',lit(sel))
 case 'Keep Errors':return t('Kept Errors','SelectRowsWithErrors',lit(sel))
 case 'Replace Errors':return modal(a,input('Replace errors with','','v'),d=>t('Replaced Errors','ReplaceErrorValues',`{${sel.map(x=>`{${str(x)}, ${literal(x,d.get('v')===''?'null':d.get('v'))}}`).join(', ')}}`))
 case 'Replace Values':return modal(a,input('Value to find','','old')+input('Replace with')+select('Match',['Entire cell','Part of text'],'match'),d=>t('Replaced Value','ReplaceValue',`${literal(k,d.get('old'))}, ${literal(k,d.get('v'))}, Replacer.${d.get('match')==='Entire cell'?'ReplaceValue':'ReplaceText'}, ${lit(sel)}`))
 case 'Fill Down':case 'Fill Up':return t(a,a.replace(' ',''),lit(sel))
 case 'Use First Row as Headers':return t('Promoted Headers','PromoteHeaders')
 case 'Use Headers as First Row':return t('Demoted Headers','DemoteHeaders')
 case 'Transpose':case 'Reverse Rows':case 'Count Rows':return t(a,a==='Count Rows'?'RowCount':a.replace(' ',''))
 case 'Split Column':return single(a,'Delimiter',',',d=>{if(!d)fail('Enter a delimiter');let n=grid.col(k).reduce((m,x)=>Math.max(m,String(x??'').split(d).length),1);if(n>500)fail('Too many columns');t(a,'SplitColumn',`${str(k)}, Splitter.SplitTextByDelimiter(${str(d)}), ${lit(range(n,1).map(i=>k+'.'+i))}`)})
 case 'Group By':return modal(a,'Group by'+checks(c,sel)+input('New column name','Count','name')+select('Operation',['Count Rows','Sum','Average','Min','Max','Median','All Rows'],'op')+select('Column',c,'target'),d=>{let op=d.get('op');t('Grouped Rows','Group',`${lit(d.getAll('keys'))}, {{${str(required(d.get('name')))}, each ${op==='Count Rows'?'Table.RowCount(_)':op==='All Rows'?'_':`List.${op}(${field(d.get('target'))})`}}}`)})
 case 'Unpivot Selected Columns':case 'Unpivot Other Columns':return t(a,a.includes('Other')?'UnpivotOtherColumns':'Unpivot',lit(sel)+', "Attribute", "Value"')
 case 'Pivot Column':return modal(a,select('Values column',c.filter(x=>x!==k))+select('Aggregation',['Sum','Max','Min','Average','Count'],'op'),d=>t(a,'Pivot',`List.Distinct(${p}${f}), ${str(k)}, ${str(d.get('v'))}, List.${d.get('op')}`))
 case 'Append':case 'Append as New':case 'Merge':case 'Merge as New':return combine(a)
 case 'Expand':{let nested=grid.col(k).find(x=>x instanceof Tbl);if(!nested)fail('Choose a nested table column');return modal(a,checks(nested.c,nested.c),d=>{let keys=d.getAll('keys');t('Expanded '+k,'ExpandTableColumn',`${str(k)}, ${lit(keys)}, ${lit(keys.map(x=>k+'.'+x))}`)})}
 case 'From 0':case 'From 1':return t('Added Index','AddIndexColumn',str(fresh('Index',c))+', '+a.at(-1))
 case 'Custom Index':return modal(a,input('Name','Index')+input('Starting index',1,'i','number')+input('Increment',1,'n','number'),d=>t('Added Index','AddIndexColumn',`${str(required(d.get('v')))}, ${num(d.get('i'))}, ${num(d.get('n'))}`))
 case 'Custom Column':case 'Invoke Function':return modal(a,input('New column name',fresh('Custom',c))+area('M expression for each row',a==='Invoke Function'?(other.length?id(other[0]):'MyFunction')+'('+f+')':f)+chips(c.map(field))+chips([...names.map(id),'Text.Upper','Number.Round','Date.Year','List.Sum']),d=>addCol(d.get('v'),required(d.get('code'))),'Apply',true)
 case 'Conditional Column':return modal(a,input('New column name','Conditional','name')+select('If column',c,'col',k)+select('Operator',operators,'op')+input('Value')+input('Then','Yes','yes')+input('Else','No','no'),d=>{let n=d.get('col');addCol(d.get('name'),`if ${condition(n,d.get('op'),literal(n,d.get('v')))} then ${lit(auto(d.get('yes')))} else ${lit(auto(d.get('no')))}`)})
 case 'Run Checks':return runChecks()
 case 'Diagnose Step':if(runtime.pending)return notify('Wait for preview to finish');return modal(a,`${esc(q.name)} → ${esc(q.steps[step].k)}<p>${elapsed} ms · ${grid.r.length} rows · ${grid.c.length} columns</p><pre>${esc(error||script(ss.slice(0,step+1)))}</pre>`)
 case 'Query Dependencies':return dependencies()
 case 'M Functions':return modal(a,'Built-in functions and constants in this version:<pre>'+Object.keys(lib).concat('Excel.CurrentWorkbook','Excel.Workbook','File.Contents','Csv.Document','Quoin.Source').sort().join('\n')+'</pre>')
 case 'Shortcuts':return modal(a,'Ctrl / ⌘ + S · Download project<br>Ctrl / ⌘ + Z · Undo<br>Ctrl / ⌘ + Y · Redo<br>Ctrl / ⌘ + click · Select multiple columns<br>Enter · Apply formula<br>Shift + Enter · New line<br>Right-click queries, steps, headers and cells for more actions.')
 case 'Documentation':return modal(a,'Use New Source to import local data. Select a column, then apply a command. Click a step to preview its output. The formula bar changes that step; Advanced Editor replaces the entire query.<p>Quoin runs a subset of M. Use Help → M Functions for supported names. Excel.CurrentWorkbook and Quoin.Source read project snapshots. File.Contents matches an already imported filename and never accesses the filesystem. Web.Contents reads a downloaded copy you map to the address and never goes online. Export uses the final step. Download Project includes source data and scripts.</p><a href="https://learn.microsoft.com/powerquery-m/" rel="noopener" target="_blank">M language reference ↗</a>')
 case 'About Quoin':return modal(a,'Quoin · Local query editor<br>Independent browser implementation using SheetJS and Lucide. Not the Microsoft Power Query runtime. Your projects stay in this browser unless you export them.')
 }
}
