function safeCell(value,mode){return mode==='CSV'&&/^(?:[\t\r\n]|\s*[=+@-])/.test(value)?"'"+value:value}
function decodeText(bytes){
 const encoding=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':bytes[0]===60&&bytes[1]===0?'utf-16le':'utf-8'
 return new TextDecoder(encoding,{fatal:true}).decode(bytes)
}
function parseSections(text,filename){
 const tokens=engine.tokens(text).filter(t=>!/^\s|^\/[/\*]/.test(t.v))
 if(!tokens.length)fail('Empty M source')
 function skipAttributes(i){
  if(tokens[i]?.v!=='[')return i
  let depth=0
  do{const t=tokens[i++];if(!t)return -1;if(t.v==='[')depth++;if(t.v===']')depth--}while(depth)
  return i
 }
 function memberName(token){
  if(token&&/^(?:#"|[\p{L}_])/u.test(token.v)){
   const node=parse(token.v);if(node.k==='ref')return node.name
  }
  fail('Expected identifier at offset '+(token?.at??text.length))
 }
 const start=skipAttributes(0)
 if(tokens[start]?.v!=='section')return [{name:filename.replace(/\.[^.]+$/,''),code:text,group:'',part:filename,at:0,end:text.length}]
 if(tokens[start+2]?.v!==';')fail('Expected section name and semicolon')
 const group=memberName(tokens[start+1]),parts=[]
 for(let i=start+3;i<tokens.length;){
  i=skipAttributes(i);if(i<0)fail('Incomplete section attributes')
  const shared=tokens[i]?.v==='shared';if(shared)i++
  const raw=tokens[i++]?.v,equals=tokens[i++]
  if(!raw||equals?.v!=='=')fail('Invalid section member near '+raw)
  const name=memberName(tokens[i-2])
  while(i<tokens.length&&tokens[i].v!==';')i++
  if(!tokens[i])fail('Missing semicolon after '+name)
  const code=text.slice(equals.end,tokens[i++].at).trim()
  if(!code)fail('Missing expression for '+name)
  const at=text.indexOf(code,equals.end)
  parts.push({name,code,group,shared,at,end:at+code.length,part:filename})
 }
 if(!parts.length)fail('Section contains no expressions')
 return parts
}
function setAside(names){
 const incoming=new Set(names)
 for(const old of project.queries.filter(x=>incoming.has(x.name))){
  const next=fresh(old.name+' (previous)',[...project.queries.map(x=>x.name),...incoming])
  for(const other of project.queries)if(other!==old&&!other.steps.some(s=>s.k===old.name))for(const s of other.steps)try{s.code=rewrite(s.code,old.name,next)}catch{}
  old.name=next
 }
}
function freeSource(name){
 const i=project.sources.findIndex(s=>s.id===name)
 if(i<0)return
 const next=fresh(name+' (previous)',project.sources.map(s=>s.id))
 project.sources[i]={...project.sources[i],id:next}
 const literal=str(name).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),reads=new RegExp('((?:Quoin\\.Source\\(|Excel\\.CurrentWorkbook\\(\\)\\{\\[\\s*Name\\s*=)\\s*)'+literal,'g')
 for(const query of project.queries)for(const s of query.steps)s.code=s.code.replace(reads,(_,before)=>before+str(next))
}
function reviewParts(parts,filename,file,context='',tables=[]){
 const audit=sourceAudit(parts.concat(project.queries.filter(x=>!parts.some(p=>p.name===x.name)).map(x=>({name:x.name,code:script(x.steps)}))))
 const occupied=new Set(project.queries.map(x=>x.name))
 const seen=new Set
 const entries=parts.map(({name,code,group,shared,part,at,end},i)=>{
  const duplicate=seen.has(name),replaces=occupied.has(name);seen.add(name)
  let state='Syntax checked'
  try{parse(code)}catch(e){state='Draft · '+e.message+' @ '+((at??0)+(e.at??0))}
  return `<details><summary>${esc(name)} · ${esc(state)}</summary>${part?`<p>${esc(part)} · ${shared==null?'Expression':shared?'Shared':'Private'} · UTF-16 ${at}–${end} · references relative to expression</p>`:''}${auditLine(audit[i])}<pre>${esc(code)}</pre></details><label class="option"><input type="checkbox" name="part" value="${i}" ${duplicate?'disabled':'checked'}>${duplicate?'Listed twice':replaces?'Import and set the current one aside':'Import'} · ${esc(group||filename)}</label>`
 })
 modal('Import M',`<b>${esc(filename)}</b><p>${esc(context)} · ${parts.length} expressions. The first selected query will preview locally. Keep the original file for metadata.</p>${file&&navigator.storage?.getDirectory?'<label class="option"><input name="keep" type="checkbox">Keep the original file in this browser until site data is removed</label>':''}${tables.length?`<label class="option"><input type="checkbox" name="tables" checked>Load ${tables.length} named tables and ranges as snapshots · ${esc(tables.map(t=>t.name).join(', '))}</label>`:''}${entries.join('')}`,d=>{
  const selected=d.getAll('part').map(i=>parts[i]);if(!selected.length)fail('Select a query or start an empty project to avoid name conflicts')
  const added=[];checkpoint()
  setAside(selected.map(p=>p.name))
  if(d.has('tables'))for(const t of tables){freeSource(t.name);addSnapshot(t,filename)}
  const start=project.queries.length
  for(const p of selected){if(p.group&&!project.groups.includes(p.group))project.groups.push(p.group);const x=query(p.name,steps(p.code),p.group);x.origin=filename;x.shared=p.shared??true;x.parameter=audit[parts.indexOf(p)].kind==='Parameter';added.push(x)}
  if(d.has('keep'))keepOriginal(file).then(key=>{if(!key)return notify('Could not store original. Keep your own copy.');for(const x of added)x.originalKey=key;save()})
  openQuery(start)
 },'Import',true)
}
async function importM(file){if(file.size>4194304)fail('M source exceeds 4 MiB');const text=decodeText(new Uint8Array(await file.arrayBuffer()));reviewParts(parseSections(text,file.name),file.name,file,'Standalone M')}
function exportSection(){download('section Section1;\n\n'+project.queries.map(x=>(x.shared===false?'':'shared ')+id(x.name)+' = '+script(x.steps)+'\n;').join('\n\n'),project.name+'.pq')}
function inspectWorkbook(){
 const input=$('#file');input.value='';input.multiple=false;input.accept='.xlsx,.xlsm,.pbit'
 input.onchange=async()=>{
  const f=input.files[0];if(!f)return
  try{
   const {traverse}=await import('./packages/kit-io/container.js'),files=await traverse(f),parts=[]
   let context=''
   if(/\.pbit$/i.test(f.name)){
    const model=files.get('DataModelSchema');if(!model)fail('No DataModelSchema in this template')
    const json=JSON.parse(new TextDecoder(model[1]===0?'utf-16le':'utf-8',{fatal:true}).decode(model)),m=json.model||json
    context='PBIT · Compatibility '+(json.compatibilityLevel??'unknown')
    function collect(x,name){if((x.kind==='m'||x.type==='m')&&x.expression)parts.push({name,group:'Template',code:Array.isArray(x.expression)?x.expression.join('\n'):String(x.expression)})}
    for(const x of m.expressions||[])collect(x,x.name)
    for(const t of m.tables||[])for(const p of t.partitions||[])if(p.source)collect(p.source,t.partitions.length===1?t.name:p.name)
   }else{
    const candidates=new Set(),xml=data=>new DOMParser().parseFromString(decodeText(data),'application/xml')
    for(const [part,bytes] of files)if(part.endsWith('.rels')){
     const base=part.replace(/_rels\/[^/]*\.rels$/,'')
     for(const rel of xml(bytes).getElementsByTagNameNS('*','Relationship')){
      if(rel.getAttribute('TargetMode')==='External'||!rel.getAttribute('Type')?.endsWith('/customXml'))continue
      const u=new URL(rel.getAttribute('Target'),'https://local.invalid/'+base);if(u.origin==='https://local.invalid')candidates.add(decodeURIComponent(u.pathname.slice(1)))
     }
    }
    const workbook=files.get('xl/workbook.xml'),sheets=workbook?[...xml(workbook).getElementsByTagNameNS('*','sheet')].map(s=>s.getAttribute('name')):[]
    context='Worksheets (values separate): '+(sheets.join(', ')||'none listed')
    for(const [path,data] of files){
     if(!candidates.has(path)&&!/^customXml\/item\d+\.xml$/i.test(path))continue
     const root=new DOMParser().parseFromString(decodeText(data),'application/xml').documentElement
     if(root.localName!=='DataMashup')continue
     const bytes=Uint8Array.from(atob(root.textContent.trim()),ch=>ch.charCodeAt(0))
     if(bytes.length<8)fail('Incomplete DataMashup header')
     const view=new DataView(bytes.buffer),length=view.getUint32(4,true)
     if(view.getUint32(0,true)!==0||length>bytes.length-8)fail('Unsupported DataMashup version or length')
     const archive=await traverse(new Blob([bytes.subarray(8,8+length)]))
     for(const [name,source] of archive)if(/^Formulas\/[^/]+\.m$/i.test(name))parts.push(...parseSections(decodeText(source),name))
    }
   }
   if(!parts.length)fail('No supported embedded M formulas found. Use Import Workbook for sheet values.')
   const tables=/\.xls[xm]$/i.test(f.name)?(await workbookSnapshots(f)).filter(t=>t.kind!=='Sheet'):[]
   reviewParts(parts,f.name,f,context,tables)
  }catch(e){modal('Workbook inspection',esc(e.message))}
 };input.click()
}
function delimitedParser(delimiter,onRow){
 let field='',row=[],rows=[],quotes=false,afterQuote=false,cr=false,cells=0,present=false
 function push(){if(field.length>4194304)fail('Field exceeds 4 Mi characters');if(++cells>(onRow?50000000:20000000)||row.length>=500)fail('Delimited data exceeds the cell or column limit');row.push(field);field=''}
 function flush(){if(row.length||field||present){present=false;push();if(onRow)onRow(row);else rows.push(row);if(rows.length>1000001)fail('Delimited data exceeds 1,000,000 rows')}row=[]}
 return {write(chunk){for(const ch of chunk){
  if(field.length>4194304)fail('Field exceeds 4 Mi characters')
  if(cr){cr=false;if(ch==='\n')continue}
  if(quotes){if(ch==='"'){quotes=false;afterQuote=true}else field+=ch;continue}
  if(afterQuote){afterQuote=false;if(ch==='"'){field+='"';quotes=true;continue}if(![delimiter,'\r','\n'].includes(ch))fail('Unexpected text after closing quote')}
  if(ch==='"'&&!field){quotes=true;present=true}
  else if(ch===delimiter)push()
  else if(ch==='\n'||ch==='\r'){flush();cr=ch==='\r'}
  else field+=ch
 }},finish(){if(quotes)fail('Unclosed quoted field');flush();if(!rows.length&&!onRow)fail('Empty data file');return rows}}
}
async function sniffDelimited(file){
 const bytes=new Uint8Array(await file.slice(0,1048576).arrayBuffer())
 let encoding=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':'utf-8'
 if(encoding==='utf-8')try{new TextDecoder('utf-8',{fatal:true}).decode(bytes,{stream:true})}catch{
  let high=0,paired=0
  for(let i=0;i<bytes.length;i++)if(bytes[i]>127){high++;if(bytes[i-1]>127||bytes[i+1]>127)paired++}
  encoding=paired*2>high?'windows-1256':'windows-1252'
 }
 let delimiter='\t'
 if(!/\.tsv$/i.test(file.name)){
  const counts={',':0,';':0,'\t':0,'|':0};let quoted=false
  for(const c of new TextDecoder(encoding).decode(bytes.subarray(0,65536))){if(c==='"')quoted=!quoted;else if(!quoted){if(c==='\n'||c==='\r')break;if(c in counts)counts[c]++}}
  delimiter=Object.keys(counts).reduce((best,c)=>counts[c]>counts[best]?c:best,',')
 }
 return {encoding,delimiter}
}
async function readDelimited(file){
 if(file.size>134217728)fail('Delimited file exceeds 128 MiB')
 const {encoding,delimiter}=await sniffDelimited(file)
 const reader=file.stream().pipeThrough(new TextDecoderStream(encoding,{fatal:true})).getReader(),parser=delimitedParser(delimiter)
 try{let since=performance.now();for(;;){const {value,done}=await reader.read();if(done)break;for(let at=0;at<value.length;at+=65536){parser.write(value.slice(at,at+65536));if(performance.now()-since>30){await new Promise(resolve=>setTimeout(resolve));since=performance.now()}}}const rows=parser.finish();if(encoding.startsWith('windows'))notify(file.name+' read as '+encoding);return rows}finally{await reader.cancel().catch(()=>{})}
}
function snapDates(rows){return rows.map(row=>row.map(v=>{if(!(v instanceof Date))return v;const snapped=Math.round(v.getTime()/1000)*1000;return Math.abs(snapped-v.getTime())<=10?new Date(snapped):v}))}
function missingSources(){
 const paths=new Map,unknown=[]
 for(const x of projectAudit())for(const {path,step,at} of x.paths){
  if(path===undefined){unknown.push(`${x.name} · ${step} @ ${at}`);continue}
  if(!paths.has(path))paths.set(path,new Set)
  paths.get(path).add(x.name+' → '+step)
 }
 return (unknown.length?'<p>Dynamic paths: '+esc(unknown.join(', '))+'</p>':'')+[...paths].map(([path,names])=>{
  const mapped=project.sources.find(s=>s.path===path)
  return `<div class="dep">${esc(path)}<br>${esc([...names].join(', '))} · ${mapped?esc(mapped.id):'No explicit binding'}<br><button type="button" data-bind="${esc(path)}">${mapped?'Change binding':'Bind snapshot'}</button></div>`
 }).join('')
}
async function workbookSnapshots(file){
 if(file.size>33554432)fail('Workbook exceeds 32 MiB')
 const wanted=[]
 if(/\.xls[xm]$/i.test(file.name)){
 const {traverse}=await import('./packages/kit-io/container.js'),files=await traverse(file)
 const xml=part=>files.has(part)?new DOMParser().parseFromString(decodeText(files.get(part)),'application/xml'):null
 const relations=part=>{const slash=part.lastIndexOf('/'),doc=xml(part.slice(0,slash+1)+'_rels/'+part.slice(slash+1)+'.rels'),map=new Map;for(const r of doc?doc.getElementsByTagNameNS('*','Relationship'):[])if(r.getAttribute('TargetMode')!=='External')map.set(r.getAttribute('Id'),decodeURIComponent(new URL(r.getAttribute('Target'),'https://local.invalid/'+part).pathname.slice(1)));return map}
 const workbook=xml('xl/workbook.xml'),links=relations('xl/workbook.xml')
 for(const node of workbook?workbook.getElementsByTagNameNS('*','sheet'):[]){
  const sheet=node.getAttribute('name'),part=links.get(node.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'))
  if(!part)continue
  for(const target of relations(part).values()){
   if(!/\/tables\/[^/]+\.xml$/i.test(target))continue
   const table=xml(target)?.documentElement;if(!table)continue
   const name=table.getAttribute('displayName')||table.getAttribute('name'),range=XLSX.utils.decode_range(table.getAttribute('ref')),headed=table.getAttribute('headerRowCount')!=='0'
   range.e.r-=Number(table.getAttribute('totalsRowCount')||0)
   wanted.push({name,sheet,range:XLSX.utils.encode_range(range),headed,width:range.e.c-range.s.c+1})
  }
 }
 }
 const read=await sheetJob({op:'read',bytes:await file.arrayBuffer(),blanks:true,tables:wanted})
 const entries=[]
 for(const {name,rows} of read.sheets)if(rows.length)entries.push({kind:'Sheet',name,sheet:name,rows})
 for(const item of read.ranges)entries.push({kind:'Range',name:item.name,sheet:item.sheet,rows:item.rows})
 for(const {name,sheet,rows,headed,width} of read.tables){const header=headed?rows.shift():Array.from({length:width},(_,i)=>'Column'+(i+1));entries.push({kind:'Table',name,sheet,rows:[header,...rows]})}
 return entries
}
function addSnapshot(entry,file,path){
 const id=fresh(entry.name,project.sources.map(s=>s.id)),raw=entry.kind==='Sheet'&&path&&/\.xls[xmb]?$/i.test(file),width=entry.rows.reduce((n,row)=>Math.max(n,row.length),0)
 const {c,r}=raw?{c:Array.from({length:width},(_,i)=>'Column'+(i+1)),r:entry.rows}:matrix(entry.rows)
 project.sources.push({id,c,r,file,sheet:entry.sheet,name:entry.name,kind:entry.kind,headers:!raw,...path?{path,mapping:'Mapped to '+path}:{}})
}
async function fileEntries(file){
 let entries
 if(/\.xls[xmb]?$/i.test(file.name))entries=await workbookSnapshots(file)
 else{
  let rows
  if(/\.json$/i.test(file.name)){const a=table(JSON.parse(await file.text()));rows=[a.c,...lib['Table.ToRows'](a)]}else rows=await readDelimited(file)
  const name=file.name.replace(/\.[^.]+$/,'');entries=[{kind:'Sheet',name,sheet:name,rows}]
 }
 if(!entries.length)fail('No data found in '+file.name)
 return entries
}
async function bindFile(path,file){
 const entries=await fileEntries(file)
 checkpoint();project.sources=project.sources.filter(s=>s.path!==path)
 for(const entry of entries)addSnapshot(entry,file.name,path)
 notify('Mapped '+file.name);render(true)
}
async function bindFolder(path,files){
 const root=path.replace(/[\\/]+$/,''),separator=path.includes('/')?'/':'\\',loaded=[]
 if(files.length>100)fail('Choose at most 100 files')
 for(const file of files)loaded.push([file.name,await fileEntries(file)])
 checkpoint();project.sources=project.sources.filter(s=>!(s.path?.startsWith(root+separator)&&!s.path.slice(root.length+1).includes(separator)))
 for(const [name,entries] of loaded)for(const entry of entries)addSnapshot(entry,name,root+separator+name)
 notify('Mapped '+files.length+' files');render(true)
}
function chooseBinding(path,folder=false){
 const input=$('#file');input.value='';input.multiple=folder;input.accept='.xlsx,.xlsm,.xls,.csv,.tsv,.txt,.json'
 input.onchange=async()=>{const files=[...input.files];if(!files.length)return;try{if(folder)await bindFolder(path,files);else await bindFile(path,files[0])}catch(e){modal('Bind snapshot',esc(e.message))}}
 input.click()
}
function bindSource(path){
 const snapshots=project.sources.filter(s=>!s.path),picker=`<p><button type="button" id="bindFile">${icon('upload')}Choose local file</button></p>`
 const wire=()=>{$('#bindFile').onclick=()=>{dialog.close();chooseBinding(path)}}
 if(!snapshots.length){modal('Bind snapshot',`<p>${esc(path)}</p>`+picker);return wire()}
 modal('Bind snapshot',`<p>${esc(path)}</p>`+picker+select('Use a copy of',snapshots.map(s=>s.id))+'This copy is independent of the original snapshot.',d=>{
  const original=snapshots.find(s=>s.id===d.get('v')),i=project.sources.findIndex(s=>s.path===path)
  const binding={...original,path,id:i<0?fresh('Mapped '+original.id,project.sources.map(s=>s.id)):project.sources[i].id,mapping:'Mapped to '+path}
  checkpoint();if(i<0)project.sources.push(binding);else project.sources[i]=binding;render(true)
 },'Bind')
 wire()
}
function remapSource(index){
 const s=project.sources[index]
 modal('Replace snapshot',`<b>${esc(s.id)}</b><p>Paste rows with headers. Columns are matched by name and reordered. Existing query code and source ID stay unchanged.</p>${area('Tab-separated or comma-separated values',s.c.join('\t')+'\n')}${s.c.map((k,i)=>select(k,['any','text','number','Int64.Type','date','datetime','logical'],'type'+i,s.types?.[k]||infer(s.r.find(row=>row[i]!=null)?.[i]))).join('')}<label class="option"><input type="checkbox" name="stub">Use a schema-only snapshot</label>`,d=>{
  const raw=d.get('code'),parser=delimitedParser(raw.split('\n')[0].includes('\t')?'\t':',');parser.write(raw);const {c,r}=matrix(parser.finish()),stub=d.has('stub')
  if(c.length!==s.c.length||!s.c.every(k=>c.includes(k)))fail('Expected headers: '+s.c.join(', '))
  if(!stub&&!r.length)fail('Enter data or choose schema only')
  const types=s.c.map((k,i)=>d.get('type'+i)||'any'),positions=s.c.map(k=>c.indexOf(k))
  const rows=stub?[]:r.map((row,i)=>positions.map((j,k)=>{
   const val=row[j];if(val==null||val==='')return null
   const type=types[k];if(type==='Int64.Type'&&!Number.isSafeInteger(+val)||type==='logical'&&!/^(true|false|1|0)$/i.test(val))fail('Invalid '+s.c[k]+' at row '+(i+2))
   return convert(val,type)
  }))
  checkpoint();project.sources[index]={...s,r:rows,types:mapObj(s.c,(_,i)=>types[i]),mapping:stub?'Schema only':'Pasted replacement'};render(true)
 },'Replace',true)
}
