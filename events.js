function selectGrid(el,e){let i=+el.dataset.col,k=grid.c[i],x=$('#grid').scrollLeft;if(e.shiftKey)sel=grid.c.slice(Math.min(i,active),Math.max(i,active)+1);else if(e.ctrlKey||e.metaKey){sel=sel.includes(k)&&sel.length>1?sel.filter(x=>x!==k):unique([...sel,k]);i=grid.c.indexOf(sel.at(-1))}else if(e.type!=='contextmenu'||!sel.includes(k))sel=[k];active=i;cellRow=+(el.closest('tr').dataset.r||0);if(view['Column Profile'])draw();else{all('[data-col]').forEach(n=>n.classList.toggle('sel',sel.includes(grid.c[n.dataset.col])));$('.focus')?.classList.remove('focus');if(el.tagName==='TD')el.classList.add('focus')}$('#grid').scrollLeft=x}
$('#grid').addEventListener('keydown',e=>{
 if(e.target!==$('#grid')||!grid?.r.length||!grid.c.length)return
 const mod=e.ctrlKey||e.metaKey
 if(mod&&e.key.toLowerCase()==='c'){e.preventDefault();return act('Copy Cell')}
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key))return
 e.preventDefault()
 const el=$('#grid'),page=Math.max(1,Math.floor((el.clientHeight-42)/30))
 const dx={ArrowLeft:-1,ArrowRight:1},dy={ArrowUp:-1,ArrowDown:1,PageUp:-page,PageDown:page}
 const i=e.key==='Home'?0:e.key==='End'?grid.c.length-1:Math.max(0,Math.min(grid.c.length-1,active+(dx[e.key]||0)))
 const r=mod&&e.key==='Home'?0:mod&&e.key==='End'?grid.r.length-1:Math.max(0,Math.min(grid.r.length-1,cellRow+(dy[e.key]||0)))
 if(r*30<el.scrollTop)el.scrollTop=r*30
 if((r+1)*30>el.scrollTop+page*30)el.scrollTop=(r+1-page)*30
 if(columnLeft[i]<el.scrollLeft||columnLeft[i+1]>el.scrollLeft+el.clientWidth-47)el.scrollLeft=Math.max(0,columnLeft[i+1]-el.clientWidth+47)
 rows();const cell=$(`tr[data-r="${r}"] td[data-col="${i}"]`)
 if(cell){selectGrid(cell,{shiftKey:e.shiftKey});cell.scrollIntoView({block:'nearest',inline:'nearest'})}
})
function chooseStep(i){step=i;$('#grid').scrollTop=0;render()}
document.addEventListener('click',e=>{let el=e.target;if(el.closest('#menu')||!q)return;menu.hidden=true;let b=el.closest('[data-a]'),a=b?.dataset.a,insert=el.closest('[data-insert]'),queryRow=el.closest('[data-query]'),stepRow=el.closest('[data-step]'),head=el.closest('[data-col]'),group=el.closest('[data-group]');try{
 if(insert){let t=$('article textarea');t.setRangeText(insert.dataset.insert,t.selectionStart,t.selectionEnd,'end');t.focus();return}
 if(dialog.open&&a)dialog.close()
 if(group){let g=group.dataset.group;hiddenGroups.has(g)?hiddenGroups.delete(g):hiddenGroups.add(g);return queries()}
 let anchor=b?.getBoundingClientRect();if(queryRow){if(+queryRow.dataset.query!==project.index)openQuery(+queryRow.dataset.query);if(small&&!a){view['Queries Pane']=false;queries()}}
 if(stepRow&&+stepRow.dataset.step!==step)chooseStep(+stepRow.dataset.step)
 if(head&&!el.closest('.resize'))selectGrid(head,e)
 if(a)act(a,anchor)
 }catch(err){notify(err.message)}})
