const lex = /\s+|\/\/[^\r\n]*|\/\*[\s\S]*?(?:\*\/|$)|#?"(?:[^"]|"")*"|0[xX][\da-fA-F]+|\d+(?![Ee][+-]?\d)[\p{L}_][\p{L}\p{N}_]*|(?:\d+(?:\.\d+)?|\.\d+)(?:[Ee][+-]?\d+)?|#?[\p{L}_][\p{L}\p{N}\p{M}_]*(?:\.[\p{L}_][\p{L}\p{N}\p{M}_]*)*|\?\?|=>|<>|<=|>=|\.\.\.|\.\.|[^]/gu
export function tokens(text){
  return Array.from(text.matchAll(lex),m=>({v:m[0],at:m.index,end:m.index+m[0].length}))
}
function unquote(s,t){
 const escapes={lf:'\n',cr:'\r',tab:'\t','#':'#'}
 return s.slice(1,-1).replace(/""|#\(([^)]*)\)|#\(/g,(raw,body,index)=>{
  if(raw==='""')return '"'
  return (body??'').split(',').map(part=>{
   if(Object.hasOwn(escapes,part))return escapes[part]
   if(/^(?:[\da-f]{4}|[\da-f]{8})$/i.test(part)&&parseInt(part,16)<=0x10ffff)return String.fromCodePoint(parseInt(part,16))
   const at=t.at+index+1+Number(t.v.startsWith('#'))
   fail('Invalid character escape',{at,end:at+raw.length})
  }).join('')
 })
}
const precedence={'??':0,or:1,and:2,is:3,as:4,'=':5,'<>':5,'<':6,'>':6,'<=':6,'>=':6,'+':7,'-':7,'&':7,'*':8,'/':8,meta:9,'..':0}
function fail(message,t,hard=true){throw Object.assign(new Error(message),{at:t?.at,end:t?.end,hard})}
function check(ok,msg='Type mismatch'){if(!ok)fail(msg,null,false)}
const identifier=/^#?(?:[\p{L}_]|")/u
class Scope extends Map{constructor(parent,entries){super(entries);this.parent=parent}get(key){return super.has(key)?super.get(key):this.parent.get(key)}has(key){return super.has(key)||this.parent.has(key)}}
export function parse(src){
 const all=tokens(src),open=all.find(t=>t.v.startsWith('/*')&&(t.v.length<4||!t.v.endsWith('*/')));if(open)fail('Unterminated comment',open);const ts=all.filter(t=>!/^\s|^\/[/\*]/.test(t.v));let i=0
 const peek=()=>ts[i]||{v:'',at:src.length,end:src.length},is=v=>peek().v===v
 function take(v){const t=peek();if(!t.v||v&&v!==t.v)fail('Expected '+(v||'an expression'),t);i++;return t}
 function id(){const t=take();if(!identifier.test(t.v)||t.v.startsWith('"'))fail('Expected a name',t);return t.v.startsWith('#"')?unquote(t.v.slice(1),t):t.v}
 const digitName=v=>/^(?!0x)\d+[\p{L}_]/iu.test(v),named=v=>identifier.test(v)||digitName(v)
 function namePart(){return digitName(peek().v)?take().v:id()}
 function fieldName(){let name=namePart();while(named(peek().v))name+=' '+namePart();return name}
 let typeDepth=0
 function typeValue(){if(++typeDepth>64)fail('Type nesting limit reached',peek());try{return typeBody()}finally{typeDepth--}}
 function typeBody(){
  const nullable=is('nullable');if(nullable)take()
  if(is('{')){take();const item=typeValue();take('}');return Object.defineProperty({type:'list',nullable,item},'toJSON',{value:()=>'list'})}
  if(is('[')){take();let open=false;const shape=[];sequence(']',()=>{if(is('...')){take();open=true;return}const optional=is('optional');if(optional)take();const name=fieldName();let type={type:'any'};if(is('=')){take();type=typeValue()}shape.push({name,type,optional})});return Object.defineProperty({type:'record',nullable,shape,open},'toJSON',{value:()=>'record'})}
  if(is('function')){take();take('(');sequence(')',()=>{if(is('optional'))take();id();take('as');typeValue()});take('as');typeValue();return {type:'function',nullable}}
  const token=peek(),name=id(),alias={'Number.Type':'number','Double.Type':'number','Text.Type':'text','Date.Type':'date','DateTime.Type':'datetime','Logical.Type':'logical','Any.Type':'any','Int32.Type':'Int64.Type','Int16.Type':'Int64.Type'}[name]??name
  if(name==='table'&&is('[')){take();return {type:'table',nullable,fields:sequence(']',()=>{const field=fieldName();let spec={name:'any',nullable:true};if(is('=')){take();const t=typeValue();spec={name:t.type,nullable:t.nullable}}return {name:field,spec}})}}
  if(!['any','number','logical','text','date','datetime','time','datetimezone','duration','binary','type','table','list','record','function','null','none','anynonnull','Int64.Type','Currency.Type','Percentage.Type'].includes(alias)){if(token.v.startsWith('_'))return {type:'any',nullable};fail('Unsupported type: '+name,token)}
  return {type:alias,nullable}
 }
 function annotation(required=false){if(!required&&!is('as'))return null;if(!required)take();const nullable=is('nullable');if(nullable)take();const token=peek(),name=id();if(!['any','number','logical','text','date','datetime','time','datetimezone','duration','binary','type','table','list','record','function','null','none','anynonnull'].includes(name))fail('Unsupported type: '+name,token);return {name,nullable}}
 function sequence(end,fn){const a=[];if(!is(end))for(;;){a.push(fn());if(!is(','))break;take()}take(end);return a}
 function bindings(end){const names=new Set;return sequence(end,()=>{const token=peek(),name=end===']'?fieldName():id();if(names.has(name))fail('Duplicate '+name,token);names.add(name);take('=');return {name,token,value:expr()}})}
 let depth=0
 function expr(min=0){
  if(++depth>256)fail('Expression nesting limit reached',peek())
  const t=peek(),v=t.v;let n={t,k:v}
  if(v==='let'){take();n.items=bindings('in');n.body=expr()}
  else if(v==='if'){take();n.test=expr();take('then');n.yes=expr();take('else');n.no=expr()}
  else if(v==='try'){take();n.body=expr();if(is('otherwise')){take();n.alt=expr()}else if(is('catch')){take();n.handler=expr();if(n.handler.k!=='fn'||n.handler.params.length>1)fail('Expected catch function',t)}}
  else if(['each','error','not','-','+'].includes(v)){take();n.body=expr(['not','-','+'].includes(v)?10:0)}
  else if(v==='('){
   take();const j=i;let params,returns
   try{params=sequence(')',()=>{const optional=is('optional');if(optional)take();return {name:id(),optional,type:annotation()}});returns=annotation()}catch(e){if(e.message.startsWith('Unsupported type:'))throw e;params=null}
   if(params&&is('=>')){
    take();n.k='fn';n.params=params.map(p=>p.name);n.spec=params;n.returns=returns
    if(new Set(n.params).size!==params.length||params.some((p,i)=>!p.optional&&params[i-1]?.optional))fail('Invalid parameter list',t)
    n.body=expr()
   }else{i=j;n=expr();take(')')}
  }
  else if(v==='{'){take();n.items=sequence('}',()=>expr())}
  else if(v==='['){take();let look=i;while(ts[look]&&named(ts[look].v))look++;if(is(']')||ts[look]?.v==='='){n.k='record';n.items=bindings(']')}else{n.k='field';n.base={k:'ref',name:'_',t};n.name=fieldName();take(']')}}
  else if(v==='...'){take();n.k='unimplemented'}
  else if(v==='type'){take();n.k='literal';n.value=typeValue()}
  else if(/^(?:"|\.?\d)/.test(v)||['true','false','null'].includes(v)){take();if(v==='"')fail('Unterminated text literal',t);n.k='literal';n.value=v[0]==='"'?unquote(v,t):/^\.?\d/.test(v)?Number(v):JSON.parse(v)}
  else {if(v==='@')take();n.k='ref';n.t=peek();n.name=id();}
  for(;;){const op=peek().v
   if(op==='('){take();n={k:'call',t,base:n,args:sequence(')',()=>expr())}}
   else if(op==='['&&ts[i+1]?.v==='['){take();n={k:'project',t,base:n,fields:sequence(']',()=>{take('[');const name=fieldName();take(']');return name})}}
   else if(op==='['){take();n={k:'field',t,base:n,name:fieldName()};take(']')}
   else if(op==='{'){take();n={k:'index',t,base:n,index:expr()};take('}')}
   else if(op==='?'&&['field','index','project'].includes(n.k)){take();n.optional=true}
   else if(Object.hasOwn(precedence,op)&&precedence[op]>=min){take();if(op==='is'||op==='as')n={k:op,t,base:n,spec:annotation(true)};else n={k:'op',op,t,left:n,right:expr(precedence[op]+(op==='??'?0:1))}}else break
  }
  n.end=ts[i-1].end;depth--;return n
 }
 function sectionStarts(){if(ts[0]?.v!=='[')return ts[0]?.v==='section';let depth=0;for(let j=0;j<ts.length;j++){if(ts[j].v==='[')depth++;else if(ts[j].v===']'&&!--depth)return ts[j+1]?.v==='section'}return false}
 function section(){const attributes=()=>{if(is('['))expr()};attributes();take('section');const name=id();take(';');const members=[];while(peek().v){attributes();const shared=is('shared');if(shared)take();const at=peek(),member=id();if(members.some(m=>m.name===member))fail('Duplicate '+member,at);take('=');const from=peek().at,body=expr(),end=ts[i-1].end;members.push({name:member,shared,body,at:from,end});take(';')}return {k:'section',name,members}}
 if(sectionStarts())return section()
 const tree=expr();if(peek().v)fail('Unexpected '+peek().v,peek());return tree
}
const table=(columns,rows)=>{check(Array.isArray(columns)&&columns.every(c=>typeof c==='string')&&new Set(columns).size===columns.length&&Array.isArray(rows)&&rows.every(r=>Array.isArray(r)&&r.length===columns.length),'Invalid table shape');return {columns,rows}}
const col=(t,c)=>{const i=t.columns.indexOf(c);check(i>=0,'Missing column: '+c);return i}
const rec=(t,r)=>Object.fromEntries(t.columns.map((c,i)=>[c,r[i]]))
const list=a=>{check(Array.isArray(a),'List required');return a}
const num=x=>{check(typeof x==='number','Number required');return x}
const bool=x=>{check(typeof x==='boolean','Logical required');return x}
const numbers=a=>list(a).filter(x=>x!==null).map(num)
const sum=a=>a.length?a.reduce((x,y)=>x+y,0):null
function cmp(a,b){
 if(a instanceof Date&&b instanceof Date)return +a-+b
  if(a===b)return 0
 if(a===null||b===null)return a===null?-1:1
 check(typeof a===typeof b&&['string','number','boolean'].includes(typeof a),'Incompatible values for comparison')
 return a<b?-1:1
}
function count(n){check(Number.isSafeInteger(n)&&n>=0,'Expected nonnegative integer');return n}
function typed(x,t){if(!t||x===null)return x;const name=t.type;if(!['number','logical','text','any'].includes(name))fail('Unsupported type annotation');check(name==='any'||typeof x===({number:'number',logical:'boolean',text:'string'})[name],'Value does not match '+name);return x}
const lib={
 '#table':(cs,rs)=>table(cs,rs),
 'Table.RowCount':t=>t.rows.length,'Table.ColumnNames':t=>t.columns,'Table.ToRows':t=>t.rows,
 'Table.Column':(t,c)=>{const i=col(t,c);return t.rows.map(r=>r[i])},
 'Table.SelectRows':(t,f)=>table(t.columns,t.rows.filter(r=>bool(f(rec(t,r))))),
 'Table.FirstN':(t,n)=>table(t.columns,t.rows.slice(0,count(n))),
 'Table.Skip':(t,n)=>table(t.columns,t.rows.slice(count(n))),
 'Table.SelectColumns':(t,cs)=>{const idx=list(cs).map(c=>col(t,c));return table(cs,t.rows.map(r=>idx.map(i=>r[i])))},
 'Table.RemoveColumns':(t,cs)=>{list(cs).forEach(c=>col(t,c));return lib['Table.SelectColumns'](t,t.columns.filter(c=>!cs.includes(c)))},
 'Table.RenameColumns':(t,pairs)=>{const cs=t.columns.slice();for(const [a,b] of typeof pairs[0]==='string'?[pairs]:pairs)cs[col({columns:cs},a)]=b;return table(cs,t.rows)},
 'Table.AddColumn':(t,c,f,k=null)=>table([...t.columns,c],t.rows.map(r=>[...r,typed(f(rec(t,r)),k)])),
 'Table.AddIndexColumn':(t,c)=>table([...t.columns,c],t.rows.map((r,i)=>[...r,i])),
 'Table.Sort':(t,keys)=>{const specs=(typeof keys==='string'?[[keys,0]]:typeof keys[0]==='string'?[keys]:keys).map(([k,d=0])=>[col(t,k),d]);return table(t.columns,t.rows.slice().sort((a,b)=>{for(const [i,d] of specs){const s=cmp(a[i],b[i]);if(s)return d?-s:s}return 0}))},
 'Table.Group':(t,keys,aggs)=>{const ks=typeof keys==='string'?[keys]:keys,idx=ks.map(c=>col(t,c)),groups=new Map;for(const r of t.rows){const key=idx.map(i=>r[i]),s=JSON.stringify(key);if(!groups.has(s))groups.set(s,{key,rows:[]});groups.get(s).rows.push(r)}return table([...ks,...aggs.map(a=>a[0])],Array.from(groups.values(),g=>[...g.key,...aggs.map(a=>a[1](table(t.columns,g.rows)))]))},
 'Table.TransformColumnTypes':(t,pairs)=>{const fs=pairs.map(([c,k])=>[col(t,c),k.type]);return table(t.columns,t.rows.map(row=>{const r=row.slice();for(const [i,k] of fs)if(r[i]!==null){if(k==='text')r[i]=String(r[i]);else if(k==='number'){r[i]=Number(r[i]);check(Number.isFinite(r[i]),'Invalid number')}else fail('Unsupported type: '+k)}return r}))},
 'List.Sum':a=>sum(numbers(a)),'List.Count':a=>list(a).length,'List.Average':a=>{const b=numbers(a);return b.length?sum(b)/b.length:null},
 'List.Max':a=>list(a).reduce((x,y)=>cmp(x,y)>0?x:y),'List.Min':a=>list(a).reduce((x,y)=>cmp(x,y)<0?x:y),
 'List.Select':(a,f)=>list(a).filter(x=>bool(f(x))),'List.Transform':(a,f)=>list(a).map(x=>f(x)),
 'Text.Upper':x=>x===null?null:x.toUpperCase(),'Text.Lower':x=>x===null?null:x.toLowerCase(),'Text.Trim':x=>x===null?null:x.trim(),'Text.Contains':(x,y)=>x===null?null:x.includes(y),'Text.Length':x=>x===null?null:x.length,
 'Number.Abs':x=>Math.abs(num(x)),'Number.RoundDown':x=>Math.floor(num(x)),'Number.RoundUp':x=>Math.ceil(num(x)),
 'Order.Ascending':0,'Order.Descending':1,'Int64.Type':{type:'number'}
}
export const catalogue=Object.keys(lib)
function visit(n,scope,resolve,host,depth=0){
 if(depth>512)fail('Expression depth limit reached',n.t)
 host?.mark?.(n)
 const descend=(child)=>visit(child,scope,resolve,host,depth+1)
 if(n.k==='ref'&&!scope.has(n.name))resolve(n)
 if(n.k==='let'||n.k==='record'){scope=new Set([...scope,...n.items.map(x=>x.name)]);n.items.forEach(x=>descend(x.value))}
 if(n.k==='each'||n.k==='fn')scope=new Set([...scope,...(n.params||['_'])]);
 if(n.k==='call'&&n.base.k==='ref'&&!scope.has(n.base.name)&&!host?.queries?.has(n.base.name))host?.validate?.(n.base.name,n.args.length,n.base.t)
 if(!host?.bindings&&!host?.queries?.has(n.base?.name)&&n.k==='call'&&n.base.k==='ref'&&!scope.has(n.base.name)){const f=Object.hasOwn(lib,n.base.name)&&lib[n.base.name];if(typeof f==='function'&&f.length!==n.args.length&&!(n.base.name==='Table.AddColumn'&&n.args.length===4))fail(`${n.base.name} expects ${f.length} arguments`,n.t)}
 for(const key of ['base','body','left','right','index','test','yes','no','alt','handler'])if(n[key])descend(n[key])
 for(const x of n.args|| (n.k==='{'?n.items:[]))descend(x)
}
function cell(fn,name){let state=0,value;return ()=>{if(state===3)throw value;if(state===1)fail('Circular dependency: '+name);if(!state){state=1;try{value=fn();state=2}catch(e){state=3;value=e;throw e}}return value}}
export function references(tree){const refs=[];visit(tree,new Set,n=>refs.push({name:n.name,at:n.t.at,end:n.t.end}),{bindings:true});return refs}
const tagged=Symbol('metadata')
function plain(x){return x?.[tagged]?x.value:x}
export function evaluate({queries,active,step,inspect,limit,items},host){
 let remaining=Number.isSafeInteger(items)?Math.max(0,Math.min(items,50000000)):50000000
 function reserve(size,t){if((remaining-=size)<0)fail('Enumeration limit reached',t)}
 const trees=new Map,env=new Map(Object.entries(host?.bindings||lib).map(([key,x])=>[key,()=>x])),refs=new Set
 const metadata=Object.assign(x=>x?.[tagged]?x.metadata:{},{preserveMetadata:true})
 const replace=Object.assign((x,m)=>({[tagged]:true,value:plain(x),metadata:plain(m)??{}}),{preserveMetadata:true})
 env.set('Value.Metadata',()=>metadata)
 env.set('Value.ReplaceMetadata',()=>replace)
 const valueIs=()=>fail('Unsupported dynamic Value.Is')
 env.set('Value.Is',()=>valueIs)
 const valueAs=()=>fail('Unsupported dynamic Value.As'),evaluateText=()=>fail('Expression.Evaluate must be called directly')
 env.set('Value.As',()=>valueAs)
 env.set('Expression.Evaluate',()=>evaluateText)
 let shared
 env.set('#shared',()=>{if(!shared){shared=Object.create(null);for(const key of env.keys())if(key!=='#shared')Object.defineProperty(shared,key,{enumerable:true,get:()=>plain(env.get(key)())})}return shared})
 const unknown={get:name=>()=>fail("The name '"+name+"' wasn't recognized",undefined,false),has:()=>false}
 let nesting=0
 const byName=new Map(queries.map(q=>[q.name,q]));let budget=Number.isSafeInteger(limit)?Math.max(0,Math.min(limit,2000000000)):200000000
 const owner=new WeakMap,inputs=new Set
 const validate=(name,count,t)=>{
  const range=host?.arity?.get(name)
  if(range&&(count<range[0]||count>range[1]))fail(`Unsupported overload: ${name} expects ${range[0]===range[1]?range[0]:range.join('–')} arguments`,t)
 }
 if(!byName.has(active))fail('Missing query: '+active)
 if(byName.size!==queries.length)fail('Duplicate query name')
 function prepare(name){if(trees.has(name))return;try{if(trees.size>=1024)fail('Dependency limit reached');const q=byName.get(name),tree=q.data?{k:'literal',value:q.data}:parse(q.code);trees.set(name,tree);visit(tree,new Set,n=>{if(byName.has(n.name)){if(name===active)refs.add(n.name);prepare(n.name)}else if(!env.has(n.name))fail('Unsupported or unknown: '+n.name,n.t);else{inputs.add(n.name);if(n.name==='#shared')for(const other of byName.keys())if(other!==name)prepare(other)}},{bindings:host?.bindings,queries:byName,validate,mark:n=>owner.set(n,name)})}catch(e){e.query??=name;throw e}}
 prepare(active)
 const root=trees.get(active),steps=root.k==='let'?root.items.map(x=>({name:x.name,at:x.token.at,end:x.value.end})):[]
 const meta={steps,inputs:[...inputs],dependencies:[...trees.keys()],refs:[...refs],final:root.body?.k==='ref'?root.body.name:null};if(inspect)return meta
 function enforce(value,spec){
  const original=value
  value=plain(value)
  if(!spec||spec.name==='any'||spec.nullable&&value===null)return original
  const kind=value===null?'null':value instanceof Uint8Array?'binary':value?.$kind || (Array.isArray(value)?'list':value instanceof Date?'date':host&&value instanceof host.Tbl||!host&&value?.columns&&value.rows?'table':({boolean:'logical',string:'text',object:'record'})[typeof value]||typeof value)
  check(kind===spec.name||spec.name==='anynonnull'&&value!==null||kind==='date'&&spec.name==='datetime','Expected '+spec.name+', received '+kind);return original
 }
 function run(n,s){try{
  if(--budget<0)fail('Evaluation limit reached',n.t)
  const ev=x=>plain(run(x,s))
  switch(n.k){
   case 'literal':return host && n.value?.type&&!n.value.fields&&!n.value.shape&&!(n.value.item&&(n.value.item.type!=='any'||n.value.item.shape)) ? n.value.type : n.value
   case 'as':return enforce(run(n.base,s),n.spec)
   case 'is':{const x=ev(n.base);try{enforce(x,n.spec);return true}catch(e){if(e.hard!==false)throw e;return false}}
   case 'project':{const x=ev(n.base),cs=n.fields;if(host&&x instanceof host.Tbl){if(!n.optional)return x.select(cs);return new host.Tbl(cs,x.r.map(r=>Object.fromEntries(cs.map(k=>[k,r[k]??null]))),x.t)}check(x!=null&&[null,Object.prototype].includes(Object.getPrototypeOf(x)),'Record required');const out=Object.create(null);for(const k of cs){const field=Object.getOwnPropertyDescriptor(x,k);check(n.optional||field,'Missing field: '+k);check(!Object.hasOwn(out,k),'Duplicate field: '+k);Object.defineProperty(out,k,field??{value:null,enumerable:true})}return out}
   case 'section':fail('A section document is imported, not evaluated');case 'ref':return s.get(n.name)()
   case 'let':case 'record':{const local=new Scope(s),record=Object.create(null);for(const x of n.items){const get=cell(()=>run(x.value,local),x.name);local.set(x.name,get);Object.defineProperty(record,x.name,{get,enumerable:true})}if(n.k==='record')return record;if(n===root&&step!=null&&steps[step])return local.get(steps[step].name)();return run(n.body,local)}
   case 'if':return run(bool(ev(n.test))?n.yes:n.no,s)
   case 'try':try{const value=run(n.body,s);return n.alt||n.handler?value:{HasError:false,Value:value}}catch(e){if(e.hard!==false)throw e;const detail=e.detail??{Reason:'Expression.Error',Message:e.message,Detail:null};return n.handler?ev(n.handler)(...n.handler.params.length?[detail]:[]):n.alt?run(n.alt,s):{HasError:true,Error:detail}}
   case 'error':{const x=ev(n.body);if(x&&typeof x==='object')throw Object.assign(Error(x.Message||'Expression.Error'),{detail:x,hard:false});fail(String(x),n.t,false);break}
   case 'not':{const b=ev(n.body);return b===null?null:!bool(b)}
   case '-':case '+':{const x=ev(n.body);return x===null?null:n.k==='-'?-num(x):num(x)}
   case 'each':case 'fn':return Object.assign((...a)=>{const p=n.params||['_'];check(a.length<=p.length&&a.length>=(n.spec?.filter(x=>!x.optional).length??1),'Wrong argument count');const values=p.map((x,i)=>i<a.length?enforce(a[i],n.spec?.[i].type):null);return enforce(run(n.body,new Scope(s,p.map((x,i)=>[x,()=>values[i]]))),n.returns)},{preserveMetadata:true})
   case 'unimplemented':fail('Value was not specified',n.t,false)
   case 'call':{const f=ev(n.base);if(typeof f!=='function')fail('Not a function',n.t);if(f===evaluateText){check(n.args.length===1||n.args.length===2,'Wrong argument count');const code=ev(n.args[0]),names=n.args[1]?ev(n.args[1]):null;if(typeof code!=='string')fail('Expression.Evaluate needs text',n.t,false);if(names!==null&&(typeof names!=='object'||Array.isArray(names)))fail('Expression.Evaluate needs a record of names',n.t,false);if(++nesting>16)fail('Expression.Evaluate nesting limit reached',n.t);try{const scope=new Scope(unknown,names?Object.keys(names).map(k=>[k,()=>names[k]]):[]);return run(parse(code),scope)}finally{nesting--}}if(f===valueAs){const spec=n.args[1]?.k==='literal'?n.args[1].value:null;if(n.args.length!==2||!spec?.type||spec.fields)fail('Unsupported Value.As type argument',n.t);return enforce(ev(n.args[0]),{name:spec.type,nullable:spec.nullable})}if(f===valueIs){const spec=n.args[1]?.k==='literal'?n.args[1].value:null;if(n.args.length!==2||!spec?.type||spec.fields)fail('Unsupported Value.Is type argument',n.t);const x=ev(n.args[0]);try{enforce(x,{name:spec.type,nullable:spec.nullable});return true}catch(e){if(e.hard!==false)throw e;return false}}if(f===metadata||f===replace)validate(f===metadata?'Value.Metadata':'Value.ReplaceMetadata',n.args.length,n.t);return f(...n.args.map(x=>f.preserveMetadata?run(x,s):ev(x)))}
   case '{':{
    const a=[]
    for(const x of n.items){
     if(x.op==='..'){const range=ev(x);if(a.length+range.length>1000000)fail('List limit reached',x.t);for(const z of range)a.push(z)}
     else {
      reserve(1,x.t)
      if(x.k==='literal')a.push(ev(x))
      else Object.defineProperty(a,a.length,{enumerable:true,configurable:true,get:cell(()=>ev(x),'list item '+a.length)})
     }
    }
    return a
   }
   case 'field':{const x=ev(n.base);if(n.optional&&host&&x instanceof host.Tbl&&!x.c.includes(n.name))return null;if(n.optional&&!(host&&x instanceof host.Tbl)&&!Object.hasOwn(x??{},n.name))return null;if(host&&x instanceof host.Tbl)return x.col(n.name);if(!host&&x?.columns&&x.rows)return lib['Table.Column'](x,n.name);check(x!=null&&Object.hasOwn(x,n.name),'Unknown field: '+n.name);return x[n.name]}
   case 'index':{const a=ev(n.base),i=ev(n.index);if(n.optional&&Number.isInteger(i)&&(i<0||i>=(a?.r||a?.rows||a)?.length))return null;if(host)return host.index(a,i,n.optional);check(Number.isInteger(i)&&i>=0&&i<(a.rows||a).length,'Index out of bounds');return a.rows?rec(a,a.rows[i]):a[i]}
   case 'op':{const left=run(n.left,s),a=plain(left),o=n.op;if(o==='meta'){const metadata=ev(n.right);check(metadata&&[null,Object.prototype].includes(Object.getPrototypeOf(metadata)),'Metadata must be a record');const fields=left?.[tagged]?Object.defineProperties(Object.create(null),{...Object.getOwnPropertyDescriptors(left.metadata),...Object.getOwnPropertyDescriptors(metadata)}):metadata;return {[tagged]:true,value:a,metadata:fields}}if(o==='??')return a??ev(n.right);if(o==='and'||o==='or'){const stop=o==='or';if(a===stop)return stop;if(a!==null)bool(a);const r=ev(n.right);if(r===stop)return stop;if(r!==null)bool(r);return a===null||r===null?null:!stop}const b=ev(n.right);switch(o){case '=':return host?host.eq(a,b):a===b;case '<>':return host?!host.eq(a,b):a!==b;case '>':return a===null||b===null?null:cmp(a,b)>0;case '<':return a===null||b===null?null:cmp(a,b)<0;case '>=':return a===null||b===null?null:cmp(a,b)>=0;case '<=':return a===null||b===null?null:cmp(a,b)<=0;case '&':if(a===null||b===null)return null;if(Array.isArray(a)&&Array.isArray(b)){reserve(a.length+b.length,n.t);return a.concat(b)}if(host&&a instanceof host.Tbl&&b instanceof host.Tbl)return host.bindings['Table.Combine']([a,b]);if([a,b].every(x=>typeof x==='object'&&[null,Object.prototype].includes(Object.getPrototypeOf(x))))return Object.defineProperties(Object.create(null),{...Object.getOwnPropertyDescriptors(a),...Object.getOwnPropertyDescriptors(b)});check(typeof a==='string'&&typeof b==='string');return a+b;case '..':{if(typeof a==='string'&&typeof b==='string'){check(a.length===1&&b.length===1,'Range bounds must be single characters');const lo=a.charCodeAt(0),size=Math.max(0,b.charCodeAt(0)-lo+1);if(size>50000)fail('Range too large',n.t);reserve(size,n.t);return Array.from({length:size},(_,i)=>String.fromCharCode(lo+i))}const len=Math.max(0,num(b)-num(a)+1);if(len>1000000)fail('Range too large',n.t);check(Number.isSafeInteger(len),'Invalid range length');reserve(len,n.t);return Array.from({length:len},(_,i)=>a+i)}}if(a===null||b===null)return null;if(host){const dur=host.bindings['Duration.From'];if(o==='-'&&a instanceof Date&&b instanceof Date)return dur((a-b)/86400000);if(o==='-'&&a?.$kind==='time'&&b?.$kind==='time'){const at=t=>t.hour*3600+t.minute*60+t.second;return dur((at(a)-at(b))/86400)}if(a?.$kind==='duration'&&typeof b==='number'&&(o==='*'||o==='/'&&b!==0))return dur((o==='*'?a.seconds*b:a.seconds/b)/86400);if(o==='*'&&typeof a==='number'&&b?.$kind==='duration')return dur(a*b.seconds/86400);if(o==='/'&&a?.$kind==='duration'&&b?.$kind==='duration'&&b.seconds!==0)return a.seconds/b.seconds;if(a instanceof Date&&b?.$kind==='duration'&&['+','-'].includes(o))return new Date(+a+(o==='+'?1:-1)*b.seconds*1000);if(a?.$kind==='duration'&&b?.$kind==='duration'&&['+','-'].includes(o))return dur((a.seconds+(o==='+'?1:-1)*b.seconds)/86400)}num(a);num(b);return o==='+'?a+b:o==='-'?a-b:o==='*'?a*b:a/b}
  }
 }catch(e){if((e instanceof TypeError||e instanceof RangeError)&&e.hard===undefined)e=Object.assign(new Error(e instanceof RangeError?'Evaluation exceeds engine limits':'Invalid argument type'+(n.base?.name?' for '+n.base.name:'')),{hard:true});e.at??=n.t?.at;e.end??=n.t?.end;e.query??=owner.get(n);if(n.k==='call'&&(e.frames?.length??0)<16)(e.frames??=[]).push({query:owner.get(n),at:n.t.at,end:n.end??n.t.end});throw e}}
 for(const [name,tree] of trees)env.set(name,cell(()=>{try{return run(tree,env)}catch(e){e.query??=name;throw e}},name))
 const raw=plain(env.get(active)()),value=raw&&Object.hasOwn(raw,'toJSON')&&!Object.keys(raw).includes('toJSON')?raw.type:raw;if(host)return value;if(typeof value==='function')fail('Function values cannot be previewed')
 const kind=value?.columns&&value.rows?'Table':Array.isArray(value)?'List':value===null?'Null':typeof value==='object'?'Record':typeof value==='boolean'?'Logical':typeof value==='string'?'Text':'Number'
 const result=kind==='Table'?table(value.columns,value.rows):table(['Value'],(Array.isArray(value)?value:[value]).map(x=>[x]))
 if(result.columns.length>500||result.rows.length>1000000||result.columns.length*result.rows.length>20000000)fail('Preview exceeds the result budget')
 return {...meta,...result,kind}
}
