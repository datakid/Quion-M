const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;'),fmt=n=>n.toLocaleString('en-US'),display=x=>x==null?'null':x instanceof Uint8Array?'Binary · '+x.length+' B':x.$kind==='duration'?x.seconds+' s':x.$kind==='time'?[x.hour,x.minute,x.second].map(n=>String(n).padStart(2,'0')).join(':'):x.$kind==='datetimezone'&&x.local instanceof Date?x.local.toLocaleString()+' UTC'+(x.offset>=0?'+':'')+x.offset/60:x instanceof Date?(x.getHours()||x.getMinutes()||x.getSeconds()?x.toLocaleString('en-US'):x.toLocaleDateString('en-US')):x instanceof Tbl?'Table':Array.isArray(x)?'List':typeof x==='object'?'Record':typeof x==='function'?'Function':String(x),fresh=(s,a)=>{let k=s,j=2;while(a.includes(k))k=s+' '+j++;return k},infer=x=>x instanceof Date?(x.getHours()||x.getMinutes()||x.getSeconds()?'datetime':'date'):typeof x==='number'?Number.isInteger(x)?'Int64.Type':'number':typeof x==='boolean'?'logical':typeof x==='string'?'text':'any',typ=t=>['Int64.Type','Currency.Type'].includes(t)?t:'type '+t
let project={name:'Sales Analysis',queries:[],sources:[],groups:[],index:0},q,step,grid,value,sel=[],active=0,undo=[],redo=[],saved=false,db,loaded=false
const current=()=>project.queries[project.index],last=()=>q.steps.length-1
function source(name,c,r,group='',file='Entered data',sheet=name,headers=true){
 let key=fresh(name,project.sources.map(a=>a.id));project.sources.push({id:key,c,r,file,sheet,headers});let ss=[{k:'Source',code:`Excel.CurrentWorkbook(){[Name=${str(key)}]}[Content]`}],types=c.map((k,i)=>{let t='any';for(let row of r){if(row[i]==null)continue;let next=infer(row[i]);if(t==='any')t=next;else if(next!==t){if([next,t].every(n=>['number','Int64.Type'].includes(n)))t='number';else if([next,t].every(n=>['date','datetime'].includes(n)))t='datetime';else return [k,'any']}}return [k,t]});if(c.length)ss.push({k:'Changed Type',code:`Table.TransformColumnTypes(Source, {${types.map(([k,t])=>`{${str(k)}, ${typ(t)}}`).join(', ')}})`});return query(name,ss,group)
}
function query(name,steps,group=''){let a={name:fresh(name,project.queries.map(a=>a.name)),steps,group};project.queries.push(a);project.index=project.queries.length-1;return a}
function starter(){project.groups=['Sales Data','Reports'];let customers='Olivia Bennett,Ethan Carter,Sophia Mitchell,James Wilson,Ava Thompson,Noah Davis,Isabella Clark,Liam Anderson,Mia Rodriguez,Lucas Martin,Amelia Harris,Henry Taylor,Charlotte Lewis,Daniel Moore,Grace Kim,Jack Robinson,Emma Johnson,Leo Campbell,Ella White,Mason Scott,Aria Roberts,Logan Walker,Chloe Adams,Oliver Brown,Harper Foster,Alexander Lee'.split(','),regions=['West','East','Central','South'],products=['Laptop Stand','Office Chair','Notebook','USB-C Hub','Desk Lamp','Binder','Monitor','Bookshelf','Paper','Keyboard','Standing Desk','Pens'],cats=['Technology','Furniture','Office Supplies'],prices=[38.5,249,6.95,59.99,42,8.25,329,179.5,15,89,560,4.75];let rows=range(1248).map(i=>{let j=(i*7+Math.floor(i/9))%26,p=(i*5+Math.floor(i/5))%12,n=(i*7%9)+1;return ['SO-'+(10482-i),iso(new Date(2025,5,30-Math.floor(i/3))),customers[i<26?i:j],regions[(i<26?i:j)*3%4],cats[p%3],products[p],n,+(prices[p]*n).toFixed(2)]});let a=source('Orders',['Order ID','Order Date','Customer Name','Region','Category','Product','Quantity','Sales'],rows,'Sales Data','Sales.xlsx');a.steps[1].code=a.steps[1].code.replace('"Order Date", type text','"Order Date", type date');a.steps.splice(1,0,{k:'Removed Duplicates',code:'Table.Distinct(Source, {"Order ID"})'});a.steps[2].code=a.steps[2].code.replace('(Source','(#"Removed Duplicates"');a.steps.push({k:'Filtered Rows',code:'Table.SelectRows(#"Changed Type", each [Sales] > 0)'},{k:'Sorted Rows',code:'Table.Sort(#"Filtered Rows", {{"Order Date", Order.Descending}})'})
 source('Customers',['Customer Name','Region'],customers.map((x,i)=>[x,regions[i*3%4]]),'Sales Data','Sales.xlsx');source('Products',['Product','Category','Unit Price'],products.map((x,i)=>[x,cats[i%3],prices[i]]),'Sales Data','Sales.xlsx');source('Regions',['Region','Target'],regions.map((x,i)=>[x,200000+30000*i]),'Sales Data','Sales.xlsx');query('Sales Summary',[{k:'Source',code:'Orders'},{k:'Grouped Rows',code:'Table.Group(Source, {"Region"}, {{"Total Sales", each List.Sum([Sales])}, {"Orders", each Table.RowCount(_)}})'}],'Reports');project.index=0}
