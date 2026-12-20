const fail=m=>{throw Object.assign(Error(m),{hard:false})}, own=(o,k)=>o!=null&&Object.hasOwn(o,k), arr=x=>Array.isArray(x)?x:[x], unique=a=>[...new Set(a)], rec=p=>Object.fromEntries(p), mapObj=(c,f)=>rec(c.map((k,i)=>[k,f(k,i)])), iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const str=x=>'"'+String(x).replaceAll('#(','#(#)(').replaceAll('"','""').replaceAll('\n','#(lf)').replaceAll('\r','#(cr)')+'"', id=x=>/^[a-zA-Z_]\w*$/.test(x)&&!['let','in','if','each','true','false','null','type','try','error','not','and','or'].includes(x)?x:'#'+str(x), field=x=>'['+id(x)+']'
const lit=x=>x==null?'null':x instanceof Date?`#datetime(${[x.getFullYear(),x.getMonth()+1,x.getDate(),x.getHours(),x.getMinutes(),x.getSeconds()].join(', ')})`:Array.isArray(x)?'{'+x.map(lit).join(', ')+'}':typeof x==='object'?'['+Object.keys(x).map(k=>id(k)+' = '+lit(x[k])).join(', ')+']':typeof x==='string'?str(x):String(x)
class Tbl{
 constructor(c,r,t={}){if(unique(c).length!==c.length)fail('Duplicate column name');this.c=c;this.r=r;this.t=t}
 check(cs){for(let k of arr(cs))if(!this.c.includes(k))fail('Column not found: '+k);return this}
 col(k){this.check(k);return this.r.map(x=>x[k]??null)}
 rows(r){return new Tbl(this.c,r,this.t)}
 select(cs){cs=arr(cs);this.check(cs);return new Tbl(cs,this.r.map(x=>mapObj(cs,k=>x[k]??null)),this.t)}
 add(k,f,t='any'){return new Tbl([...this.c,k],this.r.map((x,i)=>({...x,[k]:f(x,i)})),{...this.t,[k]:t})}
}
const fromRows=(c,r)=>new Tbl(c,r.map(a=>mapObj(c,(_,i)=>a[i]??null))), records=r=>new Tbl(unique(r.flatMap(Object.keys)),r), isRecord=x=>x!==null&&typeof x==='object'&&[null,Object.prototype].includes(Object.getPrototypeOf(x)),table=v=>v instanceof Tbl?v:Array.isArray(v)?v.length&&v.every(isRecord)?records(v):fromRows(['Value'],v.map(x=>[x])):isRecord(v)?records([v]):fromRows(['Value'],[[v]])
const num=x=>Number.isFinite(+x)?+x:fail('Cannot convert '+x+' to number'), date=x=>{let d=new Date(typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)?x+'T00:00:00':x);return isNaN(d)?fail('Invalid date: '+x):d},text=x=>x instanceof Date?iso(x):String(x),convert=(x,t)=>x==null?null:t==='text'?text(x):t==='number'||t==='Currency.Type'?num(x):t==='Int64.Type'?Math.round(num(x)):t==='logical'?['true','1'].includes(String(x).toLowerCase()):t==='date'||t==='datetime'?date(x):x
const eq=(a,b)=>a instanceof Date&&b instanceof Date?+a===+b:a===b,compare=(a,b)=>eq(a,b)?0:a==null?-1:b==null?1:a>b?1:-1,key=(x,ks)=>JSON.stringify(ks.map(k=>x[k])),groups=(a,ks)=>{let g=new Map;for(let x of a.check(ks).r){let k=key(x,ks);if(!g.has(k))g.set(k,[]);g.get(k).push(x)}return g}
function shiftMonth(d,n){const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return d}
function change(a,ops){if(typeof ops[0]==='string')ops=[ops];let t={...a.t};for(let [k,,type] of ops){a.check(k);t[k]=type||'any'}return new Tbl(a.c,a.r.map(x=>{let y={...x};for(let [k,f] of ops)y[k]=f(x[k]??null);return y}),t)}
function join(a,ak,b,bk,kind=0,nested){ak=arr(ak);bk=arr(bk);a.check(ak);let g=groups(b,bk),used=new Set,r=[],left=[1,3,4].includes(kind),right=[2,3,5].includes(kind);for(let x of a.r){let k=key(x,ak),m=g.get(k)||[];used.add(k);if(m.length?kind>=4:!left)continue;if(nested)r.push({...x,[nested]:b.rows(m)});else for(let y of m.length?m:[{}])r.push({...x,...y})}if(right)for(let [k,m] of g)if(!used.has(k))for(let y of m)r.push(nested?{[nested]:b.rows([y])}:y);return new Tbl(nested?[...a.c,nested]:unique([...a.c,...b.c]),r)}
const clean=a=>a.filter(x=>x!=null),sum=a=>clean(a).reduce((s,v)=>typeof v==='number'?(s??0)+v:fail('Expected numeric list'),null),range=(n,i=0,d=1)=>Array.from({length:n>=0&&n<=1000000?n:fail('Range out of bounds')},(_,j)=>i+j*d),cols=n=>range(n,1).map(i=>'Column'+i)
function predicate(x){if(typeof x!=='boolean')fail('Expected logical value');return x}
function hostFor(sources){
 const bindings={...lib}
 bindings['Quion.Source']=key=>{const s=sources.find(x=>x.id===key);return s?fromRows(s.c,s.r):fail('Missing source: '+key)}
 bindings['Excel.CurrentWorkbook']=()=>new Tbl(['Name','Content'],sources.map(s=>({Name:s.id,get Content(){return fromRows(s.c,s.r)}})))
 bindings['File.Contents']=path=>{const file=String(path).split(/[\\/]/).pop(),exact=sources.filter(x=>x.path===path),list=exact.length?exact:sources.filter(x=>!x.path&&x.file===file);if(!list.length)throw Error('Missing snapshot: '+file);return list}
 bindings['Excel.Workbook']=(list,headers=false)=>new Tbl(['Name','Data','Item','Kind','Hidden'],list.map(s=>({Name:s.sheet||s.id,Item:s.sheet||s.id,Kind:'Sheet',Hidden:false,get Data(){let raw=s.headers===false?s.r:[s.c,...s.r];return headers?fromRows(raw[0].map(String),raw.slice(1)):fromRows(cols(s.c.length),raw)}})))
 bindings['Json.Document']=x=>{if(Array.isArray(x)){if(x.length!==1)fail('Expected one JSON snapshot');const s=x[0];return fromRows(s.c,s.r).r}try{return JSON.parse(x)}catch{fail('Invalid JSON text')}}
 bindings['Csv.Document']=list=>{if(list.length!==1)fail('Expected one delimited snapshot');let s=list[0];return fromRows(cols(s.c.length),s.headers===false?s.r:[s.c,...s.r])}
 return {bindings,Tbl,eq,index(a,i){const rows=a instanceof Tbl?a.r:a;if(!Array.isArray(rows))fail('Table or list required');if(i&&typeof i==='object'){const hits=rows.filter(x=>Object.keys(i).every(k=>eq(x[k],i[k])));return hits.length===1?hits[0]:fail('Expected one matching row; found '+hits.length)}if(!Number.isInteger(i)||i<0||i>=rows.length)fail('Index out of bounds');return rows[i]}}
}
globalThis.quionModel={hostFor,table,Tbl}
const lib={
 'Order.Ascending':1,'Order.Descending':-1,'Int64.Type':'Int64.Type','Currency.Type':'Currency.Type','Number.Type':'number','Text.Type':'text','Date.Type':'date','Replacer.ReplaceValue':(x,a,b)=>eq(x,a)?b:x,'Replacer.ReplaceText':(x,a,b)=>x==null?null:String(x).replaceAll(a,b),
 '#date':(y,m,d)=>new Date(y,m-1,d),'#datetime':(y,m,d,h,i,s)=>new Date(y,m-1,d,h,i,s),'#table':fromRows,'Table.FromRows':(r,c=cols(r[0]?.length||0))=>fromRows(c,r),'Table.FromRecords':(r,c)=>c?records(r).select(c):records(r),'Table.ToRecords':a=>a.r,'Table.ToRows':a=>a.r.map(x=>a.c.map(k=>x[k]??null)),'Table.FromList':(l,f,c=['Column1'])=>fromRows(c,l.map(x=>f?f(x):[x])),'Table.Column':(a,k)=>a.col(k),'Table.ColumnNames':a=>a.c,'Table.RowCount':a=>a.r.length,'Table.ColumnCount':a=>a.c.length,'Table.Buffer':a=>a,
 'Table.SelectRows':(a,f)=>a.rows(a.r.filter(x=>predicate(f(x)))),'Table.SelectColumns':(a,c)=>a.select(c),'Table.RemoveColumns':(a,c)=>a.check(c).select(a.c.filter(k=>!arr(c).includes(k))),'Table.ReorderColumns':(a,c)=>a.select(unique([...c,...a.c])),
 'Table.RenameColumns':(a,p)=>{if(typeof p[0]==='string')p=[p];let b=rec(p);a.check(Object.keys(b));let c=a.c.map(k=>own(b,k)?b[k]:k);return new Tbl(c,a.r.map(x=>mapObj(c,(_,i)=>x[a.c[i]])),mapObj(c,(_,i)=>a.t[a.c[i]]))},
 'Table.AddColumn':(a,k,f,t)=>a.add(k,x=>f(x),t),'Table.AddIndexColumn':(a,k,i=0,d=1)=>a.add(k,(_,j)=>i+d*j,'Int64.Type'),'Table.DuplicateColumn':(a,k,n)=>a.check(k).add(n,x=>x[k],a.t[k]),'Table.TransformColumns':change,'Table.TransformColumnTypes':(a,p)=>change(a,p.map(([k,t])=>[k,x=>convert(x,t),t])),
 'Table.ReplaceValue':(a,b,c,f,ks)=>change(a,ks.map(k=>[k,x=>f(x,b,c),a.t[k]])),'Table.FirstN':(a,n)=>a.rows(a.r.slice(0,n)),'Table.LastN':(a,n)=>a.rows(a.r.slice(Math.max(0,a.r.length-n))),'Table.Skip':(a,n=1)=>a.rows(a.r.slice(n)),'Table.RemoveLastN':(a,n=1)=>a.rows(a.r.slice(0,Math.max(0,a.r.length-n))),'Table.Range':(a,i,n=a.r.length)=>a.rows(a.r.slice(i,i+n)),'Table.ReverseRows':a=>a.rows(a.r.slice().reverse()),'Table.Distinct':(a,c=a.c)=>a.rows([...groups(a,arr(c)).values()].map(g=>g[0])),
 'Table.Sort':(a,s)=>{if(typeof s==='string')s=[[s,1]];else if(typeof s[0]==='string')s=[s];a.check(s.map(p=>p[0]));return a.rows(a.r.slice().sort((x,y)=>{for(let [k,d=1] of s){let v=compare(x[k],y[k]);if(v)return d*v}return 0}))},
 'Table.Combine':l=>new Tbl(unique(l.flatMap(a=>a.c)),l.flatMap(a=>a.r)),'Table.Group':(a,c,p)=>{c=arr(c);return new Tbl([...c,...p.map(o=>o[0])],[...groups(a,c).values()].map(g=>({...mapObj(c,k=>g[0][k]),...rec(p.map(([k,f])=>[k,f(a.rows(g))]))})))},
 'Table.Join':join,'Table.NestedJoin':(a,k,b,l,n,j=1)=>join(a,k,b,l,j,n),'Table.ExpandTableColumn':(a,k,c,n=c)=>new Tbl([...a.c.filter(v=>v!==k),...n],a.r.flatMap(x=>{let {[k]:y,...z}=x;return (y?.r?.length?y.r:[{}]).map(w=>({...z,...mapObj(n,(_,i)=>w[c[i]]??null)}))})),
 'Table.FillDown':(a,c)=>change(a,c.map(k=>{let v=null;return [k,x=>v=x??v,a.t[k]]})),'Table.FillUp':(a,c)=>lib['Table.ReverseRows'](lib['Table.FillDown'](lib['Table.ReverseRows'](a),c)),
 'Table.Transpose':a=>fromRows(cols(a.r.length),a.c.map(k=>a.col(k))),'Table.PromoteHeaders':a=>fromRows(a.c.map(k=>text(a.r[0]?.[k]??k)),lib['Table.ToRows'](a).slice(1)),'Table.DemoteHeaders':a=>fromRows(cols(a.c.length),[a.c,...lib['Table.ToRows'](a)]),
 'Table.Unpivot':(a,c,k,v)=>{let rest=a.c.filter(x=>!c.includes(x));return new Tbl([...rest,k,v],a.r.flatMap(x=>c.filter(h=>x[h]!=null).map(h=>({...mapObj(rest,i=>x[i]),[k]:h,[v]:x[h]}))))},'Table.UnpivotOtherColumns':(a,c,k,v)=>lib['Table.Unpivot'](a,a.c.filter(x=>!c.includes(x)),k,v),
 'Table.Pivot':(a,l,k,v,f)=>{let c=a.c.filter(x=>x!==k&&x!==v);return new Tbl([...c,...l.map(String)],[...groups(a,c).values()].map(g=>({...mapObj(c,h=>g[0][h]),...mapObj(l,h=>{let vs=g.filter(x=>eq(x[k],h)).map(x=>x[v]);return !vs.length?null:f?f(vs):vs.length>1?fail('Multiple pivot values'):vs[0]})})))},
 'Splitter.SplitTextByDelimiter':d=>x=>String(x??'').split(d),'Table.SplitColumn':(a,k,f,c)=>{let b=a.c.flatMap(v=>v===k?c:[v]);return new Tbl(b,a.check(k).r.map(x=>{let {[k]:v,...z}=x,l=f(v);return {...z,...mapObj(c,(_,i)=>l[i]??null)}}))},
 'List.Sum':sum,'List.Average':a=>clean(a).length?sum(a)/clean(a).length:null,'List.Min':a=>clean(a).sort(compare)[0]??null,'List.Max':a=>clean(a).sort(compare).at(-1)??null,'List.Median':a=>{let b=clean(a).sort(compare),i=b.length/2;return !b.length?null:b.length%2?b[Math.floor(i)]:(b[i-1]+b[i])/2},'List.Count':a=>a.length,'List.NonNullCount':a=>clean(a).length,'List.RemoveNulls':clean,'List.Distinct':unique,'List.Numbers':(i,n,d)=>range(n,i,d),'List.Contains':(a,x)=>a.some(v=>eq(v,x)),'List.Transform':(a,f)=>a.map(x=>f(x)),'List.Select':(a,f)=>a.filter(x=>predicate(f(x))),'List.Accumulate':(a,s,f)=>a.reduce((v,x)=>f(v,x),s),'List.Combine':a=>a.flat(),'List.First':a=>a[0]??null,'List.Last':a=>a.at(-1)??null,'Record.Field':(x,k)=>own(x,k)?x[k]:fail('Missing field: '+k),'Record.FieldValues':Object.values,'Record.FieldNames':Object.keys,
 'Record.HasFields':(x,keys)=>arr(keys).every(k=>own(x,k)),
 'Record.FieldOrDefault':(x,k,d=null)=>own(x,k)?x[k]:d,
 'Record.FieldCount':x=>Object.keys(x).length,
 'Record.SelectFields':(x,keys)=>mapObj(arr(keys),k=>lib['Record.Field'](x,k)),
 'Record.RemoveFields':(x,keys)=>{const r={...x};for(const k of arr(keys)){if(!own(r,k))fail('Missing field: '+k);delete r[k]}return r},
 'Record.AddField':(x,k,v)=>own(x,k)?fail('Duplicate field: '+k):{...x,[k]:v},
 'Record.Combine':xs=>xs.reduce((a,b)=>({...a,...b}),{}),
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
 'List.ContainsAll':(a,b)=>b.every(x=>lib['List.Contains'](a,x)),
 'List.ContainsAny':(a,b)=>b.some(x=>lib['List.Contains'](a,x)),
 'List.Zip':a=>range(Math.max(0,...a.map(x=>x.length))).map(i=>a.map(x=>x[i]??null)),
 'List.Repeat':(a,n)=>{if(a.length*n>1000000)fail('Result too large');return range(n).flatMap(()=>a)},
 'List.TransformMany':(a,f,g)=>a.flatMap(x=>f(x).map(y=>g(x,y))),
 'Logical.FromText':x=>x===null?null:/^(true|false)$/i.test(x)?x.toLowerCase()==='true':fail('Expected true or false'),
 'Logical.ToText':x=>x===null?null:String(predicate(x)),
 'Text.Combine':(a,d='')=>clean(a).join(d),'DateTime.LocalNow':()=>new Date(),'Json.Document':JSON.parse
}
;['Inner','LeftOuter','RightOuter','FullOuter','LeftAnti','RightAnti'].forEach((k,i)=>lib['JoinKind.'+k]=i)
for(let [k,f] of Object.entries({From:text,TrimStart:x=>x.trimStart(),TrimEnd:x=>x.trimEnd(),PadStart:(x,n,c=' ')=>x.padStart(n,c),PadEnd:(x,n,c=' ')=>x.padEnd(n,c),Reverse:x=>Array.from(x).reverse().join(''),ToList:x=>Array.from(x),Range:(x,i,n)=>x.slice(i,n==null?undefined:i+n),PositionOf:(x,y)=>x.indexOf(y),Repeat:(x,n)=>x.length*n<=1000000?x.repeat(n):fail('Text too long'),Upper:x=>x.toUpperCase(),Lower:x=>x.toLowerCase(),Proper:x=>x.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()),Trim:x=>x.trim(),Clean:x=>x.replace(/[\x00-\x1f]/g,''),Length:x=>x.length,Start:(x,n)=>x.slice(0,n),End:(x,n)=>n?x.slice(-n):'',Middle:(x,i,n)=>x.substr(i,n),BeforeDelimiter:(x,d)=>x.split(d)[0],AfterDelimiter:(x,d)=>x.split(d).slice(1).join(d),Contains:(x,y)=>x.includes(y),StartsWith:(x,y)=>x.startsWith(y),EndsWith:(x,y)=>x.endsWith(y),Replace:(x,y,z)=>x.replaceAll(y,z),Split:(x,d)=>x.split(d)}))lib['Text.'+k]=(x,...p)=>x==null?null:f(text(x),...p)
for(let [k,f] of Object.entries({From:num,FromText:num,Abs:Math.abs,Round:(x,n=0)=>+num(x).toFixed(n),RoundUp:Math.ceil,RoundDown:Math.floor,Sqrt:Math.sqrt,Power:Math.pow,Mod:(x,y)=>x%y,Log:Math.log,Sign:Math.sign,IsEven:x=>x%2===0,IsOdd:x=>x%2!==0}))lib['Number.'+k]=(x,...p)=>x==null?null:f(x,...p)
for(let [k,f] of Object.entries({From:date,FromText:date,AddMonths:(d,n)=>shiftMonth(d,n),AddYears:(d,n)=>shiftMonth(d,12*n),AddWeeks:(d,n)=>new Date(d.setDate(d.getDate()+7*n)),StartOfYear:d=>new Date(d.getFullYear(),0,1),EndOfYear:d=>new Date(d.getFullYear(),11,31),DaysInMonth:d=>new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),Year:d=>d.getFullYear(),Month:d=>d.getMonth()+1,Day:d=>d.getDate(),QuarterOfYear:d=>Math.floor(d.getMonth()/3)+1,DayOfWeek:d=>d.getDay(),DayOfWeekName:d=>d.toLocaleString('en',{weekday:'long'}),MonthName:d=>d.toLocaleString('en',{month:'long'}),StartOfMonth:d=>new Date(d.getFullYear(),d.getMonth(),1),EndOfMonth:d=>new Date(d.getFullYear(),d.getMonth()+1,0),AddDays:(d,n)=>new Date(d.setDate(d.getDate()+n)),ToText:iso}))lib['Date.'+k]=(x,...p)=>x==null?null:f(date(x),...p)
