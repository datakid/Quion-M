function safeCell(value,mode){return mode==='CSV'&&/^(?:[\t\r\n]|\s*[=+@-])/.test(value)?"'"+value:value}
function decodeText(bytes){
 const encoding=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':bytes[0]===60&&bytes[1]===0?'utf-16le':'utf-8'
 return new TextDecoder(encoding,{fatal:true}).decode(bytes)
}
function parseSections(text,filename){
 const tokens=engine.tokens(text).filter(t=>!/^\s|^\/[/\*]/.test(t.v))
 if(!tokens.length)fail('Empty M source')
 if(tokens[0].v!=='section')return [{name:filename.replace(/\.[^.]+$/,''),code:text,group:''}]
 if(tokens[2]?.v!==';')fail('Expected section name and semicolon')
 const group=tokens[1].v,parts=[]
 for(let i=3;i<tokens.length;){
  if(tokens[i].v==='['){let depth=0;do{const t=tokens[i++];if(!t)fail('Incomplete section attributes');if(t.v==='[')depth++;if(t.v===']')depth--}while(depth)}
  const shared=tokens[i]?.v==='shared';if(shared)i++
  const raw=tokens[i++]?.v,equals=tokens[i++]
  if(!raw||equals?.v!=='=')fail('Invalid section member near '+raw)
  const name=raw.startsWith('#"')?parse(raw).name:raw
  while(i<tokens.length&&tokens[i].v!==';')i++
  if(!tokens[i])fail('Missing semicolon after '+name)
  const code=text.slice(equals.end,tokens[i++].at).trim()
  if(!code)fail('Missing expression for '+name)
  parts.push({name,code,group,shared})
 }
 if(!parts.length)fail('Section contains no expressions')
 return parts
}
function reviewParts(parts,filename){
 const occupied=new Set(project.queries.map(x=>x.name))
 const entries=parts.map(({name,code,group},i)=>{
  const duplicate=occupied.has(name);occupied.add(name)
  let state='Syntax checked'
  try{parse(code)}catch(e){state='Draft · '+e.message}
  return `<details><summary>${esc(name)} · ${esc(state)}</summary><pre>${esc(code)}</pre></details><label class="option"><input type="checkbox" name="part" value="${i}" ${duplicate?'disabled':'checked'}>${duplicate?'Name already in use':'Import'} · ${esc(group||filename)}</label>`
 })
 modal('Import M',`<b>${esc(filename)}</b><p>${parts.length} expressions. The first selected query will preview locally. Keep the original file for metadata.</p>${entries.join('')}`,d=>{
  const selected=d.getAll('part').map(i=>parts[i]);if(!selected.length)fail('Select a query or start an empty project to avoid name conflicts')
  const start=project.queries.length;checkpoint()
  for(const p of selected){if(p.group&&!project.groups.includes(p.group))project.groups.push(p.group);const x=query(p.name,steps(p.code),p.group);x.origin=filename;x.shared=p.shared??true}
  openQuery(start)
 },'Import',true)
}
async function importM(file){if(file.size>4194304)fail('M source exceeds 4 MiB');const text=decodeText(new Uint8Array(await file.arrayBuffer()));reviewParts(parseSections(text,file.name),file.name)}
function exportSection(){download('section Section1;\n\n'+project.queries.map(x=>(x.shared===false?'':'shared ')+id(x.name)+' = '+script(x.steps)+'\n;').join('\n\n'),project.name+'.pq')}
function inspectWorkbook(){
 const input=$('#file');input.value='';input.multiple=false;input.accept='.xlsx,.xlsm,.pbit'
 input.onchange=async()=>{
  const f=input.files[0];if(!f)return
  try{
   const {traverse}=await import('./packages/kit-io/container.js'),files=await traverse(f),parts=[]
   if(/\.pbit$/i.test(f.name)){
    const model=files.get('DataModelSchema');if(!model)fail('No DataModelSchema in this template')
    const json=JSON.parse(new TextDecoder(model[1]===0?'utf-16le':'utf-8',{fatal:true}).decode(model)),m=json.model||json
    function collect(x,name){if((x.kind==='m'||x.type==='m')&&x.expression)parts.push({name,group:'Template',code:Array.isArray(x.expression)?x.expression.join('\n'):String(x.expression)})}
    for(const x of m.expressions||[])collect(x,x.name)
    for(const t of m.tables||[])for(const p of t.partitions||[])if(p.source)collect(p.source,t.partitions.length===1?t.name:p.name)
   }else{
    for(const [path,data] of files){
     if(!/^customXml\/item\d+\.xml$/i.test(path))continue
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
   reviewParts(parts,f.name)
  }catch(e){modal('Workbook inspection',esc(e.message))}
 };input.click()
}
function delimitedParser(delimiter){
 let field='',row=[],rows=[],quotes=false,afterQuote=false,cr=false,cells=0
 function push(){if(++cells>2000000||row.length>=500)fail('Delimited data exceeds the cell or column limit');row.push(field);field=''}
 function flush(){if(row.length||field){push();rows.push(row);if(rows.length>100001)fail('Delimited data exceeds 100,000 rows')}row=[]}
 return {write(chunk){for(const ch of chunk){
  if(cr){cr=false;if(ch==='\n')continue}
  if(quotes){if(ch==='"'){quotes=false;afterQuote=true}else field+=ch;continue}
  if(afterQuote){afterQuote=false;if(ch==='"'){field+='"';quotes=true;continue}if(![delimiter,'\r','\n'].includes(ch))fail('Unexpected text after closing quote')}
  if(ch==='"'&&!field)quotes=true
  else if(ch===delimiter)push()
  else if(ch==='\n'||ch==='\r'){flush();cr=ch==='\r'}
  else field+=ch
 }},finish(){if(quotes)fail('Unclosed quoted field');flush();if(!rows.length)fail('Empty data file');return rows}}
}
async function readDelimited(file){
 if(file.size>33554432)fail('Delimited file exceeds 32 MiB')
 const head=new Uint8Array(await file.slice(0,2).arrayBuffer()),encoding=head[0]===255&&head[1]===254?'utf-16le':head[0]===254&&head[1]===255?'utf-16be':'utf-8'
 const reader=file.stream().pipeThrough(new TextDecoderStream(encoding,{fatal:true})).getReader(),parser=delimitedParser(/\.tsv$/i.test(file.name)?'\t':',')
 try{for(;;){const {value,done}=await reader.read();if(done)break;parser.write(value)}return parser.finish()}finally{await reader.cancel().catch(()=>{})}
}
function missingSources(){
 const paths=new Map
 for(const x of project.queries){
  const ts=engine.tokens(script(x.steps)).filter(t=>!/^\s|^\/[/\*]/.test(t.v))
  for(let i=0;i<ts.length;i++)if(ts[i].v==='File.Contents'&&ts[i+1]?.v==='('&&ts[i+2]?.v.startsWith('"')&&ts[i+3]?.v===')'){
   const path=parse(ts[i+2].v).value
   if(!paths.has(path))paths.set(path,new Set)
   paths.get(path).add(x.name)
  }
 }
 return [...paths].map(([path,names])=>{
  const mapped=project.sources.find(s=>s.path===path)
  return `<div class="dep">${esc(path)}<br>${esc([...names].join(', '))} · ${mapped?esc(mapped.id):'No explicit binding'}<br><button type="button" data-bind="${esc(path)}">${mapped?'Change binding':'Bind snapshot'}</button></div>`
 }).join('')
}
function bindSource(path){
 const snapshots=project.sources.filter(s=>!s.path)
 if(!snapshots.length)return modal('Bind snapshot','Import a local file or enter sample data first.')
 modal('Bind snapshot',`<p>${esc(path)}</p>`+select('Use a copy of',snapshots.map(s=>s.id))+'This copy is independent of the original snapshot.',d=>{
  const original=snapshots.find(s=>s.id===d.get('v')),i=project.sources.findIndex(s=>s.path===path)
  const binding={...original,path,id:i<0?fresh('Mapped '+original.id,project.sources.map(s=>s.id)):project.sources[i].id,mapping:'Mapped to '+path}
  checkpoint();if(i<0)project.sources.push(binding);else project.sources[i]=binding;render(true)
 },'Bind')
}
function remapSource(index){
 const s=project.sources[index]
 modal('Replace snapshot',`<b>${esc(s.id)}</b><p>Paste rows with headers. Columns are matched by name and reordered. Existing query code and source ID stay unchanged.</p>${area('Tab-separated or comma-separated values',s.c.join('\t')+'\n')}<label class="option"><input type="checkbox" name="stub">Use a schema-only snapshot</label>`,d=>{
  const raw=d.get('code'),parser=delimitedParser(raw.split('\n')[0].includes('\t')?'\t':',');parser.write(raw);const {c,r}=matrix(parser.finish()),stub=d.has('stub')
  if(c.length!==s.c.length||!s.c.every(k=>c.includes(k)))fail('Expected headers: '+s.c.join(', '))
  if(!stub&&!r.length)fail('Enter data or choose schema only')
  const types=s.c.map((k,i)=>infer(s.r.find(row=>row[i]!=null)?.[i])),positions=s.c.map(k=>c.indexOf(k))
  const rows=stub?[]:r.map((row,i)=>positions.map((j,k)=>{
   const val=row[j];if(val==null||val==='')return null
   const type=types[k];if(type==='Int64.Type'&&!Number.isSafeInteger(+val)||type==='logical'&&!/^(true|false|1|0)$/i.test(val))fail('Invalid '+s.c[k]+' at row '+(i+2))
   return convert(val,type)
  }))
  checkpoint();project.sources[index]={...s,r:rows,mapping:stub?'Schema only':'Pasted replacement'};render(true)
 },'Replace',true)
}