function checkpoint(){undo.push({...project,groups:project.groups.slice(),queries:structuredClone(project.queries),sources:project.sources.slice()});if(undo.length>20)undo.shift();redo=[]}
function save(){if(!db||!loaded)return;let tx=db.transaction('workspace','readwrite');tx.objectStore('workspace').put(project,'current');tx.oncomplete=()=>{saved=true;statusSave()};tx.onabort=()=>{saved=false;statusSave();notify('Local save failed. Download a project copy.') }}
function start(){let request=indexedDB.open('quion-v1',1);request.onupgradeneeded=()=>request.result.createObjectStore('workspace');request.onsuccess=()=>{db=request.result;let read=db.transaction('workspace').objectStore('workspace').get('current');read.onsuccess=()=>{if(read.result)project=read.result;else starter();loaded=true;openQuery(project.index)};read.onerror=()=>notify('Local project could not be read')};request.onerror=()=>{starter();openQuery(0);notify('Storage unavailable. Download a project copy to save.')}}
function download(data,name){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function exportData(mode){if(mode==='Download Project')return download(JSON.stringify(project,function(k,v){const d=this[k];return d instanceof Date?{$quoinDate:new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,-1)}:v}),project.name+'.quoin');if(mode==='Export M')return download(script(q.steps),q.name+'.m');exportTables(mode).catch(e=>notify(e.message))}
let exportRuntime
function sheetJob(message){
 return new Promise((resolve,reject)=>{
  const worker=new Worker('sheet-worker.js'),done=(error,result)=>{worker.terminate();error?reject(error):resolve(result)}
  worker.onmessage=e=>done(e.data.error&&new Error(e.data.error),e.data.result)
  worker.onerror=e=>done(new Error(e.message||'Spreadsheet worker failed'))
  worker.postMessage(message)
 })
}
const pause=()=>new Promise(resolve=>setTimeout(resolve))
async function exportTables(mode){
 const targets=mode==='All Queries'?project.queries.slice():[q],title=(mode==='All Queries'?project.name:q.name),tables=[]
 const {Runtime}=await import('./packages/kit-runtime/index.js')
 exportRuntime??=new Runtime('worker.js',{warm:true})
 notify('Preparing export…')
 const skipped=[]
 for(const query of targets){
  try{
   const {grid:t,nested}=await exportRuntime.request(project.name,0,{...requestFor(query),sources:project.sources},{budget:{ms:600000}})
   for(const [i,k] of nested)Object.setPrototypeOf(t.r[i][k],Tbl.prototype)
   if(mode==='All Queries'&&t.r.length===1&&t.c.length===1&&String(t.r[0][t.c[0]]).startsWith('[Binary] '))skipped.push(query.name+' (file)')
   else tables.push({name:query.name,t})
  }catch(e){
   if(mode!=='All Queries')throw e
   skipped.push(query.name+(e.message.startsWith('Function defined')?' (function)':': '+e.message.slice(0,80)))
  }
 }
 if(!tables.length)throw new Error('Nothing to export')
 const report=()=>{if(skipped.length)notify('Exported '+tables.length+'. Skipped '+skipped.join(', '))}
 if(mode==='CSV')return download('\ufeff'+await csvText(tables[0].t),title+'.csv')
 const names=[],sheets=[]
 for(const {name,t} of tables){
  const sheet=fresh(name.replace(/[\\/?*:\[\]]/g,'_').slice(0,27),names),rows=[t.c]
  names.push(sheet)
  for(let i=0;i<t.r.length;i++){rows.push(t.c.map(k=>sheetValue(t.r[i][k])));if(i%5000===4999)await pause()}
  sheets.push({name:sheet,rows})
 }
 download(await sheetJob({op:'write',sheets}),title+'.xlsx')
 report()
}
function sheetValue(v){
 if(v==null)return null
 if(typeof v==='function')return 'Function'
 if(v instanceof Date||typeof v!=='object')return v
 if(v.$kind==='time')return [v.hour,v.minute,Math.floor(v.second)].map(pad2).join(':')
 if(v.$kind==='duration'){const total=Math.abs(v.seconds),days=Math.floor(total/86400);return (v.seconds<0?'-':'')+(days?days+'.':'')+[Math.floor(total%86400/3600),Math.floor(total%3600/60),Math.floor(total%60)].map(pad2).join(':')}
 if(v.$kind==='datetimezone'&&v.local instanceof Date)return stamp(v.local)+(v.offset<0?'-':'+')+pad2(Math.floor(Math.abs(v.offset)/60))+':'+pad2(Math.abs(v.offset)%60)
 if(v instanceof Uint8Array)return 'Binary ('+v.length+' bytes)'
 return v instanceof Tbl?'Table':JSON.stringify(v)
}
function stamp(d){
 const day=String(d.getFullYear()).padStart(4,'0')+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())
 return d.getHours()||d.getMinutes()||d.getSeconds()?day+' '+[d.getHours(),d.getMinutes(),d.getSeconds()].map(pad2).join(':'):day
}
async function csvText(t){
 const cell=v=>{
  if(v instanceof Date)return stamp(v)
  v=sheetValue(v)
  if(v===null)return ''
  if(typeof v==='boolean')return v?'TRUE':'FALSE'
  if(typeof v==='number')return String(v)
  if(!/^\s*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?\s*$/.test(v))v=safeCell(v,'CSV')
  return /[",\r\n]|^\s|\s$/.test(v)?'"'+v.replaceAll('"','""')+'"':v
 }
 const lines=[t.c.map(cell).join(',')]
 for(let i=0;i<t.r.length;i++){lines.push(t.c.map(k=>cell(t.r[i][k])).join(','));if(i%5000===4999)await pause()}
 return lines.join('\r\n')+'\r\n'
}
function matrix(rows,headers=true){let n=rows.reduce((s,a)=>Math.max(s,a.length),0),c=[];if(!n)fail('No data found');for(let j=0;j<n;j++)c.push(fresh(String(headers?rows[0][j]??'Column'+(j+1):'Column'+(j+1)),c));return {c,r:rows.slice(+headers)}}
function pick(mode){let input=$('#file');input.value='';input.accept=mode==='Open Project'?'.quoin,.quion':mode==='Import M'?'.pq,.m,.txt':'.xlsx,.xlsm,.xls,.csv,.tsv,.json';input.multiple=mode==='Combine Files';input.onchange=async()=>{try{let files=[...input.files],f=files[0];if(!f)return;if(mode==='Open Project'){const zip=(await f.slice(0,2).text())==='PK';let p=zip?await openArchive(f):JSON.parse(await f.text(),(_,v)=>v&&typeof v==='object'&&Object.keys(v).length===1&&typeof(v.$quoinDate??v.$quionDate)==='string'?((t)=>t.includes('T')&&!isNaN(new Date(t))?new Date(t):date(t))(v.$quoinDate??v.$quionDate):v);if(!Array.isArray(p.queries)||!p.queries.length||!Array.isArray(p.groups)||!p.queries[p.index]||!Array.isArray(p.sources)||!p.queries.every(v=>typeof v.name==='string'&&Array.isArray(v.steps)&&v.steps.length&&v.steps.every(s=>typeof s.code==='string'&&typeof s.k==='string')))fail('Invalid project');return ask('Open Project','Replace the current workspace with this project?',()=>{checkpoint();project=p;openQuery(p.index||0)})}if(mode==='Import M')return await importM(f);let sheets=[];for(let file of files){if(/\.json$/i.test(file.name)){let a=table(JSON.parse(await file.text()));sheets.push({name:file.name,file:file.name,rows:[a.c,...lib['Table.ToRows'](a)]});continue}if(/\.(csv|tsv)$/i.test(file.name)){const rows=await readDelimited(file);sheets.push({name:file.name.replace(/\.[^.]+$/,''),file:file.name,rows});continue}const book=await sheetJob({op:'read',bytes:await file.arrayBuffer(),blanks:false});for(const {name,rows} of book.sheets){if(rows.length)sheets.push({sheet:name,name:name==='Sheet1'?file.name.split('.')[0]:name,file:file.name,rows})}}if(!sheets.length)fail('No sheets found');modal('Navigator','<b>Workbook values</b><p>Import local snapshots. For embedded M use File → Inspect Workbook Queries.</p>'+sheets.map((v,i)=>`<label class="option"><input type="checkbox" name="sheet" value="${i}" ${!i||files.length>1?'checked':''}>${esc(v.file)} · ${esc(v.name)} (${v.rows.length} rows)</label>`).join('')+'<label class="option"><input type="checkbox" name="headers" checked>Use first row as headers</label><pre id="sample"></pre>',d=>{let list=d.getAll('sheet').map(j=>sheets[j]);if(!list.length)fail('Select a worksheet');let a=list.map(v=>({...v,...matrix(v.rows,d.has('headers'))}));checkpoint();let qs=a.map(v=>source(v.name,v.c,v.r,'',v.file,v.sheet,d.has('headers')));if(mode==='Combine Files')query('Combined',[{k:'Source',code:`Table.Combine({${qs.map(x=>id(x.name)).join(', ')}})`}]);openQuery(project.index)},'Import');let sample=()=>$('#sample').textContent=sheets[$('[name=sheet]:checked')?.value||0].rows.slice(0,6).map(a=>a.join('   ')).join('\n');$('article').onchange=sample;sample()}catch(e){notify(e.message)}};input.click()}