document.addEventListener('contextmenu',e=>{let el=e.target,r=el.closest('[data-query]'),s=el.closest('[data-step]'),h=el.closest('[data-col]'),point={left:e.clientX,bottom:e.clientY};if(!r&&!s&&!h)return;e.preventDefault();if(r){openQuery(+r.dataset.query);return act('Query Menu',point)}if(s){chooseStep(+s.dataset.step);return popup(['Edit Step','Rename Step','Insert Step','Move Up','Move Down','Delete Step','Delete Until End','Diagnose Step'],point)}selectGrid(h,e);popup(h.tagName==='TH'?['Copy Column','Rename Column','Data Type','Duplicate Column','Remove Selected Columns','Remove Other Columns','-','Replace Values','Fill','Split Column','Group By','Move Column','Unpivot Columns','Expand']:['Copy Cell','Drill Down','Replace Values','Keep Value','Exclude Value'],point)})
document.addEventListener('dblclick',e=>{if(e.target.closest('th[data-col]')&&!e.target.closest('button'))act('Rename Column');if(e.target.closest('td[data-col]')){let v=grid.r[cellRow][col()];modal(col(),'<pre>'+esc(v&&typeof v==='object'?JSON.stringify(v,null,2):display(v))+'</pre>')}})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.hidden=true;if(dialog.open||!q||e.target.matches('textarea,input,select'))return;if((e.ctrlKey||e.metaKey)&&['z','y','s'].includes(e.key.toLowerCase())){e.preventDefault();act(({z:e.shiftKey?'Redo':'Undo',y:'Redo',s:'Download Project'})[e.key.toLowerCase()])}})
$('#grid').onpointerdown=e=>{if(!e.target.matches('.resize'))return;e.preventDefault();let th=e.target.closest('th'),i=+th.dataset.col,x=e.clientX,w=th.offsetWidth;document.onpointermove=ev=>{widths[q.name+'|'+grid.c[i]]=Math.max(105,w+ev.clientX-x);draw()};document.onpointerup=()=>{document.onpointermove=document.onpointerup=null}}
$('#queries').ondragstart=e=>{let n=e.target.closest('[data-query]');if(n)e.dataTransfer.setData('text/quoin',n.dataset.query)}
$('#queries').ondragover=e=>e.preventDefault()
$('#queries').ondrop=e=>{e.preventDefault();let n=e.dataTransfer.getData('text/quoin'),g=e.target.closest('[data-group]'),target=e.target.closest('[data-query]');if(n===''||(!g&&!target))return;checkpoint();let qs=project.queries,item=qs[n];item.group=g?g.dataset.group:qs[target.dataset.query].group;if(target){qs.splice(+n,1);qs.splice(+target.dataset.query,0,item)}project.index=qs.indexOf(q);render(true)}
window.addEventListener('resize',()=>{menu.hidden=true;if(small!==(innerWidth<=960)){small=!small;view['Queries Pane']=view['Query Settings']=!small;if(q)render()}startRow=-1;rows()})
window.addEventListener('error',e=>notify(e.message))
async function runChecks(){
 let results=[],test=(name,fn)=>{try{if(!fn())fail('Unexpected result');results.push('✓ '+name)}catch(e){results.push('Failed: '+name+' · '+e.message)}},calc=code=>evaluate({steps:steps(code)}),data='#table({"Product", "Amount"}, {{"A", 12}, {"B", 6}, {"A", 3}})'
 test('Row filter and calculation',()=>calc(`let Source = ${data}, #"Kept Rows" = Table.SelectRows(Source, each [Amount] > 5), Added = Table.AddColumn(#"Kept Rows", "Tax", each [Amount] * 2) in Added`).col('Tax').join(',')==='24,12')
 test('Group and aggregate',()=>calc(`Table.Group(${data}, {"Product"}, {{"Total", each List.Sum([Amount])}})`).col('Total').join(',')==='15,6')
 test('Nested joins',()=>calc(`Table.NestedJoin(${data}, {"Product"}, ${data}, {"Product"}, "Matches", JoinKind.LeftOuter)`).r[0].Matches.r.length===2)
 test('Functions, lists and ranges',()=>calc('let Double = (n as number) => n * 2 in List.Sum(List.Transform({1..5}, Double))')===30)
 test('Error recovery',()=>calc('try Number.FromText("unknown") otherwise 7')===7)
 test('XLSX write and read',()=>{let wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet([['Item','Value'],['Été',12.75]]);XLSX.utils.book_append_sheet(wb,ws,'Check');let bytes=XLSX.write(wb,{type:'array',bookType:'xlsx'}),r=XLSX.read(bytes).Sheets.Check;return r.A2.v==='Été'&&r.B2.v===12.75})
 for(let x of project.queries)test('Final step · '+x.name,()=>{evaluate(x);return true})
 const fixture='let\n // keep this\n Source = #table({"Region", "Amount"}, {{"N", "5"}, {"N", "7"}, {"S", "1"}}),\n Typed = Table.TransformColumnTypes(Source, {{"Amount", type number}}),\n #"By region" = Table.Group(Typed, {"Region"}, {{"Total", each List.Sum([Amount])}})\nin #"By region"'
 test('Forward step reference',()=>evaluate({steps:steps('let A = B + 1, B = 3 in B')},0)===4)
 test('Optional parameter and default',()=>calc('let f = (optional n as nullable number) as number => n ?? 8 in f()')===8)
 test('Typed function rejects text',()=>calc('let f = (a as number) => a in try f("x") otherwise 42')===42)
 test('Null logic',()=>calc('null and false')===false&&calc('null or false')===null)
 test('Missing optional field',()=>calc('[Order ID = 3][Missing]? ?? 4')===4)
 test('Structured try',()=>calc('(try error "bad")[HasError]')===true)
 test('Recursion',()=>calc('let f = (n) => if n = 0 then 1 else n * @f(n - 1) in f(5)')===120)
 test('Expand records',()=>calc('Table.ExpandRecordColumn(#table({"A"}, {{[B = 7]}}), "A", {"B"})').r[0].B===7)
 test('Section enumeration',()=>parseSections('section Test; shared X = "a;b"; shared #"Two Words" = X;', 'check.pq')[1].name==='Two Words')
 test('CSV across chunks',()=>{const p=delimitedParser(',');for(const ch of 'a,b\r\n"A""B","é\nx"')p.write(ch);const rows=p.finish();return rows.length===2&&rows[1][0]==='A"B'&&rows[1][1]==='é\nx'})
 test('CSV formula guard',()=>safeCell('=1+2','CSV')==="'=1+2")
 test('Source template round trip',()=>script(steps(fixture))===fixture)
 test('Unused error stays lazy',()=>calc('let Unused = error "bad", Good = 3 in Good')===3)
 test('Unknown call refused before try',()=>{try{calc('try Unknown.Call() otherwise 1')}catch(e){return /Unsupported or unknown/.test(e.message)}})
 try{
  const rt=new runtime.constructor('worker.js'),query={name:'Fixture',steps:steps(fixture)}
  const {grid:g}=await rt.request('test',1,{queries:[{name:'Fixture',code:script(query.steps)}],active:'Fixture',sources:[]})
  test('Worker · source → type → group',()=>g.r.length===2&&g.r.find(r=>r.Region==='N').Total===12&&g.r.find(r=>r.Region==='S').Total===1)
 }catch(e){results.push('Failed: worker · '+e.message)}
 modal('Engine checks','Local evaluation and in-memory workbook round trip.<pre>'+esc(results.join('\n'))+'</pre>')
}
boot().catch(e=>notify(e.message))
