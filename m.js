const fail=m=>{throw Object.assign(Error(m),{hard:false})}, own=(o,k)=>o!=null&&Object.hasOwn(o,k), arr=x=>Array.isArray(x)?x:[x], unique=a=>[...new Set(a)], rec=p=>Object.fromEntries(p), mapObj=(c,f)=>rec(c.map((k,i)=>[k,f(k,i)])), iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const str=x=>'"'+String(x).replaceAll('#(','#(#)(').replaceAll('"','""').replaceAll('\n','#(lf)').replaceAll('\r','#(cr)')+'"', id=x=>/^[a-zA-Z_]\w*$/.test(x)&&!['let','in','if','each','true','false','null','type','try','error','not','and','or'].includes(x)?x:'#'+str(x), field=x=>'['+id(x)+']'
const lit=x=>x==null?'null':x instanceof Date?`#datetime(${[x.getFullYear(),x.getMonth()+1,x.getDate(),x.getHours(),x.getMinutes(),x.getSeconds()].join(', ')})`:Array.isArray(x)?'{'+x.map(lit).join(', ')+'}':typeof x==='object'?'['+Object.keys(x).map(k=>id(k)+' = '+lit(x[k])).join(', ')+']':typeof x==='string'?str(x):String(x)
function copyRow(x){
 const row={}
 for(const k of Object.keys(x)){const d=Object.getOwnPropertyDescriptor(x,k);if(d.get||k==='__proto__')Object.defineProperty(row,k,d);else row[k]=d.value}
 return row
}
function pickRow(x,names){const row={};for(const name of names)Object.defineProperty(row,name,Object.getOwnPropertyDescriptor(x,name)??{value:null,enumerable:true,writable:true,configurable:true});return row}
function deferred(row,key,compute){
 let state=0,value
 Object.defineProperty(row,key,{enumerable:true,configurable:true,get(){
  if(state===2)throw value
  if(!state){try{value=compute();state=1}catch(e){if(e.hard!==false)throw e;value=e;state=2;throw e}}
  return value
 }})
}
function settle(input){
 const errors=[]
 const visit=(v,depth)=>{
  if(v===null||typeof v!=='object'||v instanceof Date||v instanceof Uint8Array)return v
  if(depth>32)refuseLimit('Value nesting limit reached')
  if(v instanceof Tbl)return new Tbl(v.c,v.r.map((row,i)=>{const plain={};for(const k of v.c)plain[k]=read(row,k,depth,i)??null;return plain}),v.t)
  if(v.binaryName)return '[Binary] '+v.binaryName
  if(Array.isArray(v))return v.map((_,i)=>read(v,i,depth))
  if(!isRecord(v))return v
  const plain={};for(const k of Object.keys(v))plain[k]=read(v,k,depth);return plain
 }
 const read=(holder,key,depth,row)=>{
  let v
  try{v=holder[key]}catch(e){if(e.hard!==false)throw e;if(depth===0&&row!==undefined&&errors.length<10000)errors.push([row,key,e.message]);return null}
  return visit(v,depth+1)
 }
 return {value:visit(input,0),errors}
}
class Tbl{
 constructor(c,r,t={}){if(unique(c).length!==c.length)fail('Duplicate column name');this.c=c;this.r=r;this.t=t}
 check(cs){for(let k of arr(cs))if(!this.c.includes(k))fail('Column not found: '+k);return this}
 col(k){this.check(k);return this.r.map(x=>x[k]??null)}
 rows(r){return new Tbl(this.c,r,this.t)}
 select(cs){cs=arr(cs);this.check(cs);return new Tbl(cs,this.r.map(x=>pickRow(x,cs)),this.t)}
 add(k,f,t='any'){
  if(this.c.includes(k))fail('Duplicate column name')
  const rows=this.r.map((x,i)=>{
   const row=Object.defineProperties({},Object.getOwnPropertyDescriptors(x))
   let state=0,value
   return Object.defineProperty(row,k,{enumerable:true,configurable:true,get(){
    if(state===1)refuseLimit('Circular dependency: '+k)
    if(state===3)throw value
    if(!state){state=1;try{value=f(x,i);state=2}catch(e){state=3;value=e;throw e}}
    return value
   }})
  })
  return new Tbl([...this.c,k],rows,{...this.t,[k]:t})
 }
}
const fromRows=(c,r)=>new Tbl(c,r.map(a=>{const row={};for(let i=0;i<c.length;i++){const k=c[i];if(k==='__proto__')Object.defineProperty(row,k,{value:a[i]??null,enumerable:true,writable:true,configurable:true});else row[k]=a[i]??null}return row})), records=r=>new Tbl(unique(r.flatMap(Object.keys)),r), isRecord=x=>x!==null&&typeof x==='object'&&[null,Object.prototype].includes(Object.getPrototypeOf(x)),table=v=>v?.binaryName?fromRows(['Value'],[['[Binary] '+v.binaryName]]):v instanceof Tbl?v:Array.isArray(v)?v.length&&v.every(isRecord)?records(v):fromRows(['Value'],v.map(x=>[x])):isRecord(v)?records([v]):fromRows(['Value'],[[v]])
const cultures={'en-US':['mdy','/'],'en-GB':['dmy','/'],'ar-EG':['dmy','/'],'fr-FR':['dmy','/'],'de-DE':['dmy','.'],'es-ES':['dmy','/'],'it-IT':['dmy','/'],'pt-BR':['dmy','/'],'nl-NL':['dmy','-'],'tr-TR':['dmy','.']}
let activeCulture='en-US'
const latinDigits=s=>s.replace(/[\u0660-\u0669\u06f0-\u06f9]/g,c=>c.charCodeAt(0)&15).replace(/\u066b/g,'.').replace(/\u066c/g,',').replace(/[\u200e\u200f\u061c]/g,'')
function parseDate(input,culture=activeCulture){
 const s=latinDigits(String(input)).trim()
 const clock=text=>{if(!text)return [0,0,0];const m=/^(\d{1,2}):(\d\d)(?::(\d\d)(?:\.\d+)?)?\s*([AaPp][Mm]|[\u0635\u0645])?$/.exec(text.trim());if(!m)return null;let h=+m[1];if(m[4]){if(h<1||h>12)return null;h=h%12+(/^[Pp]|\u0645/.test(m[4])?12:0)}return h<24&&+m[2]<60&&+(m[3]??0)<60?[h,+m[2],+(m[3]??0)]:null}
 const build=(y,month,day,time)=>{const t=clock(time),d=new Date(2000,0,1);d.setFullYear(y,month-1,day);if(!t||d.getMonth()!==month-1||d.getDate()!==day)return fail('Invalid date: '+input);d.setHours(t[0],t[1],t[2],0);return d}
 let m=/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})(?:[T ](.+))?$/.exec(s)
 if(m)return build(+m[1],+m[2],+m[3],m[4])
 m=/^(\d{1,2})([-\/.])(\d{1,2})\2(\d{4}|\d\d)(?:[ T]+(.+))?$/.exec(s)
 if(m){const year=m[4].length===4?+m[4]:+m[4]<50?2000+ +m[4]:1900+ +m[4],order=(cultures[culture]??cultures['en-US'])[0];return order==='mdy'?build(year,+m[1],+m[3],m[5]):build(year,+m[3],+m[1],m[5])}
 if(/[A-Za-z]{3}/.test(s)){const d=new Date(s);if(!isNaN(d))return d}
 return fail('Invalid date: '+input)
}
function localDate(d,culture=activeCulture){
 const [order,sep]=cultures[culture]??cultures['en-US'],timed=d.getHours()||d.getMinutes()||d.getSeconds(),two=n=>String(n).padStart(2,'0')
 const day=culture==='en-US'?`${d.getMonth()+1}/${d.getDate()}/${d.getFullYear()}`:order==='mdy'?[two(d.getMonth()+1),two(d.getDate()),d.getFullYear()].join(sep):[two(d.getDate()),two(d.getMonth()+1),d.getFullYear()].join(sep)
 if(!timed)return day
 return day+' '+(culture==='en-US'?`${d.getHours()%12||12}:${two(d.getMinutes())}:${two(d.getSeconds())} ${d.getHours()<12?'AM':'PM'}`:[d.getHours(),d.getMinutes(),d.getSeconds()].map(two).join(':'))
}
const localNumber=(n,culture=activeCulture)=>{const s=String(n);return ['de-DE','fr-FR','es-ES','it-IT','pt-BR','nl-NL','tr-TR'].includes(culture)?s.replace('.',','):s}
const dayOnly=d=>{const out=new Date(d);out.setHours(0,0,0,0);return out}
const logical=x=>{if(typeof x==='boolean')return x;if(typeof x==='number')return x!==0;const t=String(x).trim().toLowerCase();return t==='true'?true:t==='false'?false:fail('Cannot convert '+x+' to logical')}
const pad2=n=>String(Math.floor(n)).padStart(2,'0')
const offsetText=m=>(m<0?'-':'+')+pad2(Math.abs(m)/60)+':'+pad2(Math.abs(m)%60)
const stampText=v=>{if(v.$kind==='time')return pad2(v.hour)+':'+pad2(v.minute)+':'+pad2(v.second);if(v.$kind==='duration'){const t=Math.abs(v.seconds),d=Math.floor(t/86400);return (v.seconds<0?'-':'')+(d?d+'.':'')+pad2(t%86400/3600)+':'+pad2(t%3600/60)+':'+pad2(t%60)}if(v.$kind==='datetimezone'){const d=v.local;return String(d.getFullYear()).padStart(4,'0')+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())+'T'+pad2(d.getHours())+':'+pad2(d.getMinutes())+':'+pad2(d.getSeconds())+offsetText(v.offset)}return fail('Cannot convert this value to text')}
const num=x=>x instanceof Date?serial(x):Number.isFinite(+x)?+x:fail('Cannot convert '+x+' to number'), date=x=>{if(typeof x==='number')return fromSerial(x);if(typeof x==='string')return parseDate(x);let d=new Date(x);return isNaN(d)?fail('Invalid date: '+x):d},text=x=>x instanceof Date?localDate(x):x&&x.$kind?stampText(x):typeof x==='number'?localNumber(x):String(x),convert=(x,t)=>x==null?null:t==='text'?text(x):t==='number'||t==='Currency.Type'||t==='Percentage.Type'?num(x):t==='Int64.Type'?Math.round(num(x)):t==='logical'?logical(x):t==='date'||t==='datetime'?date(x):x
const eq=(a,b)=>same(a,b,0),compare=(a,b)=>eq(a,b)?0:a==null?-1:b==null?1:a>b?1:-1,key=(x,ks)=>JSON.stringify(ks.map(k=>{
 const v=x[k]??null
 if(v instanceof Date)return ['date',v.getTime()]
 if(typeof v==='number'&&!Number.isFinite(v))throw Error('Unsupported non-finite key')
 if(v!==null&&!['string','number','boolean'].includes(typeof v))throw Error('Unsupported structured key')
 return v
})),groups=(a,ks)=>{let g=new Map;for(let x of a.check(ks).r){let k=key(x,ks);if(!g.has(k))g.set(k,[]);g.get(k).push(x)}return g}
function same(a,b,depth){
 if(a===b)return true
 if(a===null||b===null||typeof a!=='object'||typeof b!=='object')return false
 if(depth>64)refuseLimit('Comparison depth limit reached')
 if(a instanceof Date)return b instanceof Date&&+a===+b
 if(a.$kind==='datetimezone')return b.$kind===a.$kind&&a.local.getTime()-a.offset*60000===b.local.getTime()-b.offset*60000
 if(a.$kind)return a.$kind===b.$kind&&JSON.stringify(a)===JSON.stringify(b)
 if(Array.isArray(a)||a instanceof Uint8Array){if(!(Array.isArray(b)||b instanceof Uint8Array)||Array.isArray(a)!==Array.isArray(b)||a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(!same(a[i],b[i],depth+1))return false;return true}
 if(a instanceof Tbl)return b instanceof Tbl&&a.c.length===b.c.length&&a.r.length===b.r.length&&a.c.every(k=>b.c.includes(k))&&a.r.every((row,i)=>a.c.every(k=>same(row[k]??null,b.r[i][k]??null,depth+1)))
 if(!isRecord(a)||!isRecord(b))return false
 const keys=Object.keys(a)
 return keys.length===Object.keys(b).length&&keys.every(k=>own(b,k)&&same(a[k],b[k],depth+1))
}
const serial=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds(),d.getMilliseconds())/86400000+25569
const fromSerial=n=>{const u=new Date(Math.round((n-25569)*86400000));const d=new Date(0);d.setFullYear(u.getUTCFullYear(),u.getUTCMonth(),u.getUTCDate());d.setHours(u.getUTCHours(),u.getUTCMinutes(),u.getUTCSeconds(),u.getUTCMilliseconds());return Number.isFinite(+d)?d:fail('Invalid date serial: '+n)}
function inflate(input,gzip){
 let at=0,bit=0
 if(gzip){if(input[0]!==31||input[1]!==139||input[2]!==8)fail('Invalid gzip data');const flags=input[3];at=10;if(flags&4)at+=2+input[at]+(input[at+1]<<8);if(flags&8){while(input[at++]);}if(flags&16){while(input[at++]);}if(flags&2)at+=2}
 let out=new Uint8Array(65536),size=0
 const put=byte=>{if(size===out.length){if(size>=16777216)refuseLimit('Decompressed data exceeds 16 MiB');const next=new Uint8Array(size*2);next.set(out);out=next}out[size++]=byte}
 const bits=n=>{let value=0;for(let i=0;i<n;i++){if(at>=input.length)fail('Truncated compressed data');value|=(input[at]>>bit&1)<<i;if(++bit===8){bit=0;at++}}return value}
 const tree=lengths=>{const count=new Array(16).fill(0),symbols=[];for(const n of lengths)count[n]++;count[0]=0;const offset=[0,0];for(let i=1;i<15;i++)offset[i+1]=offset[i]+count[i];lengths.forEach((n,symbol)=>{if(n)symbols[offset[n]++]=symbol});return {count,symbols}}
 const decode=t=>{let code=0,first=0,index=0;for(let length=1;length<16;length++){code|=bits(1);const n=t.count[length];if(code-first<n)return t.symbols[index+code-first];index+=n;first=(first+n)<<1;code<<=1}return fail('Invalid compressed data')}
 const lengthBase=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],lengthExtra=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0]
 const distBase=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],distExtra=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13]
 let last
 do{
  last=bits(1)
  const type=bits(2)
  if(type===0){if(bit){bit=0;at++}const length=input[at]|input[at+1]<<8;at+=4;if(at+length>input.length)fail('Truncated compressed data');for(let i=0;i<length;i++)put(input[at++]);continue}
  if(type===3)fail('Invalid compressed data')
  let literals,distances
  if(type===1){literals=tree(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));distances=tree(new Array(30).fill(5))}
  else{const nl=bits(5)+257,nd=bits(5)+1,nc=bits(4)+4,order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],codeLengths=new Array(19).fill(0);for(let i=0;i<nc;i++)codeLengths[order[i]]=bits(3);const codes=tree(codeLengths),lengths=[];while(lengths.length<nl+nd){const symbol=decode(codes);if(symbol<16)lengths.push(symbol);else{if(symbol===16&&!lengths.length)fail('Invalid compressed data');const value=symbol===16?lengths.at(-1):0,repeat=symbol===16?bits(2)+3:symbol===17?bits(3)+3:bits(7)+11;for(let i=0;i<repeat;i++)lengths.push(value)}}literals=tree(lengths.slice(0,nl));distances=tree(lengths.slice(nl,nl+nd))}
  for(;;){const symbol=decode(literals);if(symbol===256)break;if(symbol<256){put(symbol);continue}const i=symbol-257;if(i>28)fail('Invalid compressed data');let length=lengthBase[i]+bits(lengthExtra[i]);const d=decode(distances),distance=distBase[d]+bits(distExtra[d]);if(!(distance<=size))fail('Invalid compressed data');while(length--)put(out[size-distance])}
 }while(!last)
 return out.slice(0,size)
}
function shiftMonth(d,n){const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return d}
function change(a,ops){if(typeof ops[0]==='string')ops=[ops];let t={...a.t};for(let [k,,type] of ops){a.check(k);t[k]=type||'any'}return new Tbl(a.c,a.r.map(x=>{const y=copyRow(x);for(const [k,f] of ops){let v,failure;try{v=f(x[k]??null)}catch(e){if(e.hard!==false)throw e;failure=e}if(failure)deferred(y,k,()=>{throw failure});else if(Object.getOwnPropertyDescriptor(y,k)?.writable)y[k]=v;else Object.defineProperty(y,k,{value:v,enumerable:true,writable:true,configurable:true})}return y}),t)}
function join(a,ak,b,bk,kind=0,nested){ak=arr(ak);bk=arr(bk);if(![0,1,2,3,4,5].includes(kind))throw Error('Unsupported join kind');if(ak.length!==bk.length||!ak.length)fail('Join key count mismatch');a.check(ak);let g=groups(b,bk),used=new Set,r=[],left=[1,3,4].includes(kind),right=[2,3,5].includes(kind);if(!nested){let size=0,seen=new Set;for(let x of a.r){let k=key(x,ak),n=g.get(k)?.length||0;seen.add(k);size+=n?(kind>=4?0:n):left?1:0}if(right)for(let [k,m] of g)if(!seen.has(k))size+=m.length;if(size>2000000)refuseLimit('Join row limit reached')}for(let x of a.r){let k=key(x,ak),m=g.get(k)||[];used.add(k);if(m.length?kind>=4:!left)continue;if(nested)r.push({...x,[nested]:b.rows(m)});else for(let y of m.length?m:[{}])r.push({...x,...y})}if(right)for(let [k,m] of g)if(!used.has(k))for(let y of m)r.push(nested?{[nested]:b.rows([y])}:y);return new Tbl(nested?[...a.c,nested]:unique([...a.c,...b.c]),r)}
function refuseLimit(message){throw Object.assign(Error(message),{hard:true})}
const clean=a=>a.filter(x=>x!=null),sum=a=>clean(a).reduce((s,v)=>typeof v==='number'?(s??0)+v:fail('Expected numeric list'),null),range=(n,i=0,d=1)=>Array.from({length:n>1000000?refuseLimit('Range limit reached'):Number.isInteger(n)&&n>=0?n:fail('Range out of bounds')},(_,j)=>i+j*d),cols=n=>range(n,1).map(i=>'Column'+i)
function predicate(x){if(typeof x!=='boolean')fail('Expected logical value');return x}
// Supported call shapes, not a claim of full M signatures. Check aliases too.
function mergeMRecords(records){
 if(!Array.isArray(records))fail('List required')
 const fields=Object.create(null)
 for(const x of records){
  if(x==null||![null,Object.prototype].includes(Object.getPrototypeOf(x)))fail('Record required')
  Object.assign(fields,Object.getOwnPropertyDescriptors(x))
 }
 return Object.defineProperties(Object.create(null),fields)
}
function transformList(xs,f){
 if(!Array.isArray(xs)||typeof f!=='function')fail('Expected a list and a function')
 if(xs.length>1000000)throw Object.assign(Error('Enumeration limit reached'),{hard:true})
 const out=new Array(xs.length)
 for(let i=0;i<xs.length;i++)Object.defineProperty(out,i,{enumerable:true,configurable:true,get(){
  try{
   Object.defineProperty(out,i,{configurable:true,enumerable:true,get(){throw Object.assign(Error('Circular dependency: transformed item '+i),{hard:true})}})
   const value=f(xs[i])
   Object.defineProperty(out,i,{value,enumerable:true,configurable:true,writable:true})
   return value
  }catch(error){Object.defineProperty(out,i,{enumerable:true,configurable:true,get(){throw error}});throw error}
 }})
 return out
}
const mArity=new Map()
for(const [lo,hi,names] of [
 [0,0,'Excel.CurrentWorkbook Splitter.SplitByNothing'],
 [1,1,'Logical.FromText Logical.ToText Duration.From Duration.TotalSeconds Duration.TotalMinutes Duration.TotalHours Duration.TotalDays Duration.Days Duration.Hours Duration.Minutes Duration.Seconds DateTimeZone.RemoveZone DateTimeZone.ZoneHours DateTimeZone.ZoneMinutes Value.Metadata Quoin.Source File.Contents Json.Document List.Sum List.Product List.Count List.Average List.Distinct List.NonNullCount List.RemoveNulls List.Positions List.Reverse List.IsEmpty List.Single List.Zip List.Combine List.Median List.AllTrue List.AnyTrue Table.RowCount Table.ColumnCount Table.ColumnNames Table.ToRows Table.ToRecords Table.ToColumns Table.Combine Table.Buffer Table.IsEmpty Table.ReverseRows Table.DemoteHeaders Record.FieldNames Record.FieldValues Record.FieldCount Record.Combine Record.ToTable Splitter.SplitTextByAnyDelimiter Combiner.CombineTextByEachDelimiter Text.Length Text.Upper Text.Lower Text.From Text.Clean Text.Reverse Text.Proper Text.ToList Number.Abs Number.Sqrt Number.Sign Number.IsEven Number.IsOdd Number.Log Date.From Date.FromText Date.Day Date.Month Date.Year Date.QuarterOfYear Date.MonthName Date.DayOfWeekName Date.DaysInMonth Date.StartOfMonth Date.EndOfMonth Date.StartOfYear Date.EndOfYear Time.Hour Time.Minute Time.Second Time.From Binary.Length Binary.FromList Binary.ToList Binary.Combine #binary'],
 [1,1,'List.Intersect List.Union List.Mode Date.StartOfQuarter Date.EndOfQuarter Date.DayOfYear'],
 [2,2,'Number.IntegerDivide List.Difference List.Split Text.At Text.PositionOfAny Record.RenameFields Record.ReorderFields Table.TransformColumnNames Table.ReplaceErrorValues'],
 [1,2,'List.RemoveFirstN List.RemoveLastN Table.RemoveFirstN Table.RemoveRowsWithErrors Table.SelectRowsWithErrors'],
 [2,3,'Text.RemoveRange Table.Max Table.Min'],[3,3,'Text.Insert List.InsertRange'],[4,4,'Text.ReplaceRange List.ReplaceRange'],
 [1,2,'Number.From Number.FromText List.Skip List.Sort List.First List.Last Text.Combine Table.RemoveLastN Table.First Table.Last Table.Distinct'],
 [1,3,'Error.Record Number.ToText'],
 [2,2,'Comparer.Ordinal Comparer.OrdinalIgnoreCase Value.ReplaceMetadata #table Table.Column Table.HasColumns Table.ReorderColumns Table.SelectRows Table.TransformRows Table.FirstN Table.LastN Table.Sort Table.FillUp Table.FillDown Table.ExpandListColumn List.Transform List.Select List.FirstN List.LastN List.ContainsAny List.ContainsAll List.RemoveItems List.Repeat Text.Start Text.End Text.StartsWith Text.EndsWith Text.Split Text.SplitAny Text.Select Text.Remove Record.HasFields Record.Field Record.FromList Number.Power Number.Mod Date.AddDays Date.AddWeeks Date.AddMonths Date.AddYears'],
 [2,3,'List.Numbers List.Contains List.Range Table.Range Table.TransformColumnTypes Text.Contains Text.Middle Text.Range Text.PadStart Text.PadEnd Record.FieldOrDefault'],
 [3,3,'Replacer.ReplaceValue Replacer.ReplaceText #date #time List.Accumulate List.TransformMany List.Dates Table.DuplicateColumn Record.AddField Text.Replace Text.BetweenDelimiters'],
 [3,4,'List.Generate Table.AddColumn Table.ExpandTableColumn Table.ExpandRecordColumn'],
 [2,4,''],[4,4,'#duration Table.CombineColumns Table.Unpivot Table.UnpivotOtherColumns'],
 [4,5,'Table.Pivot'],[5,5,'Table.ReplaceValue'],[5,6,'Table.NestedJoin'],[6,6,'#datetime'],[8,8,'#datetimezone'],[1,2,'Number.RoundDown Number.RoundUp']
,
 [1,3,'Date.ToText'],
 [1,2,'Date.DayOfWeek Text.Trim Text.TrimStart Text.TrimEnd List.Max List.Min Table.Skip Int64.From Int32.From Int16.From Double.From'],
 [2,3,'Text.BeforeDelimiter Text.AfterDelimiter Table.SelectColumns Table.RemoveColumns Table.RenameColumns Record.SelectFields Record.RemoveFields'],
 [3,4,'Table.Group'],
 [2,5,'Table.AddIndexColumn'],
 [1,1,'Number.IsNaN Logical.From Lines.FromText'],
 [2,2,'Text.Format'],
 [2,4,'Table.TransformColumns Table.PositionOf'],
 [2,3,'Table.Contains Table.RemoveRows'],
 [3,4,''],
 [1,1,'DateTime.From DateTime.FromText Number.Exp Number.Ln Number.Log10 Value.FromText DateTime.Date List.Buffer List.IsDistinct List.StandardDeviation Table.Schema'],
 [1,2,'Number.RoundTowardZero Number.RoundAwayFromZero Date.StartOfWeek Date.EndOfWeek Date.WeekOfYear'],
 [2,2,'Value.Add Value.Subtract Value.Multiply Value.Divide Function.Invoke Table.Repeat Table.FindText'],
 [3,3,'Table.InsertRows Table.MaxN Table.MinN Table.AggregateTableColumn'],
 [1,1,'Date.StartOfDay Date.EndOfDay'],
 [1,2,'Table.PromoteHeaders'],
 [1,3,'Excel.Workbook'],
 [1,2,'Csv.Document'],
 [1,2,'Splitter.SplitTextByDelimiter Combiner.CombineTextByDelimiter Table.ToList Binary.FromText Binary.ToText Date.IsInPreviousNYears Date.IsInNextNYears Date.IsInPreviousNMonths Date.IsInNextNMonths Date.IsInPreviousNQuarters Date.IsInNextNQuarters Date.IsInPreviousNWeeks Date.IsInNextNWeeks Date.IsInPreviousNDays Date.IsInNextNDays'],
 [1,3,'Splitter.SplitTextByEachDelimiter'],
 [1,1,'Splitter.SplitTextByPositions Splitter.SplitTextByLengths Splitter.SplitTextByRepeatedLengths Record.FromTable Value.Type Date.IsInCurrentYear Date.IsInPreviousYear Date.IsInNextYear Date.IsInCurrentMonth Date.IsInPreviousMonth Date.IsInNextMonth Date.IsInCurrentQuarter Date.IsInPreviousQuarter Date.IsInNextQuarter Date.IsInCurrentWeek Date.IsInPreviousWeek Date.IsInNextWeek Date.IsInCurrentDay Date.IsInPreviousDay Date.IsInNextDay'],
 [0,0,'Splitter.SplitTextByWhitespace DateTime.LocalNow DateTime.FixedLocalNow'],
 [2,2,'Splitter.SplitTextByCharacterTransition Table.ColumnsOfType Binary.Decompress'],
 [3,6,'Table.SplitColumn'],
 [3,3,'Table.AddKey'],
 [1,2,'Table.FromRows'],
 [1,3,'Table.FromRecords'],
 [1,2,'Table.FromColumns'],
 [1,5,''],
 [3,3,'List.DateTimes List.Times List.Durations Comparer.Equals'],
 [2,2,'List.Covariance List.FindText List.MatchesAll List.MatchesAny List.MaxN List.MinN List.RemoveMatchingItems List.ReplaceMatchingItems List.PositionOfAny Number.Permutations Number.Combinations Number.BitwiseAnd Number.BitwiseOr Number.BitwiseXor Number.BitwiseShiftLeft Number.BitwiseShiftRight Number.Atan2 Date.AddQuarters Value.Equals Value.NullableEquals Value.Compare Table.ContainsAll Table.ContainsAny Table.MatchesAllRows Table.MatchesAnyRows Table.PrefixColumns Table.RemoveMatchingRows Table.ReplaceMatchingRows Table.Split'],
 [1,1,'Character.FromNumber Character.ToNumber Number.Factorial Number.BitwiseNot Number.Sin Number.Cos Number.Tan Number.Asin Number.Acos Number.Atan Number.Sinh Number.Cosh Number.Tanh Date.IsLeapYear Date.ToRecord DateTime.ToRecord DateTime.Time Time.FromText Time.ToRecord Time.StartOfHour Time.EndOfHour Duration.ToRecord Duration.ToText Duration.FromText Record.ToList Lines.FromBinary Json.FromValue Uri.EscapeDataString Table.StopFolding Table.FromValue Table.SingleRow Table.Profile'],
 [1,2,'List.SingleOrDefault Byte.From Int8.From Single.From Decimal.From Currency.From Percentage.From Date.WeekOfMonth Time.ToText Lines.ToText Table.FirstValue Table.IsDistinct'],
 [1,3,'DateTime.ToText'],
 [2,3,'List.RemoveRange'],
 [4,4,'List.ReplaceValue Table.AlternateRows Table.ReplaceRows Table.Partition'],
 [2,4,'List.Alternate'],
 [3,4,'Table.CombineColumnsToRecord'],
 [5,5,'Table.AddJoinColumn'],[1,1,'List.Modes Date.IsInYearToDate '+['Hour','Minute','Second'].flatMap(n=>['Current','Previous','Next'].map(w=>'DateTime.IsIn'+w+n)).join(' ')],[1,2,['Hour','Minute','Second'].flatMap(n=>['Previous','Next'].map(w=>'DateTime.IsIn'+w+'N'+n+'s')).join(' ')],[2,2,'Table.SplitAt'],[2,3,'Record.TransformFields'],[0,0,'Text.NewGuid Number.Random'],[1,1,'Binary.ApproximateLength Binary.Buffer Guid.From'],[2,2,'Binary.Split Number.RandomBetween Uri.Combine'],[2,3,'Binary.Range'],[0,0,'DateTimeZone.LocalNow DateTimeZone.FixedLocalNow DateTimeZone.UtcNow DateTimeZone.FixedUtcNow'],[1,1,'DateTimeZone.ToUtc DateTimeZone.ToLocal DateTimeZone.ToRecord DateTimeZone.From'],[2,3,'DateTimeZone.SwitchZone'],[1,2,'Lines.ToBinary'],[2,2,'BinaryFormat.Transform'],[2,3,'Table.PositionOfAny'],
 [5,5,'Table.AddJoinColumn'],[1,1,'List.Modes Date.IsInYearToDate '+['Hour','Minute','Second'].flatMap(n=>['Current','Previous','Next'].map(w=>'DateTime.IsIn'+w+n)).join(' ')],[1,2,['Hour','Minute','Second'].flatMap(n=>['Previous','Next'].map(w=>'DateTime.IsIn'+w+'N'+n+'s')).join(' ')],[2,2,'Table.SplitAt'],[2,3,'Record.TransformFields'],
 [1,3,'Number.Round Text.ToBinary'],
 [1,1,'Guid.From Uri.BuildQueryString Uri.Parts Expression.Constant Expression.Identifier DateTimeZone.From DateTimeZone.ToUtc DateTimeZone.ToLocal DateTimeZone.ToRecord DateTime.FromFileTime DateTimeZone.FromFileTime'],
 [0,0,'Number.Random Text.NewGuid DateTimeZone.UtcNow DateTimeZone.FixedUtcNow DateTimeZone.LocalNow DateTimeZone.FixedLocalNow'],
 [2,2,'Number.RandomBetween Uri.Combine'],
 [1,2,'List.Random Text.FromBinary Splitter.SplitTextByRanges Text.InferNumberType DateTimeZone.FromText DateTimeZone.ToText'],
 [2,3,'DateTimeZone.SwitchZone DateTime.AddZone List.Percentile'],
 [2,4,'Text.PositionOf List.PositionOf Table.PositionOfAny'],
 [4,7,'Table.Join'],
 [1,5,'Table.FromList'],
 [3,4,'Table.AddRankColumn'],
 [1,2,'Comparer.FromCulture'],
 [1,1,'Table.Keys'],
 [2,2,'Value.ReplaceType Table.ReplaceKeys']])for(const name of names.split(' '))mArity.set(name,[lo,hi])
