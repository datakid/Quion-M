importScripts('xlsx.js')
const snap=v=>{if(!(v instanceof Date))return v;const nearest=Math.round(v.getTime()/1000)*1000;return Math.abs(nearest-v.getTime())<=10?new Date(nearest):v}
function read({bytes,blanks}){
 const book=XLSX.read(bytes,{cellDates:true})
 const sheets=book.SheetNames.map(name=>({name,rows:XLSX.utils.sheet_to_json(book.Sheets[name],{header:1,defval:null,blankrows:blanks}).map(row=>row.map(snap))}))
 const names=[]
 for(const item of book.Workbook?.Names||[]){
  const found=/^(?:'((?:[^']|'')+)'|([^'!,]+))!(\$?[A-Z]+\$?\d+(?::\$?[A-Z]+\$?\d+)?)$/.exec(item.Ref||''),sheet=found&&(found[1]?.replaceAll("''","'")??found[2])
  if(found&&book.Sheets[sheet]&&!item.Hidden&&!item.Name.startsWith('_xlnm'))names.push({name:item.Name,sheet,range:found[3].replaceAll('$','')})
 }
 return {sheets,names,book}
}
function cut(book,{sheet,range}){
 return XLSX.utils.sheet_to_json(book.Sheets[sheet],{header:1,defval:null,blankrows:true,range}).map(row=>row.map(snap))
}
function write({sheets}){
 const book=XLSX.utils.book_new()
 for(const {name,rows} of sheets){
  const sheet=XLSX.utils.aoa_to_sheet(rows,{cellDates:true})
  for(const [at,cell] of Object.entries(sheet))if(at[0]!=='!'&&cell.t==='d')cell.z=cell.v.getHours()||cell.v.getMinutes()||cell.v.getSeconds()?'yyyy-mm-dd hh:mm:ss':'yyyy-mm-dd'
  sheet['!cols']=(rows[0]||[]).map(header=>({wch:Math.max(19,String(header).length+3)}))
  XLSX.utils.book_append_sheet(book,sheet,name)
 }
 if(/[\u0590-\u08ff]/.test((sheets[0]?.rows||[]).slice(0,3).flat().join('')))book.Workbook={Views:[{RTL:true}]}
 return new Uint8Array(XLSX.write(book,{type:'array',bookType:'xlsx'}))
}
self.onmessage=({data})=>{
 try{
  if(data.op==='write'){const bytes=write(data);self.postMessage({result:bytes},[bytes.buffer]);return}
  const {sheets,names,book}=read(data)
  self.postMessage({result:{sheets,ranges:names.map(item=>({name:item.name,sheet:item.sheet,rows:cut(book,item)})),tables:(data.tables||[]).filter(t=>book.Sheets[t.sheet]).map(t=>({...t,rows:cut(book,t)}))}})
 }catch(error){self.postMessage({error:error.message})}
}