const strictInputs=[
 ['Text.Length Text.Upper Text.Lower Text.Proper Text.Trim Text.TrimStart Text.TrimEnd Text.Clean Text.Start Text.End Text.Middle Text.Range Text.Contains Text.StartsWith Text.EndsWith Text.Replace Text.PositionOf Text.Split Text.SplitAny Text.PadStart Text.PadEnd Text.Reverse Text.Remove Text.Select Text.Insert Text.RemoveRange Text.ReplaceRange Text.At Text.BeforeDelimiter Text.AfterDelimiter Text.BetweenDelimiters Text.Repeat Text.ToList Text.PositionOfAny',x=>typeof x==='string','text'],
 ['Number.Abs Number.Sign Number.Sqrt Number.Round Number.RoundUp Number.RoundDown Number.Mod Number.Power Number.Log Number.IsEven Number.IsOdd',x=>typeof x==='number','number'],
 ['Date.Year Date.Month Date.Day Date.DayOfWeek Date.DayOfWeekName Date.MonthName Date.QuarterOfYear Date.DayOfYear Date.WeekOfYear Date.StartOfDay Date.StartOfMonth Date.EndOfMonth Date.StartOfYear Date.EndOfYear Date.StartOfQuarter Date.EndOfQuarter Date.AddDays Date.AddMonths Date.AddYears',x=>x instanceof Date,'date']
]
function hostFor(sources=[],culture){
 if(culture!=null&&!cultures[culture])throw Error('Unsupported locale: '+culture)
 activeCulture=culture??'en-US'
 const bindings={...lib,...extended()}
 bindings['Quoin.Source']=key=>{const s=sources.find(x=>x.id===key);if(!s)throw Object.assign(Error('Missing source: '+key),{hard:true});const t=fromRows(s.c,s.r);t.t=s.types||{};return t}
 bindings['Quion.Source']=bindings['Quoin.Source']
 bindings['Excel.CurrentWorkbook']=()=>new Tbl(['Name','Content'],sources.map(s=>({Name:s.id,get Content(){return fromRows(s.c,s.r)}})))
 const handles=new WeakSet
 const mark=(list,path)=>Object.defineProperty(list,'binaryName',{value:String(path).split(/[\\/]/).pop(),configurable:true})
 bindings['File.Contents']=path=>{if(typeof path!=='string'||!path)fail('Expected a nonempty file path');const list=sources.filter(x=>x.path===path);if(!list.length)throw Object.assign(Error('Map this path in Sources: '+path),{hard:true});mark(list,path);handles.add(list);return list}
 bindings['Web.Contents']=(url,options=null)=>{if(options!=null)throw Object.assign(Error('Unsupported Web.Contents options'),{hard:true});return bindings['File.Contents'](url)}
 const folder=path=>{if(typeof path!=='string'||!path)fail('Expected a nonempty folder path');const root=path.replace(/[\\/]+$/,''),files=new Map;for(const s of sources){const rest=s.path?.slice(root.length+1);if(rest&&s.path.startsWith(root)&&/[\\/]/.test(s.path[root.length])&&!/[\\/]/.test(rest)){if(!files.has(rest))files.set(rest,[]);files.get(rest).push(s)}}if(!files.size)throw Object.assign(Error('Map this folder in Sources: '+path),{hard:true});const separator=path.includes('/')?'/':'\\';return new Tbl(['Content','Name','Extension','Folder Path','Attributes'],[...files].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).map(([name,list])=>{mark(list,name);handles.add(list);const dot=name.lastIndexOf('.');return {Content:list,Name:name,Extension:dot<0?'':name.slice(dot),'Folder Path':root+separator,Attributes:{Hidden:false}}}))}
 bindings['Folder.Files']=folder
 bindings['Folder.Contents']=folder
 function snapshot(x){if(!handles.has(x))throw Object.assign(Error('Expected a mapped File.Contents snapshot, not raw bytes or a list'),{hard:true})}
 bindings['Excel.Workbook']=(list,headers=false,delayTypes=null)=>{snapshot(list);if(delayTypes!==null&&typeof delayTypes!=='boolean')throw Error('Unsupported Excel.Workbook delayTypes option');if(headers!==null&&typeof headers!=='boolean')throw Error('Unsupported Excel.Workbook header options');return new Tbl(['Name','Data','Item','Kind','Hidden'],list.map(s=>({Name:(s.kind&&s.kind!=='Sheet'?s.name:s.sheet)||s.id,Item:(s.kind&&s.kind!=='Sheet'?s.name:s.sheet)||s.id,Kind:s.kind==='Table'?'Table':s.kind==='Range'?'DefinedName':'Sheet',Hidden:false,get Data(){if(s.kind==='Table')return fromRows(s.c,s.r);let raw=s.headers===false?s.r:[s.c,...s.r];return headers?fromRows(raw[0].map(String),raw.slice(1)):fromRows(cols(s.c.length),raw)}})))}
 bindings['Json.Document']=x=>{if(x instanceof Uint8Array)x=new TextDecoder('utf-8',{fatal:true}).decode(x);if(Array.isArray(x)){snapshot(x);if(x.length!==1)fail('Expected one JSON snapshot');const s=x[0];return fromRows(s.c,s.r).r}try{return JSON.parse(x)}catch{fail('Invalid JSON text')}}
 bindings['Csv.Document']=(list,options=null,...rest)=>{
  if(typeof list==='string'||list instanceof Uint8Array){
   const settings=typeof options==='number'?{Columns:options}:options??{},{Delimiter=',',Columns,Encoding,QuoteStyle=1}=settings
   if(rest.length||Object.keys(settings).some(k=>!['Delimiter','Columns','Encoding','QuoteStyle'].includes(k))||typeof Delimiter!=='string'||Delimiter.length!==1||'"\r\n'.includes(Delimiter)||Encoding!=null&&Encoding!==65001||![0,1].includes(QuoteStyle))throw Object.assign(Error('Unsupported Csv.Document options'),{hard:true})
   const text=typeof list==='string'?list:new TextDecoder('utf-8',{fatal:true}).decode(list),rows=[];let row=[],cell='',quoted=false
   for(let i=0;i<text.length;i++){const ch=text[i]
    if(quoted){if(ch!=='"')cell+=ch;else if(text[i+1]==='"'){cell+='"';i++}else quoted=false}
    else if(ch==='"'&&QuoteStyle===1&&cell==='')quoted=true
    else if(ch===Delimiter){row.push(cell);cell=''}
    else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell=''}
    else cell+=ch}
   if(quoted)fail('Unterminated quoted field')
   if(cell!==''||row.length){row.push(cell);rows.push(row)}
   const width=Array.isArray(Columns)?Columns.length:Columns??rows[0]?.length??0
   if(!Number.isInteger(width)||width<1||width>500)throw Object.assign(Error('Unsupported Csv.Document column count'),{hard:true})
   return fromRows(Array.isArray(Columns)?Columns:cols(width),rows.map(r=>Array.from({length:width},(_,i)=>r[i]??'')))
  }
  snapshot(list);if(list.length!==1)fail('Expected one delimited snapshot')
  if(rest.length||options!==null&&typeof options!=='number'&&(typeof options!=='object'||Object.keys(options).some(k=>!['Delimiter','Columns','Encoding','QuoteStyle','CsvStyle'].includes(k))))throw Object.assign(Error('Unsupported Csv.Document options'),{hard:true})
  const source=list[0],rows=source.headers===false?source.r:[source.c,...source.r]
  const columns=typeof options==='number'?options:options?.Columns,width=Array.isArray(columns)?columns.length:columns??source.c.length
  if(!Number.isInteger(width)||width<1||width>500)throw Object.assign(Error('Unsupported Csv.Document column count'),{hard:true})
  return fromRows(Array.isArray(columns)?columns:cols(width),rows.map(row=>Array.from({length:width},(_,i)=>row[i]??'')))
 }
 for(const [names,test,label] of strictInputs)for(const name of names.split(' ')){
  const fn=bindings[name],prefix=name.slice(0,name.indexOf('.')+1)
  if(fn)bindings[name]=(...args)=>{if(args.length&&args[0]!==null&&!test(args[0]))fail('Cannot convert a value to '+label+' in '+name);return fn(...args)}
 }
 const combine=bindings['Text.Combine'],numbers=bindings['List.Numbers']
 bindings['Text.Combine']=(items,...rest)=>{if(Array.isArray(items)&&items.some(x=>x!==null&&typeof x!=='string'))fail('Text.Combine needs a list of text');return combine(items,...rest)}
 bindings['List.Numbers']=(start,count,...rest)=>{if(typeof start!=='number'||rest.length&&typeof rest[0]!=='number')fail('List.Numbers needs numbers');return numbers(start,count,...rest)}
 for(const [min,max,names] of [[0,1,'BinaryFormat.Binary'],[1,1,'BinaryFormat.Record Type.ListItem Type.RecordFields Type.IsOpenRecord Type.OpenRecord Type.ClosedRecord Type.TableRow'],[1,2,'BinaryFormat.Text BinaryFormat.List'],[2,2,'BinaryFormat.ByteOrder Type.TableColumn'],[2,3,'Table.RemoveMatchingRows'],[2,4,'Table.PositionOf'],[1,2,'Date.DayOfWeekName Date.MonthName']])for(const name of names.split(' '))mArity.set(name,[min,max])
 const textFrom=bindings['Text.From']
 bindings['Text.From']=(value,culture)=>{if(culture==null||value==null||typeof value==='string'||typeof value==='boolean')return textFrom(value);if(typeof value!=='number')throw Object.assign(Error('Unsupported culture conversion'),{hard:true});return bindings['Number.ToText'](value,null,culture)}
 mArity.set('Text.From',[1,2])
 const need=(ok,message)=>{if(!ok)throw Error(message)}
 const byFormat=(input,format,culture)=>{const names=style=>Array.from({length:12},(_,i)=>new Intl.DateTimeFormat(culture,{month:style}).format(new Date(2000,i,1)));const found={y:null,M:1,d:1,H:0,m:0,s:0},reads=[];let pattern=''
  for(const token of format.match(/yyyy|MMMM|MMM|MM|M|dd|d|HH|H|mm|ss|[A-Za-z]|[^A-Za-z]+/g)??[]){
   if(token==='yyyy'){pattern+='(\\d{4})';reads.push(['y'])}else if(token==='MMM'||token==='MMMM'){const list=names(token==='MMM'?'short':'long');pattern+='('+list.map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')';reads.push(['M',list])}
   else if(/^(MM?|dd?|HH?|mm|ss)$/.test(token)){pattern+=token.length===2?'(\\d\\d)':'(\\d{1,2})';reads.push([token[0]])}
   else if(/^[A-Za-z]+$/.test(token))throw Object.assign(Error('Unsupported date format: '+format),{hard:true});else pattern+=token.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
  const hit=new RegExp('^'+pattern+'$','i').exec(input.trim());need(hit,'Invalid date: '+input)
  reads.forEach(([part,list],i)=>found[part]=list?list.findIndex(n=>n.toLowerCase()===hit[i+1].toLowerCase())+1:+hit[i+1])
  const made=new Date(2000,0,1);made.setFullYear(found.y??2000,found.M-1,found.d);made.setHours(found.H,found.m,found.s,0);need(found.y!==null&&made.getMonth()===found.M-1&&made.getDate()===found.d&&found.H<24&&found.m<60&&found.s<60,'Invalid date: '+input);return made}
 for(const [name,kindOfValue] of [['Date.From','date'],['Date.FromText','date'],['DateTime.From','datetime'],['DateTime.FromText','datetime'],['Time.From','time'],['Time.FromText','time']]){
  const plain=bindings[name];if(!plain)continue
  bindings[name]=(value,options)=>{
   if(typeof value!=='string')return plain(value)
   if(!value.trim())return null
   if(options==null&&kindOfValue!=='time')return plain(value)
   const settings=typeof options==='string'?{Culture:options}:options??{},{Culture:culture,Format:format}=settings
   if(Object.keys(settings).some(k=>k!=='Culture'&&k!=='Format')||culture!=null&&!Object.hasOwn(cultures,culture))throw Object.assign(Error('Unsupported date options'),{hard:true})
   if(kindOfValue==='time'){const t=/^(\d{1,2}):(\d\d)(?::(\d\d))?\s*([AP]M)?$/i.exec(value.trim());if(format||!t)return plain(value);const hour=t[4]?+t[1]%12+(/p/i.test(t[4])?12:0):+t[1];need(!t[4]||+t[1]>=1&&+t[1]<=12,'Invalid time');return bindings['#time'](hour,+t[2],+(t[3]??0))}
   const made=format?byFormat(value,format,culture??'en-US'):parseDate(value,culture)
   if(kindOfValue==='date')made.setHours(0,0,0,0)
   return made}
  mArity.set(name,[1,2])
 }
 for(const name of ['Date.ToText','DateTime.ToText']){
  const plain=bindings[name]
  bindings[name]=(value,options,culture)=>{
   const record=options&&typeof options==='object',format=record?options.Format:options,wanted=(record?options.Culture:undefined)??culture
   if(value==null||wanted==null||wanted==='en-US')return plain(value,options,culture)
   const refuse=()=>{throw Object.assign(Error('Unsupported date format for '+wanted),{hard:true})}
   if(!(value instanceof Date)||!Object.hasOwn(cultures,wanted)||record&&Object.keys(options).some(k=>k!=='Format'&&k!=='Culture'))refuse()
   if(format==null)return localDate(value,wanted)
   const label=(part,style)=>new Intl.DateTimeFormat(wanted+'-u-ca-gregory-nu-latn',part==='month'?{day:'numeric',month:style}:{weekday:style}).formatToParts(value).find(p=>p.type===part).value
   const two=n=>String(n).padStart(2,'0'),parts={yyyy:()=>String(value.getFullYear()).padStart(4,'0'),MMMM:()=>label('month','long'),MMM:()=>label('month','short'),MM:()=>two(value.getMonth()+1),M:()=>String(value.getMonth()+1),dddd:()=>label('weekday','long'),ddd:()=>label('weekday','short'),dd:()=>two(value.getDate()),d:()=>String(value.getDate()),HH:()=>two(value.getHours()),H:()=>String(value.getHours()),mm:()=>two(value.getMinutes()),ss:()=>two(value.getSeconds())}
   if(typeof format!=='string'||format.length<2)refuse()
   return format.replace(/yyyy|MMMM|MMM|MM|M|dddd|ddd|dd|d|HH|H|mm|ss|[A-Za-z]/g,token=>parts[token]?parts[token]():refuse())}
  mArity.set(name,[1,3])
 }
 for(const [name,[min,max]] of mArity){
  const fn=bindings[name];if(typeof fn!=='function')continue
  bindings[name]=(...args)=>{
   if(args.length<min||args.length>max)throw Object.assign(Error('Unsupported overload: '+name),{hard:true})
   return fn(...args)
  }
 }
 return {bindings,arity:mArity,Tbl,eq,index(a,i,optional){const rows=a instanceof Tbl?a.r:a;if(!Array.isArray(rows))fail('Table or list required');if(i&&typeof i==='object'){const hits=rows.filter(x=>Object.keys(i).every(k=>eq(x[k],i[k])));return optional&&!hits.length?null:hits.length===1?hits[0]:fail('Expected one matching row; found '+hits.length)}if(!Number.isInteger(i)||i<0||i>=rows.length)fail('Index out of bounds');return rows[i]}}
}
globalThis.quoinModel={hostFor,table,Tbl,settle,cultures:Object.keys(cultures)}
function extended(){
 const valid=(ok,msg)=>{if(!ok)fail(msg)}
 const stamp=(kind,parts)=>Object.freeze({$kind:kind,...parts})
 const clock=(hour,minute,second)=>{valid(Number.isInteger(hour)&&hour>=0&&hour<24&&Number.isInteger(minute)&&minute>=0&&minute<60&&typeof second==='number'&&second>=0&&second<60,'Invalid time');return stamp('time',{hour,minute,second})}
 const calendar=(y,m,d)=>{const x=new Date(0);x.setHours(0,0,0,0);x.setFullYear(y,m-1,d);valid(y>=1&&y<=9999&&x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===d,'Invalid date');return x}
 const datetime=(y,m,d,h,i,s)=>{clock(h,i,s);const x=calendar(y,m,d);x.setHours(h,i,Math.floor(s),Math.round(s%1*1000));return x}
 const duration=seconds=>stamp('duration',{seconds})
 const seconds=x=>{valid(x?.$kind==='duration','Duration required');return x.seconds}
 const kind=(x,k)=>{valid(x?.$kind===k,'Expected '+k);return x}
 const binary=x=>{valid(x instanceof Uint8Array,'Binary required');return x}
 const bytes=xs=>{valid(Array.isArray(xs)&&xs.every(x=>Number.isInteger(x)&&x>=0&&x<256),'Expected bytes');return Uint8Array.from(xs)}
 const marks=new Map,formatters=new Map
 function separators(culture){
  if(typeof culture!=='string')throw Error('Unsupported number culture options')
  let found=marks.get(culture);if(found)return found
  let parts
  try{if(Intl.NumberFormat.supportedLocalesOf(culture).length)parts=new Intl.NumberFormat(/^ar\b/.test(culture)?culture+'-u-nu-latn':culture).formatToParts(12345.6)}catch{fail('Invalid culture')}
  if(!parts)throw Error('Unsupported culture: '+culture)
  const sep=k=>parts.find(p=>p.type===k)?.value;found={group:sep('group'),decimal:sep('decimal')};marks.set(culture,found);return found
 }
 function numeric(s,culture){
  if(s==null)return null
  valid(typeof s==='string','Text required');if(!s.trim())return null
  culture??=activeCulture
 s=latinDigits(s)
  const {group,decimal}=separators(culture)
  let v=s.trim()
  if(group&&v.includes(group)){
   const integer=v.split(decimal)[0].replace(/^[+-]/,''),chunks=integer.split(group)
   valid(/^\d+$/.test(chunks[0])&&chunks.every(c=>/^\d*$/.test(c))&&!v.slice(v.indexOf(integer)+integer.length).includes(group),'Invalid number grouping')
   v=v.replaceAll(group,'')
  }
  v=v.replace(decimal,'.')
  valid(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/.test(v),'Invalid number: '+s);return Number(v)
 }
 function typedTable(c,r){const fields=c?.fields;if(fields)c=fields.map(f=>f.name);valid(Array.isArray(c)&&c.every(k=>typeof k==='string')&&Array.isArray(r)&&r.every(x=>Array.isArray(x)&&x.length===c.length),'Invalid table shape');const t=fromRows(c,r);if(fields)t.t=rec(fields.map(f=>[f.name,f.spec.name]));return t}
 function round(x,digits=0,mode){
  if(x===null)return null
  valid(typeof x==='number'&&Number.isInteger(digits),'Expected number and integer digits')
  if(Math.abs(digits)>15)throw Error('Unsupported rounding precision')
  const scale=10**digits,y=x*scale,low=Math.floor(y)
  if(!Number.isFinite(y)||Math.abs(y)>=2**53)return x
  const rounded=mode?mode(y):y-low===0.5?(low%2===0?low:low+1):Math.round(y)
  return rounded/scale
 }
 const out={
  'Number.Round':(x,n)=>round(x,n),'Number.RoundUp':(x,n)=>round(x,n,Math.ceil),'Number.RoundDown':(x,n)=>round(x,n,Math.floor),
  '#table':typedTable,'#date':calendar,'#datetime':datetime,'#time':clock,
  '#datetimezone':(y,m,d,h,i,s,zh,zm)=>{valid(Number.isInteger(zh)&&Number.isInteger(zm)&&Math.abs(zm)<60&&Math.abs(zh*60+zm)<=840,'Invalid offset');return stamp('datetimezone',{local:datetime(y,m,d,h,i,s),offset:zh*60+zm})},
  '#duration':(d,h,m,s)=>{valid([d,h,m,s].every(Number.isFinite),'Invalid duration');return duration(((d*24+h)*60+m)*60+s)},
  '#binary':x=>typeof x==='string'?Uint8Array.from(atob(x),c=>c.charCodeAt(0)):bytes(x),
  'Binary.FromList':bytes,'Binary.ToList':x=>Array.from(binary(x)),'Binary.Length':x=>binary(x).length,'Binary.Combine':xs=>bytes(xs.flatMap(x=>Array.from(binary(x)))),
  'Text.ToBinary':s=>new TextEncoder().encode(s),'Text.FromBinary':x=>new TextDecoder('utf8',{fatal:true}).decode(binary(x)),
  'DateTimeZone.RemoveZone':x=>kind(x,'datetimezone').local,'DateTimeZone.ZoneHours':x=>Math.trunc(kind(x,'datetimezone').offset/60),'DateTimeZone.ZoneMinutes':x=>kind(x,'datetimezone').offset%60,
  'Time.From':x=>x instanceof Date?clock(x.getHours(),x.getMinutes(),x.getSeconds()):kind(x,'time'),
  'Time.Hour':x=>x==null?null:timeOf(x).hour,'Time.Minute':x=>x==null?null:timeOf(x).minute,'Time.Second':x=>x==null?null:timeOf(x).second,
  'Duration.From':x=>typeof x==='number'?duration(x*86400):kind(x,'duration'),
  'Duration.TotalSeconds':seconds,'Duration.TotalMinutes':x=>seconds(x)/60,'Duration.TotalHours':x=>seconds(x)/3600,'Duration.TotalDays':x=>seconds(x)/86400,
  'Duration.Days':x=>Math.trunc(seconds(x)/86400),'Duration.Hours':x=>Math.trunc(seconds(x)/3600)%24,'Duration.Minutes':x=>Math.trunc(seconds(x)/60)%60,'Duration.Seconds':x=>seconds(x)%60,
  'Error.Record':(Reason,Message=null,Detail=null)=>({Reason,Message,Detail}),
  'Number.FromText':numeric,'Number.From':(x,c)=>x==null?null:typeof x==='string'?numeric(x,c):x.$kind==='duration'?x.seconds/86400:x.$kind==='time'?(x.hour*3600+x.minute*60+x.second)/86400:num(x),
  'Number.ToText':(x,format=null,culture='en-US')=>{if(x==null)return null;if(/^D[0-9]{0,2}$/i.test(format??'')){if(!Number.isInteger(x))throw Error('An integer is required');return (x<0?'-':'')+String(Math.abs(x)).padStart(Number(format.slice(1)||1),'0')}if(format&&!/^[NF][0-9]{0,2}$/i.test(format))throw Error('Unsupported number format');const digits=format?Number(format.slice(1)||2):undefined;const id=culture+'|'+(format||'');let made=formatters.get(id);if(!made){made=new Intl.NumberFormat(culture,{useGrouping:/^N/i.test(format||''),minimumFractionDigits:digits,maximumFractionDigits:digits??20});formatters.set(id,made)}return made.format(x)},
  'Table.TransformColumnTypes':(a,p,culture)=>change(a,p.map(([k,t])=>{
   if(!['any','text','logical','number','Currency.Type','Percentage.Type','Int64.Type','date','datetime','time','duration','datetimezone'].includes(t))throw Error('Unsupported conversion: '+t)
   if(t==='time'||t==='duration'||t==='datetimezone'){if(culture!=null&&culture!=='en-US')throw Error('Unsupported conversion culture: '+culture);return [k,x=>x==null?null:x.$kind===t?x:t==='time'?typeof x==='string'?out['Time.FromText'](x):x instanceof Date?out['DateTime.Time'](x):typeof x==='number'&&x>=0&&x<1?out['DateTime.Time'](fromSerial(x)):fail('Cannot convert to time'):t==='duration'?typeof x==='string'?out['Duration.FromText'](x):typeof x==='number'?stamp('duration',{seconds:Math.round(x*86400000)/1000}):fail('Cannot convert to duration'):out['DateTimeZone.From'](x),t]}
   const dated=t==='date'||t==='datetime',known=cultures[culture]!==undefined,numberish=['number','Currency.Type','Percentage.Type','Int64.Type'].includes(t)
   if(culture!=null&&!numberish&&!((dated||t==='text')&&known))throw Error('Unsupported conversion culture: '+culture)
   if(dated&&culture!=null)return [k,x=>typeof x==='string'&&x.trim()?t==='date'?dayOnly(parseDate(x,culture)):parseDate(x,culture):convert(x,t),t]
   if(t==='text'&&culture!=null)return [k,x=>x instanceof Date?localDate(x,culture):typeof x==='number'?localNumber(x,culture):convert(x,t),t]
   if(t==='Int64.Type'&&culture!=null)return [k,x=>x==null?null:Math.round(typeof x==='string'?numeric(x,culture):num(x)),t]
   return [k,x=>x==null?null:typeof x==='string'&&t==='number'?numeric(x,culture):typeof x==='string'&&t==='logical'?lib['Logical.FromText'](x):convert(x,t),t]
  })),
  'Table.Group':(a,c,p,kind=1,...extra)=>{
   if(extra.length||![0,1].includes(kind))throw Error('Unsupported group comparer or kind')
   if(typeof p[0]==='string')p=[p]
   c=arr(c);a.check(c)
   let members
   if(kind===1)members=[...groups(a,c).values()]
   else{members=[];let last;for(const row of a.r){const k=key(row,c);if(k!==last)members.push([]);members.at(-1).push(row);last=k}}
   const t=new Tbl([...c,...p.map(o=>o[0])],members.map(g=>({...mapObj(c,k=>g[0][k]??null),...rec(p.map(([k,f])=>[k,f(a.rows(g))]))})))
   t.t={...mapObj(c,k=>a.t[k]||'any'),...rec(p.map(([k,,type])=>[k,type||'any']))};return t
  },
  'List.Generate':(init,condition,next,select=x=>x)=>{const a=[];for(let x=init();predicate(condition(x));x=next(x)){if(a.length>=100000)throw Object.assign(Error('Enumeration limit reached'),{hard:true});a.push(select(x))}return a},
  'List.Single':xs=>xs.length===1?xs[0]:fail('Expected one item'),
  'List.RemoveItems':(xs,ys)=>{const id=v=>key({v},['v']),drop=new Set(ys.map(id));return xs.filter(x=>!drop.has(id(x)))},
  'List.Product':xs=>clean(xs).length?clean(xs).reduce((a,x)=>a*num(x),1):null,
  'List.Dates':(start,n,step)=>range(n).map(i=>new Date(+date(start)+i*seconds(step)*1000)),
  'List.First':(xs,d=null)=>xs.length?xs[0]:d,'List.Last':(xs,d=null)=>xs.length?xs.at(-1):d,
  'Comparer.Ordinal':compare,'Comparer.OrdinalIgnoreCase':(a,b)=>compare(a.toUpperCase(),b.toUpperCase()),
  'List.Contains':(xs,x,cmp=compare)=>xs.some(y=>cmp(x,y)===0),
  'Text.Contains':(s,p,cmp)=>s===null?null:cmp?range(Math.max(0,s.length-p.length+1)).some(i=>cmp(s.slice(i,i+p.length),p)===0):s.includes(p),
  'Text.Select':(s,cs)=>s==null?null:[...s].filter(c=>arr(cs).includes(c)).join(''),
  'Text.Remove':(s,cs)=>s==null?null:[...s].filter(c=>!arr(cs).includes(c)).join(''),
  'Text.BetweenDelimiters':(s,a,b)=>s==null?null:lib['Text.BeforeDelimiter'](lib['Text.AfterDelimiter'](s,a),b),
  'Text.SplitAny':(s,ds)=>[...s].reduce((a,c)=>{if(ds.includes(c))a.push('');else a[a.length-1]+=c;return a},['']),
  'Splitter.SplitTextByAnyDelimiter':ds=>s=>ds.reduce((a,d)=>a.flatMap(v=>v.split(d)),[s]),
  'Combiner.CombineTextByEachDelimiter':ds=>xs=>xs.map((v,i)=>(i?ds[i-1]??'':'')+(v??'')).join('')
 }
 const nil=f=>(x,...rest)=>x===null?null:f(x,...rest)
 const at=(n,max)=>{valid(Number.isInteger(n)&&n>=0&&n<=max,'Index out of bounds');return n}
 const itemKey=v=>key({v},['v'])
 const tally=xs=>{valid(Array.isArray(xs),'List required');const m=new Map;for(const x of xs){const k=itemKey(x);m.set(k,(m.get(k)||0)+1)}return m}
 const takeFrom=(xs,counts)=>xs.filter(x=>{const k=itemKey(x),n=counts.get(k)||0;if(n)counts.set(k,n-1);return n>0})
 const day=x=>{valid(x instanceof Date,'Date required');return x}
 const quarter=(x,end)=>{const d=day(x),m=Math.floor(d.getMonth()/3)*3;return end?calendar(d.getFullYear(),m+3,new Date(d.getFullYear(),m+3,0).getDate()):calendar(d.getFullYear(),m+1,1)}
 const failed=(row,k)=>{try{row[k];return false}catch(e){if(e.hard!==false)throw e;return true}}
 const errorRow=(a,cs)=>{const keys=cs===undefined?a.c:arr(cs);a.check(keys);return row=>keys.filter(k=>failed(row,k)).length>0}
 const extreme=sign=>(a,k,d=null)=>{a.check(k);let best;for(const row of a.r)if(row[k]!=null&&(!best||compare(row[k],best[k])*sign>0))best=row;return best??d}
 const whileCount=(xs,n)=>{if(typeof n!=='function'){valid(Number.isInteger(n)&&n>=0,'Count or condition required');return Math.min(n,xs.length)}let i=0;while(i<xs.length&&predicate(n(xs[i])))i++;return i}
 const lastCount=(xs,n)=>{if(typeof n!=='function')return whileCount(xs,n);let i=0;while(i<xs.length&&predicate(n(xs[xs.length-1-i])))i++;return i}
 const head=(xs,n)=>xs.slice(0,whileCount(xs,n)),tail=(xs,n)=>xs.slice(xs.length-lastCount(xs,n))
 const skip=(xs,n=1)=>xs.slice(whileCount(xs,n)),drop=(xs,n=1)=>xs.slice(0,xs.length-lastCount(xs,n))
 const present=(known,names,missing=0)=>{valid([0,1,2].includes(missing),'Unsupported missing field option');names=arr(names);if(missing===0)for(const k of names)valid(known.includes(k),'Missing field: '+k);return names}
 const distinct=xs=>{const seen=new Set,complex=[],result=[];for(const x of xs){if(x===null||typeof x!=='object'){if(seen.has(x))continue;seen.add(x)}else if(x instanceof Date){const k='date:'+ +x+':date';if(seen.has(k))continue;seen.add(k)}else{if(complex.some(y=>eq(x,y)))continue;if(complex.push(x)>5000)refuseLimit('Distinct structured value limit reached')}result.push(x)}return result}
 const trimmer=(start,end)=>(s,chars)=>{if(s===null)return null;const test=chars===undefined?c=>/\s/.test(c):c=>arr(chars).includes(c);let i=0,j=s.length;if(start)while(i<j&&test(s[i]))i++;if(end)while(j>i&&test(s[j-1]))j--;return s.slice(i,j)}
 const delimiter=(s,d,index=0)=>{const [n,from=0]=arr(index);valid(typeof d==='string'&&d&&Number.isInteger(n)&&n>=0&&[0,1].includes(from),'Unsupported delimiter or index');const hits=[];for(let i=s.indexOf(d);i>=0;i=s.indexOf(d,i+d.length))hits.push(i);return hits[from?hits.length-1-n:n]}
 const formatDate=(x,options,culture)=>{
  if(x===null)return null
  const d=day(x)
  if(options&&typeof options==='object'){culture=options.Culture??culture;options=options.Format}
  if(culture!=null&&culture!=='en-US')throw Error('Unsupported date culture: '+culture)
  if(options==null)return iso(d)
  const pad=n=>String(n).padStart(2,'0'),name=o=>d.toLocaleString('en-US',o)
  const parts={yyyy:()=>String(d.getFullYear()).padStart(4,'0'),yy:()=>pad(d.getFullYear()%100),MMMM:()=>name({month:'long'}),MMM:()=>name({month:'short'}),MM:()=>pad(d.getMonth()+1),M:()=>d.getMonth()+1,dddd:()=>name({weekday:'long'}),ddd:()=>name({weekday:'short'}),dd:()=>pad(d.getDate()),d:()=>d.getDate()}
  if(options.length<2)throw Error('Unsupported date format: '+options)
  return options.replace(/([A-Za-z])\1*/g,token=>{if(!parts[token])throw Error('Unsupported date format: '+token);return parts[token]()})
 }
 const whole=(bits)=>(x,c)=>{if(x===null)return null;const n=round(out['Number.From'](x,c),0);if(n===null)return null;valid(n>=-(2**(bits-1))&&n<2**(bits-1),'Number out of range');return n}
 const days=(d,n)=>calendar(d.getFullYear(),d.getMonth()+1,d.getDate()+n)
 const weekStart=(x,first=0)=>{valid(Number.isInteger(first)&&first>=0&&first<7,'Invalid first day');return days(day(x),-((x.getDay()-first+7)%7))}
 const numberOnly=f=>nil(x=>{valid(typeof x==='number','Number required');return f(x)})
 const toDateTime=x=>{if(x===null||x instanceof Date)return x;if(typeof x==='number')return fromSerial(x);valid(typeof x==='string','Unsupported DateTime.From value');if(!x.trim())return null;const m=/^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d))?)?$/.exec(x.trim());valid(m,'Unsupported date and time text: '+x);const d=calendar(+m[1],+m[2],+m[3]);valid(+(m[4]??0)<24&&+(m[5]??0)<60&&+(m[6]??0)<60,'Invalid time');d.setHours(+(m[4]??0),+(m[5]??0),+(m[6]??0));return d}
 const numbersOf=xs=>{valid(Array.isArray(xs),'List required');return xs.filter(x=>x!==null).map(x=>{valid(typeof x==='number','Number required');return x})}
 const percentile=(xs,at)=>{const sorted=numbersOf(xs).sort((a,b)=>a-b);const one=q=>{valid(typeof q==='number'&&q>=0&&q<=1,'Percentile out of range');if(!sorted.length)return null;const i=(sorted.length-1)*q,low=Math.floor(i);return sorted[low]+(sorted[Math.min(low+1,sorted.length-1)]-sorted[low])*(i-low)};return Array.isArray(at)?at.map(one):one(at)}
 const matches=(row,wanted)=>{valid(isRecord(wanted),'Record required');return Object.keys(wanted).every(k=>own(row,k)&&eq(row[k],wanted[k]))}
 const ordering=criteria=>{if(typeof criteria==='string')criteria=[criteria];if(criteria.length===2&&typeof criteria[1]==='number')criteria=[criteria];return criteria.map(c=>Array.isArray(c)?c:[c,1])}
 const sorter=(a,criteria)=>{if(typeof criteria==='function')return (x,y)=>compare(criteria(x),criteria(y));const specs=ordering(criteria);a.check(specs.map(c=>c[0]));return (x,y)=>{for(const [k,d] of specs){const r=compare(x[k],y[k]);if(r)return r*d}return 0}}
 const topN=sign=>(a,criteria,n)=>{const order=sorter(a,criteria),rows=a.r.slice().sort((x,y)=>order(x,y)*sign);return a.rows(head(rows,n))}
 const withFields=(source,fields)=>{const row=Object.defineProperties({},Object.getOwnPropertyDescriptors(source));for(const [k,value] of fields)Object.defineProperty(row,k,{value,enumerable:true,configurable:true,writable:true});return row}
 Object.assign(out,{
  'Number.RoundTowardZero':nil((x,n=0)=>Math.sign(x)*Math.floor(Math.abs(x)*10**n)/10**n),
  'Number.RoundAwayFromZero':nil((x,n=0)=>Math.sign(x)*Math.ceil(Math.abs(x)*10**n)/10**n),
  'Number.Exp':numberOnly(Math.exp),'Number.Ln':numberOnly(Math.log),'Number.Log10':numberOnly(Math.log10),
  'Value.Add':(a,b)=>a===null||b===null?null:num(a)+num(b),'Value.Subtract':(a,b)=>a===null||b===null?null:num(a)-num(b),'Value.Multiply':(a,b)=>a===null||b===null?null:num(a)*num(b),'Value.Divide':(a,b)=>a===null||b===null?null:num(a)/num(b),
  'Value.FromText':nil(s=>{valid(typeof s==='string','Text required');const t=s.trim();if(!t)return null;if(/^(true|false)$/i.test(t))return t.toLowerCase()==='true';if(/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t))return Number(t);if(/^\d{4}-\d\d-\d\d/.test(t))return toDateTime(t);return s}),
  'Function.Invoke':(f,args)=>{valid(typeof f==='function','Function required');return f(...args)},
  'Date.StartOfWeek':nil(weekStart),'Date.EndOfWeek':nil((x,first)=>days(weekStart(x,first),6)),
  'Date.WeekOfYear':nil((x,first=0)=>{const jan=calendar(day(x).getFullYear(),1,1);return Math.floor((out['Date.DayOfYear'](x)-1+(jan.getDay()-first+7)%7)/7)+1}),
  'DateTime.From':toDateTime,'DateTime.FromText':toDateTime,'DateTime.Date':nil(x=>days(day(x),0)),
  'List.Buffer':xs=>xs.slice(),
  'List.IsDistinct':xs=>distinct(xs).length===xs.length,
  'List.StandardDeviation':xs=>{const n=numbersOf(xs);if(n.length<2)return null;const mean=n.reduce((a,b)=>a+b,0)/n.length;return Math.sqrt(n.reduce((a,b)=>a+(b-mean)**2,0)/(n.length-1))},
  'List.Percentile':(xs,at,options)=>{if(options!==undefined)throw Error('Unsupported percentile options');return percentile(xs,at)},
  'Table.Repeat':(a,n)=>{valid(Number.isInteger(n)&&n>=0,'Count required');if(a.r.length*n>2000000)refuseLimit('Repeat row limit reached');return a.rows(Array.from({length:n},()=>a.r).flat())},
  'Table.PositionOf':(a,row,occurrence=0,by)=>{valid([0,1,2].includes(occurrence),'Invalid occurrence');const names=by==null?null:arr(by);if(names)a.check(names);const wanted=names?Object.fromEntries(names.map(k=>[k,row[k]])):row,found=a.r.flatMap((x,i)=>matches(x,wanted)?[i]:[]);return occurrence===2?found:(occurrence?found.at(-1):found[0])??-1},
  'Table.Contains':(a,row,...extra)=>{if(extra.length)throw Error('Unsupported equation criteria');return a.r.some(x=>matches(x,row))},
  'Table.RemoveRows':(a,offset,n=1)=>{at(offset,a.r.length);at(n,a.r.length-offset);return a.rows([...a.r.slice(0,offset),...a.r.slice(offset+n)])},
  'Table.InsertRows':(a,offset,rows)=>{at(offset,a.r.length);const added=arr(rows).map(x=>{valid(Object.keys(x).length===a.c.length&&a.c.every(k=>own(x,k)),'Inserted row does not match the columns');return x});return a.rows([...a.r.slice(0,offset),...added,...a.r.slice(offset)])},
  'Table.FindText':(a,find)=>a.rows(a.r.filter(x=>a.c.some(k=>typeof x[k]==='string'&&x[k].includes(find)))),
  'Table.MaxN':topN(-1),'Table.MinN':topN(1),
  'Table.AddRankColumn':(a,name,criteria,options)=>{if(options!==undefined)throw Error('Unsupported rank options');valid(!a.c.includes(name),'Duplicate column: '+name);const order=sorter(a,criteria),rows=a.r.slice().sort(order);let rank=0;const ranked=rows.map((x,i)=>{if(!i||order(rows[i-1],x))rank=i+1;return withFields(x,[[name,rank]])});return new Tbl([...a.c,name],ranked,{...a.t,[name]:'Int64.Type'})},
  'Table.Schema':a=>{const kinds={'Int64.Type':'number','Currency.Type':'number','Percentage.Type':'number'};return new Tbl(['Name','Position','Kind','IsNullable'],a.c.map((k,i)=>({Name:k,Position:i,Kind:kinds[a.t[k]]??a.t[k]??'any',IsNullable:a.r.some(x=>x[k]==null)})))},
  'Table.AggregateTableColumn':(a,column,aggregations)=>{a.check(column);const names=a.c.flatMap(k=>k===column?aggregations.map(g=>g[2]):[k]);valid(new Set(names).size===names.length,'Duplicate column name');return new Tbl(names,a.r.map(x=>{const nested=x[column],values=aggregations.map(([source,f,name])=>[name,nested==null?null:f(nested.col(source))]);const row=withFields(x,values);delete row[column];return row}),mapObj(names,k=>a.t[k]??'any'))},
  'Table.TransformColumns':(a,ops,other=null,missing=0)=>{valid([0,1,2].includes(missing),'Unsupported missing field option');if(typeof ops[0]==='string')ops=[ops];const absent=ops.filter(o=>!a.c.includes(o[0]));if(missing===0&&absent.length)a.check(absent.map(o=>o[0]));const table=missing===2&&absent.length?new Tbl([...a.c,...absent.map(o=>o[0])],a.r.map(x=>withFields(x,absent.map(o=>[o[0],null]))),a.t):a;const planned=missing===1?ops.filter(o=>a.c.includes(o[0])):ops;const rest=other?table.c.filter(k=>!ops.some(o=>o[0]===k)).map(k=>[k,other]):[];return change(table,[...planned,...rest])},
  'Table.ReplaceValue':(a,before,after,replacer,keys)=>{a.check(keys);return a.rows(a.r.map(x=>{const row=Object.defineProperties({},Object.getOwnPropertyDescriptors(x));for(const k of keys){let done=false,value;Object.defineProperty(row,k,{enumerable:true,configurable:true,get(){if(!done){value=replacer(x[k],typeof before==='function'?before(x):before,typeof after==='function'?after(x):after);done=true}return value}})}return row}))}
 })
 const pad=end=>nil((s,n,c=' ')=>{valid(typeof s==='string'&&Number.isInteger(n)&&typeof c==='string'&&c.length===1,'Text, count and a single character required');if(n>1000000)refuseLimit('Text too long');return end?s.padEnd(n,c):s.padStart(n,c)})
 Object.assign(out,{
  'Text.PadStart':pad(false),'Text.PadEnd':pad(true),
  'Date.StartOfDay':nil(x=>days(day(x),0)),'Date.EndOfDay':nil(x=>{const d=days(day(x),0);d.setHours(23,59,59,999);return d})
 })
 for(const name of Object.keys(out).filter(k=>k.startsWith('Duration.')&&k!=='Duration.From')){const f=out[name];out[name]=nil(f)}
 const promote=(a,options)=>{
  if(options!=null&&(!isRecord(options)||Object.keys(options).some(k=>!['PromoteAllScalars','Culture'].includes(k))))throw Error('Unsupported PromoteHeaders options')
  if(!a.r.length)return new Tbl(a.c,[],a.t)
  const all=options?.PromoteAllScalars===true,used=new Set
  const names=a.c.map((k,i)=>{const v=a.r[0][k];let base=v==null?'':typeof v==='string'?v:typeof v==='number'||all&&(typeof v==='boolean'||v instanceof Date)?text(v):'';if(!base)base=all||v==null||typeof v==='string'?'Column'+(i+1):k;let name=base,n=1;while(used.has(name))name=base+'_'+n++;used.add(name);return name})
  return new Tbl(names,a.r.slice(1).map(x=>{const row={};a.c.forEach((k,i)=>Object.defineProperty(row,names[i],{enumerable:true,configurable:true,get:()=>x[k]??null}));return row}))
 }
 Object.assign(out,{'Table.PromoteHeaders':promote})
 const quotedSplit=(value,d,style)=>{const s=String(value??'');valid(typeof d==='string'&&d,'Delimiter required');if(style!==1||!s.includes('"'))return s.split(d);const parts=[];let field='',quoted=false;for(let i=0;i<s.length;i++){if(s[i]==='"'){if(quoted&&s[i+1]==='"'){field+='"';i++}else quoted=!quoted}else if(!quoted&&s.startsWith(d,i)){parts.push(field);field='';i+=d.length-1}else field+=s[i]}parts.push(field);return parts}
 const cutAt=(s,positions)=>positions.map((p,i)=>s.slice(p,positions[i+1]))
 const oneOf=spec=>typeof spec==='function'?spec:c=>spec.includes(c)
 const csvCell=(v,d,style)=>{const s=v==null?'':text(v);return style===1&&(s.includes(d)||s.includes('"'))?'"'+s.replaceAll('"','""')+'"':s}
 const base64=s=>Uint8Array.from(atob(s.replace(/\s+/g,'')),c=>c.charCodeAt(0))
 const period=(unit,offset,count=1)=>nil(x=>{const now=new Date,d=day(x);const index=v=>unit==='year'?v.getFullYear():unit==='month'?v.getFullYear()*12+v.getMonth():unit==='quarter'?v.getFullYear()*4+Math.floor(v.getMonth()/3):unit==='week'?Math.floor((Date.UTC(v.getFullYear(),v.getMonth(),v.getDate())/86400000+4)/7):Date.UTC(v.getFullYear(),v.getMonth(),v.getDate())/86400000;return index(d)-index(now)===offset})
 const windowed=(unit,sign)=>(x,n=1)=>{valid(Number.isInteger(n)&&n>0,'Positive count required');if(x===null)return null;for(let i=1;i<=n;i++)if(period(unit,sign*i)(x))return true;return false}
 const periods={}
 for(const [unit,name] of [['year','Year'],['month','Month'],['quarter','Quarter'],['week','Week'],['day','Day']]){
  if(unit!=='day'){periods['Date.IsInCurrent'+name]=period(unit,0)}
  periods['Date.IsInPrevious'+name]=period(unit,-1);periods['Date.IsInNext'+name]=period(unit,1)
  periods['Date.IsInPreviousN'+name+'s']=windowed(unit,-1);periods['Date.IsInNextN'+name+'s']=windowed(unit,1)
 }
 periods['Date.IsInCurrentDay']=period('day',0)
 const now=()=>new Date
 const wall=v=>Date.UTC(v.getFullYear(),v.getMonth(),v.getDate(),v.getHours(),v.getMinutes(),v.getSeconds())
 const tick=(size,from,to)=>nil(x=>{valid(x instanceof Date,'Datetime required');const diff=Math.floor(wall(x)/size)-Math.floor(wall(new Date)/size);return diff>=from&&diff<=to})
 const reach=(size,sign)=>(x,n=1)=>{valid(Number.isInteger(n)&&n>0,'Positive count required');return tick(size,sign<0?-n:1,sign<0?-1:n)(x)}
 for(const [name,size] of [['Hour',3600000],['Minute',60000],['Second',1000]]){
  periods['DateTime.IsInCurrent'+name]=tick(size,0,0)
  periods['DateTime.IsInPrevious'+name]=tick(size,-1,-1);periods['DateTime.IsInNext'+name]=tick(size,1,1)
  periods['DateTime.IsInPreviousN'+name+'s']=reach(size,-1);periods['DateTime.IsInNextN'+name+'s']=reach(size,1)
 }
 periods['Date.IsInYearToDate']=nil(x=>{valid(x instanceof Date,'Date required');const today=new Date;return x.getFullYear()===today.getFullYear()&&(x.getMonth()-today.getMonth()||x.getDate()-today.getDate())<=0})
 periods['List.Modes']=xs=>{const counts=tally(xs),best=Math.max(0,...counts.values()),seen=new Set;return xs.filter(x=>{const k=itemKey(x);if(counts.get(k)!==best||seen.has(k))return false;seen.add(k);return true})}
 periods['Table.SplitAt']=(a,n)=>{valid(Number.isInteger(n)&&n>=0,'Count required');return [a.rows(a.r.slice(0,n)),a.rows(a.r.slice(n))]}
 periods['Record.TransformFields']=(record,ops,missing=0)=>{
  valid(Array.isArray(ops),'Transform list required')
  const changes=new Map(typeof ops[0]==='string'?[ops]:ops),absent=[...changes.keys()].filter(name=>!own(record,name))
  if(absent.length&&missing===0)fail('Field not found: '+absent[0])
  const next=Object.create(null)
  for(const name of Object.keys(record)){const change=changes.get(name);if(!change){Object.defineProperty(next,name,Object.getOwnPropertyDescriptor(record,name));continue}let done=false,value;Object.defineProperty(next,name,{enumerable:true,get(){if(!done){value=change(record[name]);done=true}return value}})}
  if(missing===2)for(const name of absent)next[name]=null
  return next
 }
 periods['Binary.Range']=nil((data,offset,count)=>{const all=binary(data),size=Math.max(0,Math.min(count??Infinity,all.length-offset));valid(Number.isInteger(offset)&&offset>=0&&(count==null||Number.isInteger(count)&&count>=0),'Binary range out of bounds');return all.slice(offset,offset+size)})
 periods['Binary.Split']=(data,size)=>{valid(Number.isInteger(size)&&size>0,'Positive page size required');const all=binary(data);return Array.from({length:Math.ceil(all.length/size)},(_,i)=>all.slice(i*size,(i+1)*size))}
 periods['Binary.ApproximateLength']=nil(data=>binary(data).length)
 periods['Binary.Buffer']=nil(data=>binary(data).slice())
 const formats=new WeakMap
 const layout=(size,read)=>{const apply=(x,...extra)=>{valid(!extra.length,'Unsupported overload');return read(binary(x),{at:0},false)};formats.set(apply,{size,read});return apply}
 const shape=f=>{const found=formats.get(f);valid(found,'Unsupported binary format');return found}
 const count=n=>{valid(Number.isInteger(n)&&n>=0&&n<=1000000,'Count required');return n}
 const consume=(all,cursor,n)=>{valid(cursor.at+n<=all.length,'Binary too short');const from=cursor.at;cursor.at+=n;return from}
 const number=(size,method)=>layout(size,(all,cursor,little)=>{const at=consume(all,cursor,size),got=new DataView(all.buffer,all.byteOffset+at,size)[method](0,little);if(typeof got!=='bigint')return got;const whole=Number(got);valid(Number.isSafeInteger(whole),'Integer exceeds safe precision');return whole})
 for(const [name,size,method] of [['Byte',1,'getUint8'],['UnsignedInteger16',2,'getUint16'],['UnsignedInteger32',4,'getUint32'],['UnsignedInteger64',8,'getBigUint64'],['SignedInteger16',2,'getInt16'],['SignedInteger32',4,'getInt32'],['SignedInteger64',8,'getBigInt64'],['Single',4,'getFloat32'],['Double',8,'getFloat64']])periods['BinaryFormat.'+name]=number(size,method)
 periods['ByteOrder.LittleEndian']=0
 periods['ByteOrder.BigEndian']=1
 const extent=length=>{if(typeof length==='number'){valid(Number.isInteger(length)&&length>=0,'Length required');return {size:length,read:()=>length}}const counter=shape(length);valid(counter.size!==null,'Fixed-size length required');return {size:null,read:(all,cursor,little)=>{const found=counter.read(all,cursor,little);valid(Number.isInteger(found)&&found>=0,'Length required');return found}}}
 periods['BinaryFormat.ByteOrder']=(format,order)=>{const inner=shape(format);valid(order===0||order===1,'Invalid byte order');return layout(inner.size,(all,cursor)=>inner.read(all,cursor,order===0))}
 periods['BinaryFormat.Binary']=length=>{const span=length==null?{size:null,read:(all,cursor)=>all.length-cursor.at}:extent(length);return layout(span.size,(all,cursor,little)=>{const total=span.read(all,cursor,little),from=consume(all,cursor,total);return all.slice(from,from+total)})}
 periods['BinaryFormat.Text']=(length,encoding)=>{const span=extent(length);valid(encoding==null||[1200,1201,20127,65001].includes(encoding),'Unsupported text encoding');return layout(span.size,(all,cursor,little)=>{const total=span.read(all,cursor,little),from=consume(all,cursor,total),part=all.subarray(from,from+total);valid(encoding!==20127||part.every(byte=>byte<128),'Invalid ASCII');const label=encoding===1200?'utf-16le':encoding===1201?'utf-16be':encoding==null&&part[0]===255&&part[1]===254?'utf-16le':encoding==null&&part[0]===254&&part[1]===255?'utf-16be':'utf-8';return new TextDecoder(label,{fatal:true}).decode(part)})}
 periods['BinaryFormat.List']=(format,until)=>{const item=shape(format),counter=formats.get(until),fixed=typeof until==='number'
  valid(fixed||until==null||typeof until==='function','Unsupported list condition')
  return layout(fixed&&item.size!==null?item.size*count(until):null,(all,cursor,little)=>{const got=[];const one=()=>{valid(got.length<1000000,'List too long');got.push(item.read(all,cursor,little))}
   if(fixed||counter){let left=count(fixed?until:counter.read(all,cursor,little));while(left--)one()}else while(cursor.at<all.length){const before=cursor.at;one();valid(cursor.at>before,'Item reads no data');if(until&&!until(got.at(-1)))break}
   return got})}
 periods['BinaryFormat.Record']=record=>{const fields=Object.keys(record).map(name=>{const spec=record[name];return [name,typeof spec==='function'?shape(spec):{size:0,read:()=>spec}]})
  return layout(fields.every(([,f])=>f.size!==null)?fields.reduce((sum,[,f])=>sum+f.size,0):null,(all,cursor,little)=>Object.fromEntries(fields.map(([name,f])=>[name,f.read(all,cursor,little)])))}
 const typePlain=t=>t&&typeof t==='object'&&!t.fields&&!t.shape&&!t.item?t.type:t
 const needType=(t,base)=>{valid((typeof t==='string'?t:t?.type)===base,'A '+base+' type is required');return t}
 const typeColumns=t=>{valid(needType(t,'table').fields,'Table type has no column list');return t.fields}
 periods['Type.ListItem']=t=>typePlain(needType(t,'list').item)??'any'
 periods['Type.RecordFields']=t=>Object.fromEntries((needType(t,'record').shape??[]).map(f=>[f.name,{Type:typePlain(f.type),Optional:f.optional}]))
 periods['Type.IsOpenRecord']=t=>needType(t,'record').open??true
 periods['Type.OpenRecord']=t=>({type:'record',shape:needType(t,'record').shape??[],open:true})
 periods['Type.ClosedRecord']=t=>({type:'record',shape:needType(t,'record').shape??[],open:false})
 periods['Type.TableRow']=t=>({type:'record',open:false,shape:typeColumns(t).map(c=>({name:c.name,type:{type:c.spec.name},optional:false}))})
 periods['Type.TableColumn']=(t,name)=>{const found=typeColumns(t).find(c=>c.name===name);valid(found,'Column not found: '+name);return found.spec.name}
 periods['Lines.ToBinary']=(lines,separator='\r\n')=>{valid(Array.isArray(lines)&&lines.every(line=>typeof line==='string')&&typeof separator==='string','Text lines required');return new TextEncoder().encode(lines.map(line=>line+separator).join(''))}
 periods['BinaryFormat.Null']=layout(0,()=>null)
 periods['BinaryFormat.Transform']=(format,change)=>{const inner=shape(format);valid(typeof change==='function','Transform function required');return layout(inner.size,(all,cursor,little)=>change(inner.read(all,cursor,little)))}
 Object.assign(out,periods,{
  'DateTime.LocalNow':now,'DateTime.FixedLocalNow':now,
  'QuoteStyle.None':0,'QuoteStyle.Csv':1,
  'Splitter.SplitTextByDelimiter':(d,style=1)=>x=>quotedSplit(x,d,style),
  'Splitter.SplitTextByEachDelimiter':(ds,style=1,fromEnd=false)=>x=>{const s=String(x??''),result=[];let rest=s;if(fromEnd){for(let i=ds.length-1;i>=0;i--){const at=rest.lastIndexOf(ds[i]);if(at<0)break;result.unshift(rest.slice(at+ds[i].length));rest=rest.slice(0,at)}result.unshift(rest)}else{for(const d of ds){const at=rest.indexOf(d);if(at<0)break;result.push(rest.slice(0,at));rest=rest.slice(at+d.length)}result.push(rest)}return result},
  'Splitter.SplitTextByPositions':positions=>x=>cutAt(String(x??''),positions),
  'Splitter.SplitTextByLengths':lengths=>x=>{const s=String(x??'');let at=0;return lengths.map(n=>s.slice(at,at+=n))},
  'Splitter.SplitTextByRepeatedLengths':n=>{valid(Number.isInteger(n)&&n>0,'Positive length required');return x=>{const s=String(x??''),result=[];for(let i=0;i<s.length;i+=n)result.push(s.slice(i,i+n));return result}},
  'Splitter.SplitTextByWhitespace':()=>x=>String(x??'').split(/\s+/).filter(Boolean),
  'Splitter.SplitTextByCharacterTransition':(before,after)=>{const a=oneOf(before),b=oneOf(after);return x=>{const s=String(x??'');if(!s)return [''];const result=[];let start=0;for(let i=1;i<s.length;i++)if(predicate(a(s[i-1]))&&predicate(b(s[i]))){result.push(s.slice(start,i));start=i}result.push(s.slice(start));return result}},
  'Combiner.CombineTextByDelimiter':(d,style=0)=>xs=>xs.filter(v=>v!=null).map(v=>csvCell(v,d,style)).join(d),
  'Table.SplitColumn':(a,k,split,names,missing=null,...extra)=>{if(extra.length)throw Error('Unsupported SplitColumn options');a.check(k);const parts=a.r.map(x=>split(x[k]??null));if(names===undefined||typeof names==='number'){const width=names??parts.reduce((n,p)=>Math.max(n,p.length),1);valid(Number.isInteger(width)&&width>0&&width<=500,'Unsupported column count');names=Array.from({length:width},(_,i)=>k+'.'+(i+1))}const columns=a.c.flatMap(v=>v===k?names:[v]);valid(new Set(columns).size===columns.length,'Duplicate column name');return new Tbl(columns,a.r.map((x,i)=>{const row={};for(const name of a.c)if(name!==k)Object.defineProperty(row,name,Object.getOwnPropertyDescriptor(x,name)??{value:null,enumerable:true});names.forEach((name,j)=>row[name]=parts[i][j]??missing);return row}),mapObj(columns,name=>names.includes(name)?'text':a.t[name]??'any'))},
  'Table.ToList':(a,combine=xs=>xs.map(v=>v==null?'':text(v)).join(','))=>a.r.map(x=>combine(a.c.map(k=>x[k]??null))),
  'Record.FromTable':a=>{a.check(['Name','Value']);const fields=Object.create(null);for(const x of a.r){valid(typeof x.Name==='string'&&!own(fields,x.Name),'Duplicate or invalid field name');Object.defineProperty(fields,x.Name,{enumerable:true,get:()=>x.Value})}return fields},
  'Table.ColumnsOfType':(a,types)=>a.c.filter(k=>types.includes(a.t[k]??'any')),
  'Table.AddKey':(a,columns,primary)=>{a.check(arr(columns));valid(typeof primary==='boolean','Primary flag required');return a},
  'Value.Type':x=>x===null?'null':x instanceof Tbl?'table':Array.isArray(x)?'list':x instanceof Uint8Array?'binary':x instanceof Date?(x.getHours()||x.getMinutes()||x.getSeconds()?'datetime':'date'):x.$kind??({number:'number',string:'text',boolean:'logical',function:'function',object:'record'})[typeof x],
  'BinaryEncoding.Base64':0,'BinaryEncoding.Hex':1,'Compression.GZip':0,'Compression.Deflate':1,
  'Binary.FromText':nil((s,encoding=0)=>{if(encoding===1){valid(/^(?:[0-9a-fA-F]{2})*$/.test(s),'Invalid hexadecimal text');return Uint8Array.from(s.match(/../g)??[],h=>parseInt(h,16))}try{return base64(s)}catch{return fail('Invalid base64 text')}}),
  'Binary.ToText':nil((bytes,encoding=0)=>{valid(bytes instanceof Uint8Array,'Binary required');if(encoding===1)return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s)}),
  'Binary.Decompress':nil((bytes,kind)=>{valid(bytes instanceof Uint8Array&&[0,1].includes(kind),'Unsupported compression');return inflate(bytes,kind===0)})
 })
 const shaped=(c,width)=>c==null?cols(width):typeof c==='number'?cols(c):Array.isArray(c)?c:c.fields?c.fields.map(f=>f.name):fail('Unsupported column specification')
 const typed=(t,c)=>{if(c?.fields)t.t=rec(c.fields.map(f=>[f.name,f.spec.name]));return t}
 Object.assign(out,{
  'Table.FromRows':(r,c)=>typed(fromRows(shaped(c,r[0]?.length||0),r),c),
  'Table.FromRecords':(r,c,missing=0)=>{valid([0,1,2].includes(missing),'Invalid MissingField');if(missing===2){const names=c==null?Object.keys(r[0]??{}):shaped(c);r=r.map(x=>Object.fromEntries(names.map(k=>[k,Object.hasOwn(x,k)?x[k]:null])))}return c==null?records(r):typed(records(r).select(shaped(c)),c)},
  'Table.FromColumns':(columns,c)=>{const names=shaped(c,columns.length);valid(names.length===columns.length,'Column count mismatch');const height=Math.max(0,...columns.map(x=>x.length));return typed(fromRows(names,Array.from({length:height},(_,i)=>columns.map(x=>x[i]??null))),c)},
  'Table.FromList':(list,split,c,missing=null,extra=null)=>{if(extra!==null&&extra!==0)throw Error('Unsupported extra values option');const rows=list.map(x=>split?split(x):[x]),names=shaped(c,rows.reduce((n,x)=>Math.max(n,x.length),1));return typed(fromRows(names,rows.map(x=>names.map((_,i)=>x[i]??missing))),c)}
 })
 const integer=(x,low=0)=>{valid(Number.isSafeInteger(x)&&x>=low,'Whole number out of range');return x}
 const bits=op=>(a,b)=>a===null||b===null?null:Number(op(BigInt(integer(a,-Number.MAX_SAFE_INTEGER)),BigInt(integer(b,-Number.MAX_SAFE_INTEGER))))
 const factorial=n=>{integer(n);valid(n<=170,'Factorial is too large');let r=1;for(let i=2;i<=n;i++)r*=i;return r}
 const narrow=(low,high)=>(x,c)=>{if(x===null)return null;const n=round(out['Number.From'](x,c),0);if(n===null)return null;valid(n>=low&&n<=high,'Number out of range');return n}
 const stepped=(start,step,i)=>{const delta=span(step)*i;if(start instanceof Date)return new Date(start.getTime()+delta*1000);if(start&&start.$kind==='time'){const t=((start.hour*3600+start.minute*60+start.second+delta)%86400+86400)%86400;return clock(Math.floor(t/3600),Math.floor(t%3600/60),t%60)}if(start&&start.$kind==='duration')return stamp('duration',{seconds:start.seconds+delta});return fail('Unsupported sequence start')}
 const series=(start,count,step)=>{integer(count);if(count>1000000)refuseLimit('Sequence too long');return Array.from({length:count},(_,i)=>stepped(start,step,i))}
 const same2=(a,b)=>eq(a,b)
 const anyRow=(a,row)=>a.r.some(x=>matches(x,row))
 const timeOf=x=>x instanceof Date?clock(x.getHours(),x.getMinutes(),x.getSeconds()+x.getMilliseconds()/1000):x&&x.$kind==='time'?x:fail('Time required')
 const span=x=>x&&x.$kind==='duration'?x.seconds:fail('Duration required')
 const two=n=>String(Math.floor(n)).padStart(2,'0')
 const durationParts=x=>{const total=span(x),sign=total<0?-1:1,abs=Math.abs(total);return {Days:sign*Math.floor(abs/86400),Hours:sign*Math.floor(abs%86400/3600),Minutes:sign*Math.floor(abs%3600/60),Seconds:sign*(abs%60)}}
 Object.assign(out,{
  'List.DateTimes':series,'List.Times':series,'List.Durations':series,
  'List.Covariance':(a,b)=>{const x=numbersOf(a),y=numbersOf(b);valid(x.length===y.length&&x.length>0,'Lists must have the same nonzero length');const mx=x.reduce((p,q)=>p+q,0)/x.length,my=y.reduce((p,q)=>p+q,0)/y.length;return x.reduce((p,v,i)=>p+(v-mx)*(y[i]-my),0)/x.length},
  'List.FindText':(xs,find)=>xs.filter(x=>typeof x==='string'&&x.includes(find)),
  'List.MatchesAll':(xs,f)=>xs.every(x=>predicate(f(x))),'List.MatchesAny':(xs,f)=>xs.some(x=>predicate(f(x))),
  'List.MaxN':(xs,n)=>head(xs.filter(x=>x!==null).sort((a,b)=>compare(b,a)),n),'List.MinN':(xs,n)=>head(xs.filter(x=>x!==null).sort(compare),n),
  'List.RemoveMatchingItems':(xs,drop)=>xs.filter(x=>!drop.some(y=>same2(x,y))),
  'List.RemoveRange':(xs,offset,n=1)=>{at(offset,xs.length);at(n,xs.length-offset);return [...xs.slice(0,offset),...xs.slice(offset+n)]},
  'List.ReplaceMatchingItems':(xs,pairs)=>xs.map(x=>{const found=pairs.find(p=>same2(p[0],x));return found?found[1]:x}),
  'List.ReplaceValue':(xs,before,after,replacer)=>xs.map(x=>replacer(x,before,after)),
  'List.SingleOrDefault':(xs,d=null)=>{valid(xs.length<2,'There were too many elements in the enumeration');return xs.length?xs[0]:d},
  'List.PositionOfAny':(xs,values)=>xs.findIndex(x=>values.some(v=>same2(x,v))),
  'List.Alternate':(xs,count,keep,offset=0)=>{integer(count,1);integer(offset);if(keep===undefined||keep===null)return [...xs.slice(0,offset),...xs.slice(offset+count)];integer(keep,1);const result=xs.slice(0,offset);for(let i=offset+count;i<xs.length;i+=count+keep)result.push(...xs.slice(i,i+keep));return result},
  'Character.FromNumber':nil(n=>{integer(n);valid(n<=1114111,'Invalid character number');return String.fromCodePoint(n)}),
  'Character.ToNumber':nil(c=>{valid(typeof c==='string'&&c.length>0,'Character required');return c.codePointAt(0)}),
  'Number.Factorial':nil(factorial),
  'Number.Permutations':(n,k)=>{if(n===null||k===null)return null;integer(n);integer(k);valid(k<=n,'Selection exceeds the set');let r=1;for(let i=n-k+1;i<=n;i++)r*=i;return r},
  'Number.Combinations':(n,k)=>{if(n===null||k===null)return null;integer(n);integer(k);valid(k<=n,'Selection exceeds the set');let r=1;for(let i=1;i<=Math.min(k,n-k);i++)r=r*(n-i+1)/i;return Math.round(r)},
  'Number.BitwiseAnd':bits((a,b)=>a&b),'Number.BitwiseOr':bits((a,b)=>a|b),'Number.BitwiseXor':bits((a,b)=>a^b),
  'Number.BitwiseShiftLeft':bits((a,b)=>{if(b<0n||b>63n)fail('Shift out of range');return a<<b}),'Number.BitwiseShiftRight':bits((a,b)=>{if(b<0n||b>63n)fail('Shift out of range');return a>>b}),
  'Number.BitwiseNot':nil(a=>-integer(a,-Number.MAX_SAFE_INTEGER)-1),
  'Number.Sin':numberOnly(Math.sin),'Number.Cos':numberOnly(Math.cos),'Number.Tan':numberOnly(Math.tan),'Number.Asin':numberOnly(Math.asin),'Number.Acos':numberOnly(Math.acos),'Number.Atan':numberOnly(Math.atan),'Number.Sinh':numberOnly(Math.sinh),'Number.Cosh':numberOnly(Math.cosh),'Number.Tanh':numberOnly(Math.tanh),
  'Number.Atan2':(y,x)=>y===null||x===null?null:Math.atan2(y,x),
  'Byte.From':narrow(0,255),'Int8.From':narrow(-128,127),'Single.From':(x,c)=>x===null?null:Math.fround(out['Number.From'](x,c)),'Decimal.From':(x,c)=>out['Number.From'](x,c),
  'Currency.From':(x,c)=>x===null?null:round(out['Number.From'](x,c),4),'Percentage.From':(x,c)=>typeof x==='string'&&/%\s*$/.test(x)?out['Number.From'](x.replace(/%\s*$/,''),c)/100:out['Number.From'](x,c),
  'Date.AddQuarters':nil((x,n)=>(out['Date.AddMonths']??lib['Date.AddMonths'])(x,integer(n,-120000)*3)),
  'Date.IsLeapYear':nil(x=>new Date(day(x).getFullYear(),1,29).getMonth()===1),
  'Date.WeekOfMonth':nil((x,first=0)=>{const start=calendar(day(x).getFullYear(),x.getMonth()+1,1);return Math.floor((x.getDate()-1+(start.getDay()-first+7)%7)/7)+1}),
  'Date.ToRecord':nil(x=>({Year:day(x).getFullYear(),Month:x.getMonth()+1,Day:x.getDate()})),
  'DateTime.ToRecord':nil(x=>({Year:day(x).getFullYear(),Month:x.getMonth()+1,Day:x.getDate(),Hour:x.getHours(),Minute:x.getMinutes(),Second:x.getSeconds()})),
  'DateTime.Time':nil(timeOf),
  'DateTime.ToText':(x,options,culture)=>{if(x===null)return null;if(options&&typeof options==='object'){culture=options.Culture??culture;options=options.Format}if(culture!=null&&culture!=='en-US')throw Error('Unsupported date culture: '+culture);const d=day(x),values={yyyy:d.getFullYear(),MM:two(d.getMonth()+1),dd:two(d.getDate()),HH:two(d.getHours()),mm:two(d.getMinutes()),ss:two(d.getSeconds()),M:d.getMonth()+1,d:d.getDate(),H:d.getHours()};if(options==null)return `${values.yyyy}-${values.MM}-${values.dd}T${values.HH}:${values.mm}:${values.ss}`;return options.replace(/([A-Za-z])\1*/g,token=>{if(!(token in values))throw Error('Unsupported date format: '+token);return values[token]})},
  'Time.FromText':nil(s=>{if(!s.trim())return null;const m=/^(\d{1,2}):(\d\d)(?::(\d\d(?:\.\d+)?))?\s*([AaPp][Mm])?$/.exec(s.trim());valid(m,'Unsupported time text: '+s);let hour=+m[1];if(m[4]){valid(hour>=1&&hour<=12,'Invalid time');hour=hour%12+(/p/i.test(m[4])?12:0)}return clock(hour,+m[2],+(m[3]??0))}),
  'Time.ToText':(x,options)=>{if(x===null)return null;const t=timeOf(x);if(options&&typeof options==='object')options=options.Format;if(options==null)return `${two(t.hour)}:${two(t.minute)}:${two(t.second)}`;const values={HH:two(t.hour),H:t.hour,hh:two(t.hour%12||12),h:t.hour%12||12,mm:two(t.minute),ss:two(t.second),tt:t.hour<12?'AM':'PM'};return options.replace(/([A-Za-z])\1*/g,token=>{if(!(token in values))throw Error('Unsupported time format: '+token);return values[token]})},
  'Time.ToRecord':nil(x=>{const t=timeOf(x);return {Hour:t.hour,Minute:t.minute,Second:t.second}}),
  'Time.StartOfHour':nil(x=>{if(x instanceof Date){const d=new Date(x);d.setMinutes(0,0,0);return d}return clock(timeOf(x).hour,0,0)}),
  'Time.EndOfHour':nil(x=>{if(x instanceof Date){const d=new Date(x);d.setMinutes(59,59,999);return d}return clock(timeOf(x).hour,59,59.999)}),
  'Duration.ToRecord':nil(durationParts),
  'Duration.ToText':nil(x=>{const p=durationParts(x),sign=span(x)<0?'-':'',abs=v=>Math.abs(v),s=abs(p.Seconds);return sign+(p.Days?abs(p.Days)+'.':'')+two(abs(p.Hours))+':'+two(abs(p.Minutes))+':'+(s<10?'0':'')+s}),
  'Duration.FromText':nil(s=>{if(!s.trim())return null;const m=/^(-)?(?:(\d+)\.)?(\d{1,2}):(\d\d)(?::(\d\d(?:\.\d+)?))?$/.exec(s.trim());valid(m&&+m[3]<24&&+m[4]<60&&+(m[5]??0)<60,'Unsupported duration text: '+s);return stamp('duration',{seconds:(m[1]?-1:1)*(+(m[2]??0)*86400+ +m[3]*3600+ +m[4]*60+ +(m[5]??0))})}),
  'Record.ToList':x=>Object.keys(x).map(k=>x[k]),
  'Value.Equals':(a,b)=>eq(a,b),'Value.NullableEquals':(a,b)=>a===null||b===null?null:eq(a,b),'Value.Compare':(a,b)=>Math.sign(compare(a,b)),
  'Comparer.Equals':(comparer,a,b)=>comparer(a,b)===0,
  'Lines.ToText':(lines,separator='\r\n')=>lines.map(x=>x+separator).join(''),
  'Lines.FromBinary':nil(bytes=>out['Lines.FromText'](new TextDecoder('utf-8',{fatal:true}).decode(bytes))),
  'Json.FromValue':value=>{const plain=(v,depth)=>{if(depth>64)refuseLimit('JSON nesting limit reached');if(v===null||typeof v==='number'||typeof v==='boolean'||typeof v==='string')return v;if(v instanceof Date)return out['DateTime.ToText'](v).replace(/T00:00:00$/,'');if(v instanceof Tbl)return v.r.map(x=>Object.fromEntries(v.c.map(k=>[k,plain(x[k]??null,depth+1)])));if(Array.isArray(v))return v.map(x=>plain(x,depth+1));valid(isRecord(v),'Value cannot be written as JSON');return Object.fromEntries(Object.keys(v).map(k=>[k,plain(v[k],depth+1)]))};return new TextEncoder().encode(JSON.stringify(plain(value,0)))},
  'Uri.EscapeDataString':s=>encodeURIComponent(s).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase()),
  'Table.StopFolding':a=>a,
  'Table.AlternateRows':(a,offset,skip,take)=>{integer(offset);integer(skip,1);integer(take);return a.rows(out['List.Alternate'](a.r,skip,take||undefined,offset))},
  'Table.CombineColumnsToRecord':(a,name,columns,...extra)=>{if(extra.length)throw Error('Unsupported record options');a.check(columns);const kept=a.c.filter(k=>!columns.includes(k));valid(!kept.includes(name),'Duplicate column: '+name);kept.splice(Math.min(...columns.map(k=>a.c.indexOf(k))),0,name);return new Tbl(kept,a.r.map(x=>mapObj(kept,k=>k===name?mapObj(columns,c=>x[c]??null):x[k]??null)),mapObj(kept,k=>k===name?'record':a.t[k]??'any'))},
  'Table.ContainsAll':(a,rows)=>arr(rows).every(row=>anyRow(a,row)),'Table.ContainsAny':(a,rows)=>arr(rows).some(row=>anyRow(a,row)),
  'Table.FirstValue':(a,d=null)=>a.r.length&&a.c.length?a.r[0][a.c[0]]??null:d,
  'Table.FromValue':v=>v instanceof Tbl?v:Array.isArray(v)?fromRows(['Value'],v.map(x=>[x])):isRecord(v)?lib['Record.ToTable'](v):fromRows(['Value'],[[v]]),
  'Table.IsDistinct':(a,columns)=>{const keys=columns===undefined?a.c:arr(columns);a.check(keys);return distinct(a.r.map(x=>mapObj(keys,k=>x[k]??null))).length===a.r.length},
  'Table.MatchesAllRows':(a,f)=>a.r.every(x=>predicate(f(x))),'Table.MatchesAnyRows':(a,f)=>a.r.some(x=>predicate(f(x))),
  'Table.PrefixColumns':(a,prefix)=>out['Table.TransformColumnNames'](a,name=>prefix+'.'+name),
  'Table.Profile':(a,...extra)=>{if(extra.length)throw Error('Unsupported profile aggregates');return new Tbl(['Column','Min','Max','Average','StandardDeviation','Count','NullCount','DistinctCount'],a.c.map(k=>{const all=a.r.map(x=>x[k]??null),present=all.filter(x=>x!==null),numeric=present.length>0&&present.every(x=>typeof x==='number'),ordered=present.every(x=>typeof x==='number'||typeof x==='string'||x instanceof Date)&&present.length>0,sorted=ordered?present.slice().sort(compare):[],mean=numeric?present.reduce((p,q)=>p+q,0)/present.length:null;return {Column:k,Min:sorted[0]??null,Max:sorted.at(-1)??null,Average:mean,StandardDeviation:numeric?out['List.StandardDeviation'](present):null,Count:all.length,NullCount:all.length-present.length,DistinctCount:distinct(all).length}}))},
  'Table.RemoveMatchingRows':(a,rows,by)=>{const names=by==null?null:arr(by);if(names)a.check(names);const drop=arr(rows).map(row=>names?Object.fromEntries(names.map(k=>[k,row[k]])):row);const shapes=new Map;for(const row of drop){valid(isRecord(row),'Record required');const fields=Object.keys(row).sort(),id=JSON.stringify(fields);if(!shapes.has(id))shapes.set(id,{fields,seen:new Set});shapes.get(id).seen.add(key(row,fields))}const list=[...shapes.values()];return a.rows(a.r.filter(x=>!list.some(({fields,seen})=>fields.every(k=>own(x,k))&&seen.has(key(x,fields)))))},
  'Table.ReplaceMatchingRows':(a,pairs)=>{if(pairs.length===2&&!Array.isArray(pairs[0]))pairs=[pairs];return a.rows(a.r.map(x=>{const found=pairs.find(p=>matches(x,p[0]));return found?found[1]:x}))},
  'Table.ReplaceRows':(a,offset,n,rows)=>out['Table.InsertRows'](out['Table.RemoveRows'](a,offset,n),offset,rows),
  'Table.SingleRow':a=>{valid(a.r.length===1,'Expected exactly one row');return a.r[0]},
  'Table.Split':(a,n)=>{integer(n,1);const pages=[];for(let i=0;i<a.r.length;i+=n)pages.push(a.rows(a.r.slice(i,i+n)));return pages},
  'Table.Partition':(a,column,count,hash)=>{a.check(column);integer(count,1);if(count>10000)refuseLimit('Too many partitions');const parts=Array.from({length:count},()=>[]);for(const x of a.r)parts[((integer(hash(x[column]),-Number.MAX_SAFE_INTEGER)%count)+count)%count].push(x);return parts.map(rows=>a.rows(rows))},
  'Table.AddJoinColumn':(a,key,other,otherKey,name)=>lib['Table.NestedJoin'](a,key,typeof other==='function'?other():other,otherKey,name)
 })
 const zoned=(local,offset)=>{valid(Number.isInteger(offset)&&Math.abs(offset)<=840,'Invalid offset');return stamp('datetimezone',{local,offset})}
 const localOffset=d=>-d.getTimezoneOffset()
 const instant=x=>kind(x,'datetimezone').local.getTime()-x.offset*60000
 const atOffset=(ms,offset)=>zoned(new Date(ms+offset*60000),offset)
 const zoneFrom=x=>{if(x===null||x&&x.$kind==='datetimezone')return x;if(x instanceof Date)return zoned(x,localOffset(x));if(typeof x==='number'){const d=fromSerial(x);return zoned(d,localOffset(d))}valid(typeof x==='string','Unsupported DateTimeZone.From value');if(!x.trim())return null;const m=/^(.*?)(Z|[+-]\d\d:?\d\d)?$/i.exec(x.trim()),local=toDateTime(m[1]);if(!m[2])return zoned(local,localOffset(local));if(/z/i.test(m[2]))return zoned(local,0);const digits=m[2].replace(':','');return zoned(local,(digits[0]==='-'?-1:1)*(+digits.slice(1,3)*60+ +digits.slice(3)))}
 const fileTime=n=>{valid(typeof n==='number'&&n>=0,'Invalid file time');return new Date(n/10000-11644473600000)}
 const utcNow=()=>atOffset(Date.now(),0)
 const zoneNow=()=>{const d=new Date;return zoned(d,localOffset(d))}
 const rounding=mode=>{if(mode===undefined||mode===null||mode===4)return undefined;valid([0,1,2,3].includes(mode),'Unsupported rounding mode');return y=>{const low=Math.floor(y);if(y-low!==0.5)return Math.round(y);return mode===0?low+1:mode===1?low:mode===2?(y>0?low+1:low):(y>0?low:low+1)}}
 const occurrences=(found,mode=0)=>{valid([0,1,2].includes(mode),'Unsupported occurrence option');return mode===2?found:found.length?found[mode?found.length-1:0]:-1}
 const decoders={65001:'utf-8',1200:'utf-16le',1201:'utf-16be',20127:'windows-1252',1250:'windows-1250',1251:'windows-1251',1252:'windows-1252',1256:'windows-1256'}
 const codec=(encoding=65001)=>{const label=decoders[encoding];if(!label)throw Error('Unsupported text encoding: '+encoding);return label}
 const encode=(s,encoding=65001,bom=false)=>{const label=codec(encoding);let bytes
  if(label==='utf-8')bytes=new TextEncoder().encode(s)
  else if(label.startsWith('utf-16')){bytes=new Uint8Array(s.length*2);const view=new DataView(bytes.buffer);for(let i=0;i<s.length;i++)view.setUint16(i*2,s.charCodeAt(i),label==='utf-16le')}
  else{const table=new TextDecoder(label).decode(Uint8Array.from({length:encoding===20127?128:256},(_,i)=>i)),back=new Map([...table].map((c,i)=>[c,i]));bytes=Uint8Array.from(s,c=>back.get(c)??63)}
  const mark=bom?label==='utf-8'?[239,187,191]:label==='utf-16le'?[255,254]:label==='utf-16be'?[254,255]:[]:[]
  return mark.length?Uint8Array.from([...mark,...bytes]):bytes}
 const literal=(v,depth=0)=>{if(depth>64)refuseLimit('Literal nesting limit reached');if(v===null)return 'null';if(typeof v==='boolean')return String(v);if(typeof v==='number')return Number.isNaN(v)?'#nan':v===Infinity?'#infinity':v===-Infinity?'-#infinity':String(v);if(typeof v==='string')return '"'+v.replace(/#\(/g,'#(#)(').replace(/"/g,'""').replace(/\r/g,'#(cr)').replace(/\n/g,'#(lf)').replace(/\t/g,'#(tab)')+'"';if(v instanceof Date)return v.getHours()||v.getMinutes()||v.getSeconds()?`#datetime(${v.getFullYear()}, ${v.getMonth()+1}, ${v.getDate()}, ${v.getHours()}, ${v.getMinutes()}, ${v.getSeconds()})`:`#date(${v.getFullYear()}, ${v.getMonth()+1}, ${v.getDate()})`;if(Array.isArray(v))return '{'+v.map(x=>literal(x,depth+1)).join(', ')+'}';valid(isRecord(v),'Value has no literal form');return '['+Object.keys(v).map(k=>identifier(k)+' = '+literal(v[k],depth+1)).join(', ')+']'}
 const identifier=name=>/^[\p{L}_][\p{L}\p{N}_]*$/u.test(name)?name:'#"'+name.replace(/"/g,'""')+'"'
 const guid=()=>globalThis.crypto.randomUUID()
 const queryString=record=>Object.keys(record).map(k=>out['Uri.EscapeDataString'](k)+'='+out['Uri.EscapeDataString'](String(record[k]))).join('&')
 const typeNames={'Any.Type':'any','Text.Type':'text','Number.Type':'number','Logical.Type':'logical','Date.Type':'date','DateTime.Type':'datetime','DateTimeZone.Type':'datetimezone','Time.Type':'time','Duration.Type':'duration','Binary.Type':'binary','List.Type':'list','Record.Type':'record','Table.Type':'table','Function.Type':'function','Null.Type':'null','None.Type':'none','Type.Type':'type','Int8.Type':'Int64.Type','Int16.Type':'Int64.Type','Int32.Type':'Int64.Type','Byte.Type':'Int64.Type','Single.Type':'number','Double.Type':'number','Decimal.Type':'number','Character.Type':'text','Guid.Type':'text','Uri.Type':'text','Password.Type':'text'}
 const ranked=(a,name,criteria,options)=>{
  if(options!=null&&(!isRecord(options)||Object.keys(options).some(k=>k!=='RankKind')))throw Error('Unsupported rank options')
  const mode=options?.RankKind??2;valid([0,1,2].includes(mode),'Unsupported rank kind');valid(!a.c.includes(name),'Duplicate column: '+name)
  const order=sorter(a,criteria),rows=a.r.slice().sort(order);let rank=0
  return new Tbl([...a.c,name],rows.map((x,i)=>{if(!i||mode===0||order(rows[i-1],x))rank=mode===1?rank+1:i+1;return withFields(x,[[name,rank]])}),{...a.t,[name]:'Int64.Type'})}
 const percentiles=(xs,at,options)=>{
  if(options!=null&&(!isRecord(options)||Object.keys(options).some(k=>k!=='PercentileMode')))throw Error('Unsupported percentile options')
  const mode=options?.PercentileMode??1;valid([1,2,3,4].includes(mode),'Unsupported percentile mode')
  if(mode===1||mode===4)return percentile(xs,at)
  const sorted=numbersOf(xs).sort((a,b)=>a-b),n=sorted.length
  const one=q=>{valid(typeof q==='number'&&q>=0&&q<=1,'Percentile out of range');if(!n)return null;if(mode===3)return sorted[Math.max(0,Math.ceil(q*n)-1)];const i=q*(n+1)-1;valid(i>=0&&i<=n-1,'Percentile out of range for ExcelExc');const low=Math.floor(i);return sorted[low]+(sorted[Math.min(low+1,n-1)]-sorted[low])*(i-low)}
  return Array.isArray(at)?at.map(one):one(at)}
 Object.assign(out,typeNames,{
  'Number.Round':(x,n=0,mode)=>round(x,n??0,rounding(mode)),
  'Number.Epsilon':Number.MIN_VALUE,'Number.NaN':NaN,'Number.PositiveInfinity':Infinity,'Number.NegativeInfinity':-Infinity,
  'Number.Random':()=>Math.random(),'Number.RandomBetween':(low,high)=>low+Math.random()*(high-low),
  'List.Random':(count,seed)=>{if(seed!==undefined&&seed!==null)throw Error('Unsupported seeded random sequence');valid(Number.isInteger(count)&&count>=0,'Count required');if(count>1000000)refuseLimit('Sequence too long');return Array.from({length:count},()=>Math.random())},
  'Occurrence.First':0,'Occurrence.Last':1,'Occurrence.All':2,
  'RoundingMode.Up':0,'RoundingMode.Down':1,'RoundingMode.AwayFromZero':2,'RoundingMode.TowardZero':3,'RoundingMode.ToEven':4,
  'RankKind.Ordinal':0,'RankKind.Dense':1,'RankKind.Competition':2,
  'PercentileMode.ExcelInc':1,'PercentileMode.ExcelExc':2,'PercentileMode.SqlDisc':3,'PercentileMode.SqlCont':4,
  'ExtraValues.List':0,'ExtraValues.Error':1,'ExtraValues.Ignore':2,
  'JoinAlgorithm.Dynamic':0,'JoinAlgorithm.PairwiseHash':1,'JoinAlgorithm.SortMerge':2,'JoinAlgorithm.LeftHash':3,'JoinAlgorithm.RightHash':4,'JoinAlgorithm.LeftIndex':5,'JoinAlgorithm.RightIndex':6,
  'TextEncoding.Utf8':65001,'TextEncoding.Utf16':1200,'TextEncoding.Unicode':1200,'TextEncoding.BigEndianUnicode':1201,'TextEncoding.Ascii':20127,'TextEncoding.Windows':1252,
  'Culture.Current':activeCulture,
  'Text.FromBinary':nil((bytes,encoding)=>{valid(bytes instanceof Uint8Array,'Binary required');return new TextDecoder(codec(encoding??65001),{fatal:true}).decode(bytes)}),
  'Text.ToBinary':nil((s,encoding,bom=false)=>{valid(typeof s==='string','Text required');return encode(s,encoding??65001,bom===true)}),
  'Text.PositionOf':(s,find,mode,...extra)=>{if(extra.length&&extra[0]!=null)s=s.toLowerCase(),find=find.toLowerCase();if(s===null)return null;const found=[];for(let i=s.indexOf(find);i>=0&&find.length;i=s.indexOf(find,i+find.length))found.push(i);return occurrences(found,mode??0)},
  'List.PositionOf':(xs,value,mode,criteria)=>{if(criteria!=null)throw Error('Unsupported equation criteria');const found=[];xs.forEach((x,i)=>{if(eq(x,value))found.push(i)});return occurrences(found,mode??0)},
  'List.Percentile':percentiles,
  'Table.AddRankColumn':ranked,
  'Table.Join':(a,ak,b,bk,joinKind,algorithm,comparers)=>{if(comparers!=null)throw Error('Unsupported join comparers');return lib['Table.Join'](a,ak,b,bk,joinKind??0)},
  'Table.FromList':(list,split,c,missing=null,extra)=>{const mode=extra??2;valid([0,1,2].includes(mode),'Unsupported extra values option');const rows=list.map(x=>split?split(x):[x]),names=shaped(c,rows.reduce((n,x)=>Math.max(n,x.length),1));return typed(fromRows(names,rows.map(x=>{if(mode===1&&x.length>names.length)fail('There were more values than columns');return names.map((_,i)=>mode===0&&i===names.length-1?x.slice(i):x[i]??missing)})),c)},
  'Splitter.SplitTextByRanges':ranges=>x=>{const s=String(x??'');return ranges.map(r=>s.slice(r[0],r[1]==null?undefined:r[0]+r[1]))},
  'Text.NewGuid':guid,
  'Guid.From':nil(s=>{const t=s.trim(),dashed='[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';valid(new RegExp(`^(?:[0-9a-f]{32}|${dashed}|\\{${dashed}\\}|\\(${dashed}\\))$`,'i').test(t),'Invalid GUID text');return t.replace(/[^0-9a-f]/gi,'').toLowerCase().replace(/^(.{8})(.{4})(.{4})(.{4})/,'$1-$2-$3-$4-')}),
  'Text.InferNumberType':(s,culture)=>Number.isInteger(numeric(s,culture??'en-US'))?'Int64.Type':'number',
  'Uri.BuildQueryString':queryString,
  'Uri.Combine':(base,relative)=>{try{return new URL(relative,base).href}catch{return fail('Invalid URI')}},
  'Uri.Parts':address=>{let u;try{u=new URL(address)}catch{return fail('Invalid URI: '+address)}return {Scheme:u.protocol.slice(0,-1),Host:u.hostname,Port:+u.port||({'http:':80,'https:':443,'ftp:':21})[u.protocol]||0,Path:u.pathname,Query:Object.fromEntries(u.searchParams),Fragment:u.hash.slice(1),UserName:decodeURIComponent(u.username),Password:decodeURIComponent(u.password)}},
  'Expression.Constant':value=>literal(value),'Expression.Identifier':identifier,
  'Table.PositionOfAny':(a,rows,mode,...extra)=>{if(extra.length&&extra[0]!=null)throw Error('Unsupported equation criteria');const found=[];a.r.forEach((x,i)=>{if(rows.some(row=>matches(x,row)))found.push(i)});return occurrences(found,mode??0)},
  'DateTimeZone.From':zoneFrom,'DateTimeZone.FromText':zoneFrom,
  'DateTimeZone.UtcNow':utcNow,'DateTimeZone.FixedUtcNow':utcNow,'DateTimeZone.LocalNow':zoneNow,'DateTimeZone.FixedLocalNow':zoneNow,
  'DateTimeZone.ToUtc':nil(x=>atOffset(instant(x),0)),
  'DateTimeZone.ToLocal':nil(x=>{const at=new Date(instant(x));return zoned(at,localOffset(at))}),
  'DateTimeZone.SwitchZone':nil((x,hours,minutes=0)=>atOffset(instant(x),hours*60+minutes)),
  'DateTimeZone.ToText':nil(x=>stampText(kind(x,'datetimezone'))),
  'DateTimeZone.ToRecord':nil(x=>{const d=kind(x,'datetimezone').local;return {Year:d.getFullYear(),Month:d.getMonth()+1,Day:d.getDate(),Hour:d.getHours(),Minute:d.getMinutes(),Second:d.getSeconds(),ZoneHours:Math.trunc(x.offset/60),ZoneMinutes:x.offset%60}}),
  'DateTime.AddZone':nil((x,hours,minutes=0)=>zoned(day(x),hours*60+minutes)),
  'DateTime.FromFileTime':nil(fileTime),
  'DateTimeZone.FromFileTime':nil(n=>{const d=fileTime(n);return zoned(d,localOffset(d))})
 })
 Object.assign(out,{
  'Value.ReplaceType':(value,type)=>value instanceof Tbl&&type?.fields?new Tbl(value.c,value.r,rec(type.fields.map(f=>[f.name,f.spec.name]))):value,
  'Comparer.FromCulture':(culture,ignoreCase=false)=>{let collator;try{collator=new Intl.Collator(culture,{sensitivity:ignoreCase?'accent':'variant'})}catch{fail('Unsupported culture: '+culture)}return (a,b)=>a===null||b===null?(a===b?0:a===null?-1:1):Math.sign(collator.compare(a,b))},
  'Table.Keys':a=>{a.check([]);return []},'Table.ReplaceKeys':a=>a
 })
 Object.assign(out,{
  '#infinity':Infinity,'#nan':NaN,'Number.IsNaN':x=>Number.isNaN(x),
  'Day.Sunday':0,'Day.Monday':1,'Day.Tuesday':2,'Day.Wednesday':3,'Day.Thursday':4,'Day.Friday':5,'Day.Saturday':6,
  'MissingField.Error':0,'MissingField.Ignore':1,'MissingField.UseNull':2,'GroupKind.Local':0,'GroupKind.Global':1,'RelativePosition.FromStart':0,'RelativePosition.FromEnd':1,
  'Int64.From':whole(53),'Int32.From':whole(32),'Int16.From':whole(16),'Double.From':(x,c)=>out['Number.From'](x,c),
  'Logical.From':x=>x===null?null:typeof x==='boolean'?x:typeof x==='number'?x!==0:lib['Logical.FromText'](x),
  'Date.DayOfWeek':nil((x,first=0)=>{valid(Number.isInteger(first)&&first>=0&&first<7,'Invalid first day');return (day(x).getDay()-first+7)%7}),
  'Date.ToText':formatDate,
  'Text.Trim':trimmer(true,true),'Text.TrimStart':trimmer(true,false),'Text.TrimEnd':trimmer(false,true),
  'Text.BeforeDelimiter':nil((s,d,index)=>{const i=delimiter(s,d,index);return i===undefined?s:s.slice(0,i)}),
  'Text.AfterDelimiter':nil((s,d,index)=>{const i=delimiter(s,d,index);return i===undefined?'':s.slice(i+d.length)}),
  'Text.Format':(format,args)=>format.replace(/#([{\[])([^}\]]*)[}\]]/g,(all,open,name)=>{const k=open==='{'?Number(name):name;valid(args!=null&&own(args,k),'Missing format argument: '+name);const v=args[k];return v===null?'':text(v)}),
  'Lines.FromText':nil(s=>{const lines=s.split(/\r\n|\r|\n/);if(lines.at(-1)==='')lines.pop();return lines}),
  'List.Max':(xs,d=null)=>lib['List.Max'](xs)??d,'List.Min':(xs,d=null)=>lib['List.Min'](xs)??d,
  'List.Distinct':distinct,
  'List.FirstN':head,'List.LastN':tail,'List.Skip':skip,'List.RemoveFirstN':skip,'List.RemoveLastN':drop,
  'Table.FirstN':(a,n)=>a.rows(head(a.r,n)),'Table.LastN':(a,n)=>a.rows(tail(a.r,n)),'Table.Skip':(a,n)=>a.rows(skip(a.r,n)),'Table.RemoveFirstN':(a,n)=>a.rows(skip(a.r,n)),'Table.RemoveLastN':(a,n)=>a.rows(drop(a.r,n)),
  'Table.First':(a,d=null)=>a.r.length?a.r[0]:d,'Table.Last':(a,d=null)=>a.r.length?a.r.at(-1):d,
  'Table.ExpandListColumn':(a,k)=>{a.check(k);const size=a.r.reduce((n,x)=>n+Math.max(1,x[k]?.length??1),0);if(size>2000000)refuseLimit('Expansion row limit reached');return a.rows(a.r.flatMap(x=>{const v=x[k]??null;return (Array.isArray(v)?v.length?v:[null]:[v]).map(item=>({...x,[k]:item}))}))},
  'Table.SelectColumns':(a,cs,missing=0)=>{const names=present(a.c,cs,missing),keep=missing===2?names:names.filter(k=>a.c.includes(k));return new Tbl(keep,a.r.map(x=>pickRow(x,keep)),mapObj(keep,k=>a.t[k]??'any'))},
  'Table.RemoveColumns':(a,cs,missing=0)=>{const names=present(a.c,cs,missing);return lib['Table.SelectColumns'](a,a.c.filter(k=>!names.includes(k)))},
  'Table.RenameColumns':(a,pairs,missing=0)=>{valid([0,1].includes(missing),'Unsupported missing field option');if(typeof pairs[0]==='string')pairs=[pairs];if(missing===1)pairs=pairs.filter(x=>a.c.includes(x[0]));return pairs.length?lib['Table.RenameColumns'](a,pairs):a},
  'Record.SelectFields':(x,keys,missing=0)=>{const names=present(Object.keys(x),keys,missing),fields=Object.create(null);for(const k of names){valid(!own(fields,k),'Duplicate field: '+k);const found=Object.getOwnPropertyDescriptor(x,k);if(found||missing===2)Object.defineProperty(fields,k,found??{value:null,enumerable:true})}return fields},
  'Record.RemoveFields':(x,keys,missing=0)=>{const names=present(Object.keys(x),keys,missing);return lib['Record.RemoveFields'](x,names.filter(k=>own(x,k)))}
 })
 Object.assign(out,{
  'Number.PI':Math.PI,'Number.E':Math.E,
  'Number.IntegerDivide':(a,b)=>{if(a===null||b===null)return null;valid(typeof a==='number'&&typeof b==='number','Number required');if(b===0)refuseLimit('Unsupported division by zero');return Math.trunc(a/b)},
  'List.Difference':(xs,ys)=>{const drop=tally(ys);return xs.filter(x=>{const k=itemKey(x),n=drop.get(k)||0;if(n)drop.set(k,n-1);return !n})},
  'List.Intersect':lists=>{valid(Array.isArray(lists),'List required');return lists.length?lists.slice(1).reduce((a,b)=>takeFrom(a,tally(b)),lists[0].slice()):[]},
  'List.Union':lists=>{valid(Array.isArray(lists),'List required');const result=[],have=new Map;for(const xs of lists){const seen=new Map;valid(Array.isArray(xs),'List required');for(const x of xs){const k=itemKey(x),n=(seen.get(k)||0)+1;seen.set(k,n);if(n>(have.get(k)||0)){have.set(k,n);result.push(x)}}}return result},
  'List.Split':(xs,n)=>{valid(Number.isInteger(n)&&n>0,'Positive page size required');const pages=[];for(let i=0;i<xs.length;i+=n)pages.push(xs.slice(i,i+n));return pages},
  'List.Mode':xs=>{valid(xs.length,'Expected a nonempty list');const m=tally(xs);let best=0,result;for(const x of xs){const n=m.get(itemKey(x));if(n>=best){best=n;result=x}}return result},
  'List.InsertRange':(xs,i,ys)=>{at(i,xs.length);return [...xs.slice(0,i),...ys,...xs.slice(i)]},
  'List.ReplaceRange':(xs,i,n,ys)=>{at(i,xs.length);at(n,xs.length-i);return [...xs.slice(0,i),...ys,...xs.slice(i+n)]},
  'Text.At':nil((s,i)=>{at(i,s.length-1);return s[i]}),
  'Text.Insert':nil((s,i,t)=>{at(i,s.length);return s.slice(0,i)+t+s.slice(i)}),
  'Text.RemoveRange':nil((s,i,n=1)=>{at(i,s.length);at(n,s.length-i);return s.slice(0,i)+s.slice(i+n)}),
  'Text.ReplaceRange':nil((s,i,n,t)=>{at(i,s.length);at(n,s.length-i);return s.slice(0,i)+t+s.slice(i+n)}),
  'Text.PositionOfAny':(s,cs)=>{valid(typeof s==='string'&&Array.isArray(cs),'Text and a list of characters required');for(let i=0;i<s.length;i++)if(cs.includes(s[i]))return i;return -1},
  'Date.StartOfQuarter':nil(x=>quarter(x,false)),'Date.EndOfQuarter':nil(x=>quarter(x,true)),
  'Date.DayOfYear':nil(x=>{const d=day(x);return Math.round((calendar(d.getFullYear(),d.getMonth()+1,d.getDate())-calendar(d.getFullYear(),1,1))/86400000)+1}),
  'Record.RenameFields':(x,pairs)=>{if(typeof pairs[0]==='string')pairs=[pairs];const names=new Map(pairs);for(const k of names.keys())valid(own(x,k),'Missing field: '+k);const fields=Object.create(null);for(const k of Object.keys(x)){const next=names.get(k)??k;valid(!own(fields,next),'Duplicate field: '+next);Object.defineProperty(fields,next,Object.getOwnPropertyDescriptor(x,k))}return fields},
  'Record.ReorderFields':(x,order)=>{for(const k of order)valid(own(x,k),'Missing field: '+k);const keys=Object.keys(x),slots=keys.map(k=>order.includes(k));let next=0;const fields=Object.create(null);keys.forEach((k,i)=>{const name=slots[i]?order[next++]:k;Object.defineProperty(fields,name,Object.getOwnPropertyDescriptor(x,name))});return fields},
  'Table.TransformColumnNames':(a,f)=>{const names=a.c.map(k=>f(k));valid(names.every(k=>typeof k==='string'),'Column names must be text');return new Tbl(names,a.r.map(x=>{const row={};a.c.forEach((k,i)=>Object.defineProperty(row,names[i],Object.getOwnPropertyDescriptor(x,k)??{value:null,enumerable:true}));return row}),mapObj(names,(_,i)=>a.t[a.c[i]]??'any'))},
  'Table.Max':extreme(1),'Table.Min':extreme(-1),
  'Table.RemoveRowsWithErrors':(a,cs)=>{const bad=errorRow(a,cs);return a.rows(a.r.filter(x=>!bad(x)))},
  'Table.SelectRowsWithErrors':(a,cs)=>a.rows(a.r.filter(errorRow(a,cs))),
  'Table.ReplaceErrorValues':(a,pairs)=>{if(typeof pairs[0]==='string')pairs=[pairs];a.check(pairs.map(p=>p[0]));return a.rows(a.r.map(x=>{const row=Object.defineProperties({},Object.getOwnPropertyDescriptors(x));for(const [k,value] of pairs)if(failed(x,k))Object.defineProperty(row,k,{value,enumerable:true,configurable:true,writable:true});return row}))}
 })
 return out
}
const lib={
 'QuoteStyle.None':0,'QuoteStyle.Csv':1,'Order.Ascending':1,'Order.Descending':-1,'Int64.Type':'Int64.Type','Currency.Type':'Currency.Type','Percentage.Type':'Percentage.Type','Number.Type':'number','Text.Type':'text','Date.Type':'date','Replacer.ReplaceValue':(x,a,b)=>eq(x,a)?b:x,'Replacer.ReplaceText':(x,a,b)=>x==null?null:String(x).replaceAll(a,b),
 '#date':(y,m,d)=>new Date(y,m-1,d),'#datetime':(y,m,d,h,i,s)=>new Date(y,m-1,d,h,i,s),'#table':fromRows,'Table.FromRows':(r,c=cols(r[0]?.length||0))=>fromRows(c,r),'Table.FromRecords':(r,c)=>c?records(r).select(c):records(r),'Table.ToRecords':a=>a.r,'Table.ToRows':a=>a.r.map(x=>a.c.map(k=>x[k]??null)),'Table.FromList':(l,f,c=['Column1'])=>fromRows(c,l.map(x=>f?f(x):[x])),'Table.Column':(a,k)=>{try{return a.col(k)}catch(e){if(e.hard)throw e;a.check([k]);const out=new Array(a.r.length);a.r.forEach((x,i)=>Object.defineProperty(out,i,{enumerable:true,configurable:true,get:()=>x[k]??null}));return out}},'Table.ColumnNames':a=>a.c,'Table.RowCount':a=>a.r.length,'Table.ColumnCount':a=>a.c.length,'Table.Buffer':a=>a,
 'Table.SelectRows':(a,f)=>a.rows(a.r.filter(x=>predicate(f(x)))),'Table.SelectColumns':(a,c)=>a.select(c),'Table.RemoveColumns':(a,c)=>a.check(c).select(a.c.filter(k=>!arr(c).includes(k))),'Table.ReorderColumns':(a,c)=>a.select(unique([...c,...a.c])),
 'Table.RenameColumns':(a,p)=>{if(typeof p[0]==='string')p=[p];let b=rec(p);a.check(Object.keys(b));let c=a.c.map(k=>own(b,k)?b[k]:k);return new Tbl(c,a.r.map(x=>{const row={};c.forEach((name,i)=>Object.defineProperty(row,name,Object.getOwnPropertyDescriptor(x,a.c[i])??{value:null,enumerable:true,writable:true,configurable:true}));return row}),mapObj(c,(_,i)=>a.t[a.c[i]]))},
 'Table.AddColumn':(a,k,f,t)=>a.add(k,x=>f(x),t),'Table.AddIndexColumn':(a,k,i=0,d=1)=>a.add(k,(_,j)=>i+d*j,'Int64.Type'),'Table.DuplicateColumn':(a,k,n)=>a.check(k).add(n,x=>x[k],a.t[k]),'Table.TransformColumns':change,'Table.TransformColumnTypes':(a,p)=>change(a,p.map(([k,t])=>[k,x=>convert(x,t),t])),
 'Table.ReplaceValue':(a,b,c,f,ks)=>change(a,ks.map(k=>[k,x=>f(x,b,c),a.t[k]])),'Table.FirstN':(a,n)=>a.rows(a.r.slice(0,n)),'Table.LastN':(a,n)=>a.rows(a.r.slice(Math.max(0,a.r.length-n))),'Table.Skip':(a,n=1)=>a.rows(a.r.slice(n)),'Table.RemoveLastN':(a,n=1)=>a.rows(a.r.slice(0,Math.max(0,a.r.length-n))),'Table.Range':(a,i,n=a.r.length)=>a.rows(a.r.slice(i,i+n)),'Table.ReverseRows':a=>a.rows(a.r.slice().reverse()),'Table.Distinct':(a,c=a.c)=>{if(Array.isArray(c)&&c.length===2&&typeof c[0]==='string'&&typeof c[1]==='function'){a.check([c[0]]);if(a.r.length>20000)throw Object.assign(Error('Too many rows for a custom comparer'),{hard:true});const kept=[];for(const row of a.r)if(!kept.some(k=>c[1](k[c[0]],row[c[0]])===0))kept.push(row);return a.rows(kept)}return a.rows([...groups(a,arr(c)).values()].map(g=>g[0]))},
 'Table.Sort':(a,s)=>{if(typeof s==='function')return a.rows(a.r.slice().sort((x,y)=>compare(s(x),s(y))));if(typeof s==='string')s=[[s,1]];else if(typeof s[0]==='string')s=[s];a.check(s.map(p=>p[0]));return a.rows(a.r.slice().sort((x,y)=>{for(let [k,d=1] of s){let v=compare(x[k],y[k]);if(v)return d*v}return 0}))},
 'Table.Combine':l=>new Tbl(unique(l.flatMap(a=>a.c)),l.flatMap(a=>a.r)),'Table.Group':(a,c,p)=>{c=arr(c);return new Tbl([...c,...p.map(o=>o[0])],[...groups(a,c).values()].map(g=>({...mapObj(c,k=>g[0][k]),...rec(p.map(([k,f])=>[k,f(a.rows(g))]))})))},
 'Table.Join':join,'Table.NestedJoin':(a,k,b,l,n,j=1)=>join(a,k,b,l,j,n),'Table.ExpandTableColumn':(a,k,c,n=c)=>a.r.reduce((s,x)=>s+(x[k]?.r?.length||1),0)>2000000?refuseLimit('Expansion row limit reached'):new Tbl([...a.c.filter(v=>v!==k),...n],a.r.flatMap(x=>{let {[k]:y,...z}=x;return (y?.r?.length?y.r:[{}]).map(w=>({...z,...mapObj(n,(_,i)=>w[c[i]]??null)}))})),
 'Table.FillDown':(a,c)=>change(a,c.map(k=>{let v=null;return [k,x=>v=x??v,a.t[k]]})),'Table.FillUp':(a,c)=>lib['Table.ReverseRows'](lib['Table.FillDown'](lib['Table.ReverseRows'](a),c)),
 'Table.Transpose':a=>fromRows(cols(a.r.length),a.c.map(k=>a.col(k))),'Table.PromoteHeaders':a=>fromRows(a.c.map(k=>text(a.r[0]?.[k]??k)),lib['Table.ToRows'](a).slice(1)),'Table.DemoteHeaders':a=>fromRows(cols(a.c.length),[a.c,...lib['Table.ToRows'](a)]),
 'Table.Unpivot':(a,c,k,v)=>{let rest=a.c.filter(x=>!c.includes(x));return new Tbl([...rest,k,v],a.r.flatMap(x=>c.filter(h=>x[h]!=null).map(h=>({...mapObj(rest,i=>x[i]),[k]:h,[v]:x[h]}))))},'Table.UnpivotOtherColumns':(a,c,k,v)=>lib['Table.Unpivot'](a,a.c.filter(x=>!c.includes(x)),k,v),
 'Table.Pivot':(a,l,k,v,f)=>{let c=a.c.filter(x=>x!==k&&x!==v);const ids=new Map(l.map(h=>[h,key({v:h},['v'])]));return new Tbl([...c,...l.map(String)],[...groups(a,c).values()].map(g=>{const found=new Map;for(const x of g){const id=key({v:x[k]},['v']);found.has(id)?found.get(id).push(x[v]):found.set(id,[x[v]])}return {...mapObj(c,h=>g[0][h]),...mapObj(l,h=>{let vs=found.get(ids.get(h))??[];return !vs.length?null:f?f(vs):vs.length>1?fail('Multiple pivot values'):vs[0]})}}))},
 'Splitter.SplitTextByDelimiter':d=>x=>String(x??'').split(d),'Table.SplitColumn':(a,k,f,c)=>{let b=a.c.flatMap(v=>v===k?c:[v]);return new Tbl(b,a.check(k).r.map(x=>{let {[k]:v,...z}=x,l=f(v);return {...z,...mapObj(c,(_,i)=>l[i]??null)}}))},
 'List.Sum':sum,'List.Average':a=>clean(a).length?sum(a)/clean(a).length:null,'List.Min':a=>clean(a).sort(compare)[0]??null,'List.Max':a=>clean(a).sort(compare).at(-1)??null,'List.Median':a=>{let b=clean(a).sort(compare),i=b.length/2;return !b.length?null:b.length%2?b[Math.floor(i)]:(b[i-1]+b[i])/2},'List.Count':a=>a.length,'List.NonNullCount':a=>clean(a).length,'List.RemoveNulls':clean,'List.Distinct':unique,'List.Numbers':(i,n,d)=>range(n,i,d),'List.Contains':(a,x)=>a.some(v=>eq(v,x)),'List.Transform':transformList,'List.Select':(a,f)=>a.filter(x=>predicate(f(x))),'List.Accumulate':(a,s,f)=>a.reduce((v,x)=>f(v,x),s),'List.Combine':a=>a.flat(),'List.First':a=>a[0]??null,'List.Last':a=>a.at(-1)??null,'Record.Field':(x,k)=>own(x,k)?x[k]:fail('Missing field: '+k),'Record.FieldValues':Object.values,'Record.FieldNames':Object.keys,
 'Record.HasFields':(x,keys)=>arr(keys).every(k=>own(x,k)),
 'Record.FieldOrDefault':(x,k,d=null)=>own(x,k)?x[k]:d,
 'Record.FieldCount':x=>Object.keys(x).length,
 'Record.SelectFields':(x,keys)=>{
  const out=Object.create(null)
  for(const k of arr(keys)){
   if(!own(x,k))fail('Missing field: '+k)
   if(own(out,k))fail('Duplicate field: '+k)
   Object.defineProperty(out,k,Object.getOwnPropertyDescriptor(x,k))
  }
  return out
 },
 'Record.RemoveFields':(x,keys)=>{const fields=Object.getOwnPropertyDescriptors(x);for(const k of arr(keys)){if(!own(fields,k))fail('Missing field: '+k);delete fields[k]}return Object.defineProperties(Object.create(null),fields)},
 'Record.AddField':(x,k,v)=>own(x,k)?fail('Duplicate field: '+k):mergeMRecords([x,{[k]:v}]),
 'Record.Combine':mergeMRecords,
 'Record.ToTable':x=>new Tbl(['Name','Value'],Object.entries(x).map(([Name,Value])=>({Name,Value}))),
 'Record.FromList':(xs,cs)=>xs.length===cs.length&&unique(cs).length===cs.length?mapObj(cs,(_,i)=>xs[i]):fail('Invalid field list'),
 'Table.IsEmpty':t=>!t.r.length,
 'Table.HasColumns':(t,ks)=>arr(ks).every(k=>t.c.includes(k)),
 'Table.First':(t,d)=>t.r.length?t.r[0]:d!==undefined?d:fail('Empty table'),
 'Table.Last':(t,d)=>t.r.length?t.r.at(-1):d!==undefined?d:fail('Empty table'),
 'Table.ToColumns':t=>t.c.map(c=>t.col(c)),
 'Table.FromColumns':(xs,cs=cols(xs.length))=>fromRows(cs,range(Math.max(0,...xs.map(x=>x.length))).map(i=>xs.map(x=>x[i]??null))),
 'Table.ExpandListColumn':(t,k)=>t.check(k).rows(t.r.flatMap(x=>(x[k]??[null]).map(v=>({...x,[k]:v})))),
 'Table.ExpandRecordColumn':(t,k,fields,names=fields)=>new Tbl([...t.check(k).c.filter(c=>c!==k),...names],t.r.map(x=>{const {[k]:record,...rest}=x;return {...rest,...mapObj(names,(_,i)=>record?.[fields[i]]??null)}})),
 'Table.TransformRows':(t,f)=>t.r.map(r=>f(r)),
 'Table.CombineColumns':(t,ks,f,name)=>{t.check(ks);const cs=t.c.filter(k=>!ks.includes(k));cs.splice(Math.min(...ks.map(k=>t.c.indexOf(k))),0,name);return new Tbl(cs,t.r.map(r=>mapObj(cs,k=>k===name?f(ks.map(h=>r[h])):r[k])))},
 'Combiner.CombineTextByDelimiter':d=>xs=>clean(xs).join(d),
 'Splitter.SplitByNothing':()=>x=>[x],
 'List.IsEmpty':a=>!a.length,'List.Reverse':a=>a.slice().reverse(),
 'List.FirstN':(a,n)=>a.slice(0,n),'List.LastN':(a,n)=>a.slice(Math.max(0,a.length-n)),
 'List.Skip':(a,n=1)=>a.slice(n),'List.Range':(a,i,n=a.length)=>a.slice(i,i+n),
 'List.Sort':(a,d=1)=>a.slice().sort(typeof d==='function'?d:(x,y)=>compare(x,y)*d),
 'List.Positions':a=>range(a.length),'List.PositionOf':(a,x)=>a.findIndex(y=>eq(x,y)),
 'List.AnyTrue':a=>a.some(predicate),'List.AllTrue':a=>a.every(predicate),
 'List.ContainsAll':(a,b)=>{const id=v=>key({v},['v']),have=new Set(a.map(id));return b.every(x=>have.has(id(x)))},
 'List.ContainsAny':(a,b)=>{const id=v=>key({v},['v']),have=new Set(a.map(id));return b.some(x=>have.has(id(x)))},
 'List.Zip':a=>range(Math.max(0,...a.map(x=>x.length))).map(i=>a.map(x=>x[i]??null)),
 'List.Repeat':(a,n)=>{if(a.length*n>1000000)refuseLimit('Result too large');return range(n).flatMap(()=>a)},
 'List.TransformMany':(a,f,g)=>a.flatMap(x=>f(x).map(y=>g(x,y))),
 'Logical.FromText':x=>x===null?null:/^(true|false)$/i.test(x)?x.toLowerCase()==='true':fail('Expected true or false'),
 'Logical.ToText':x=>x===null?null:String(predicate(x)),
 'Text.Combine':(a,d='')=>clean(a).join(d),'DateTime.LocalNow':()=>new Date(),'Json.Document':JSON.parse
}
;['Inner','LeftOuter','RightOuter','FullOuter','LeftAnti','RightAnti'].forEach((k,i)=>lib['JoinKind.'+k]=i)
for(let [k,f] of Object.entries({From:text,TrimStart:x=>x.trimStart(),TrimEnd:x=>x.trimEnd(),PadStart:(x,n,c=' ')=>x.padStart(n,c),PadEnd:(x,n,c=' ')=>x.padEnd(n,c),Reverse:x=>Array.from(x).reverse().join(''),ToList:x=>Array.from(x),Range:(x,i,n)=>x.slice(i,n==null?undefined:i+n),PositionOf:(x,y)=>x.indexOf(y),Repeat:(x,n)=>x.length*n<=1000000?x.repeat(n):refuseLimit('Text too long'),Upper:x=>x.toUpperCase(),Lower:x=>x.toLowerCase(),Proper:x=>x.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()),Trim:x=>x.trim(),Clean:x=>x.replace(/[\x00-\x1f]/g,''),Length:x=>x.length,Start:(x,n)=>x.slice(0,n),End:(x,n)=>n?x.slice(-n):'',Middle:(x,i,n)=>x.substr(i,n),BeforeDelimiter:(x,d)=>x.split(d)[0],AfterDelimiter:(x,d)=>x.split(d).slice(1).join(d),Contains:(x,y)=>x.includes(y),StartsWith:(x,y)=>x.startsWith(y),EndsWith:(x,y)=>x.endsWith(y),Replace:(x,y,z)=>x.replaceAll(y,z),Split:(x,d)=>x.split(d)}))lib['Text.'+k]=(x,...p)=>x==null?null:f(text(x),...p)
for(let [k,f] of Object.entries({From:num,FromText:num,Abs:Math.abs,Round:(x,n=0)=>+num(x).toFixed(n),RoundUp:Math.ceil,RoundDown:Math.floor,Sqrt:Math.sqrt,Power:Math.pow,Mod:(x,y)=>x%y,Log:Math.log,Sign:Math.sign,IsEven:x=>x%2===0,IsOdd:x=>x%2!==0}))lib['Number.'+k]=(x,...p)=>x==null?null:f(x,...p)
for(let [k,f] of Object.entries({From:date,FromText:date,AddMonths:(d,n)=>shiftMonth(d,n),AddYears:(d,n)=>shiftMonth(d,12*n),AddWeeks:(d,n)=>new Date(d.setDate(d.getDate()+7*n)),StartOfYear:d=>new Date(d.getFullYear(),0,1),EndOfYear:d=>new Date(d.getFullYear(),11,31),DaysInMonth:d=>new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),Year:d=>d.getFullYear(),Month:d=>d.getMonth()+1,Day:d=>d.getDate(),QuarterOfYear:d=>Math.floor(d.getMonth()/3)+1,DayOfWeek:d=>d.getDay(),DayOfWeekName:(d,culture='en')=>d.toLocaleString(culture,{weekday:'long'}),MonthName:(d,culture='en')=>d.toLocaleString(culture,{month:'long'}),StartOfMonth:d=>new Date(d.getFullYear(),d.getMonth(),1),EndOfMonth:d=>new Date(d.getFullYear(),d.getMonth()+1,0),AddDays:(d,n)=>new Date(d.setDate(d.getDate()+n)),ToText:iso}))lib['Date.'+k]=(x,...p)=>x==null?null:f(date(x),...p)
