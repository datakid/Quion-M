const lex=/\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|#?"(?:[^"]|"")*"|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|#?[\p{L}_][\p{L}_\d]*(?:\.[\p{L}_][\p{L}_\d]*)*|=>|<>|<=|>=|\.\.|\?\?|./gu
const decode=s=>s.includes('"')?s.slice(s.indexOf('"')+1,-1).replaceAll('""','"').replace(/#\((lf|cr|tab|#)\)/g,(_,k)=>({lf:'\n',cr:'\r',tab:'\t','#':'#'})[k]):s
const prec={'??':1,or:2,and:3,'=':4,'<>':4,'<':5,'>':5,'<=':5,'>=':5,'&':6,'+':6,'-':6,'*':7,'/':7,'..':8}
function op(k,a,b){switch(k){case '=':return eq(a,b);case '<>':return !eq(a,b);case '<':return a<b;case '>':return a>b;case '<=':return a<=b;case '>=':return a>=b;case '&':return Array.isArray(a)?a.concat(b):a instanceof Tbl?lib['Table.Combine']([a,b]):a&&typeof a==='object'?{...a,...b}:a==null||b==null?null:String(a)+b;case '..':return range(Math.max(0,b-a+1),a)}if(a==null||b==null)return null;switch(k){case '+':return num(a)+num(b);case '-':return a-b;case '*':return a*b;case '/':return a/b}}
function parse(src){let ts=[...src.matchAll(lex)].filter(m=>!/^\s|^\/\/|^\/\*/.test(m[0])),i=0,peek=(j=0)=>ts[i+j]?.[0],pos=()=>ts[i]?.index??src.length,take=()=>ts[i++]?.[0]??fail('Unexpected end of expression'),eat=k=>peek()===k&&!!take(),need=k=>eat(k)||fail('Expected '+k+' at position '+(pos()+1)),name=()=>decode(take()),label=()=>{let a=name();while(peek()&& ![']','=',','].includes(peek()))a+=' '+name();return a},many=(end,f)=>{let a=[];if(!eat(end)){do{a.push(f())}while(eat(','));need(end)}return a},access=(x,k,opt)=>{if(x instanceof Tbl)return x.col(k);if(own(x,k))return x[k]??null;if(!opt)fail('Field not found: '+k);return null}
 function expr(min=0){let start=pos(),s=take(),f
 if(s==='let'){let items=[];do{let k=name();need('=');let j=pos(),g=expr();items.push({k,g,code:src.slice(j,ts[i-1].index+ts[i-1][0].length)})}while(eat(','));need('in');let ret=expr();f=e=>{let env=Object.create(e);for(let {k,g} of items){let state=0,v;Object.defineProperty(env,k,{enumerable:true,configurable:true,get:()=>{if(state===1)fail('Circular reference: '+k);if(!state){state=1;v=g(env);state=2}return v}})}return ret(env)};f.items=items;f.ret=ret}
 else if(s==='each'){let g=expr();f=e=>x=>g(Object.assign(Object.create(e),{_:x}))}
 else if(s==='if'){let a=expr();need('then');let b=expr();need('else');let c=expr();f=e=>a(e)?b(e):c(e)}
 else if(s==='try'){let a=expr(),b=eat('otherwise')?expr():null;f=e=>{try{let v=a(e);return b?v:{HasError:false,Value:v}}catch(err){return b?b(e):{HasError:true,Error:{Message:err.message}}}}}
 else if(s==='error'){let a=expr();f=e=>fail(a(e))}
 else if(s==='type'){eat('nullable');let k=take();if(k==='table'&&eat('[')){let c=many(']',()=>{let n=label();need('=');eat('nullable');take();return n});f=()=>c}else f=()=>k}
 else if(s==='('){let j=i;while(ts[j]&&ts[j][0]!==')')j++;if(ts[j+1]?.[0]==='=>'||ts[j+1]?.[0]==='as'){let args=many(')',()=>{eat('optional');let n=name();if(eat('as')){eat('nullable');take()}return n});if(eat('as')){eat('nullable');take()}need('=>');let g=expr();f=e=>(...a)=>g(Object.create(e,Object.fromEntries(args.map((k,h)=>[k,{value:a[h]}]))))}else{f=expr();need(')')}}
 else if(s==='{'){let a=many('}',()=>expr());f=e=>a.flatMap(g=>g.spread?g(e):[g(e)])}
 else if(s==='['){if(eat(']'))f=()=>({});else{let k=label();if(eat('=')){let p=[[k,expr()]];while(eat(',')){let n=label();need('=');p.push([n,expr()])}need(']');f=e=>rec(p.map(([n,g])=>[n,g(e)]))}else{need(']');let opt=eat('?');f=e=>access(e._,k,opt)}}}
 else if(['-','+','not'].includes(s)){let g=expr(9);f=e=>s==='not'?!g(e):s==='-'?-g(e):+g(e)}
 else if(s.startsWith('"'))f=()=>decode(s)
 else if(/^\d/.test(s))f=()=>Number(s)
 else if(['true','false','null'].includes(s))f=()=>JSON.parse(s)
 else {let k=decode(s);f=e=>k in e?e[k]:own(lib,k)?lib[k]:e.$(k);f.ref=k}
 while(peek()){let a=f,k=peek();if(eat('(')){let p=many(')',()=>expr());f=e=>{let fn=a(e);if(typeof fn!=='function')fail('Expected a function: '+a.code);return fn(...p.map(g=>g(e)))}}
 else if(eat('[')){let n=label();need(']');let opt=eat('?');f=e=>access(a(e),n,opt)}
 else if(eat('{')){let g=expr();need('}');let opt=eat('?');f=e=>{let x=a(e),h=g(e),r=x instanceof Tbl?x.r:x;if(h&&typeof h==='object')return r.find(y=>Object.keys(h).every(j=>eq(y[j],h[j])))??(opt?null:fail('Row not found'));return access(r,h,opt)}}
 else if(own(prec,k)&&prec[k]>=min){take();let b=expr(prec[k]+1);f=e=>k==='and'?a(e)&&b(e):k==='or'?a(e)||b(e):k==='??'?a(e)??b(e):op(k,a(e),b(e));f.spread=k==='..'}else break}
 f.code=src.slice(start,ts[i-1].index+ts[i-1][0].length);return f}
 let fn=expr();if(peek())fail('Unexpected '+peek()+' at position '+(pos()+1));return fn
}
function steps(src){let f=parse(src);if(f.items&&f.ret.ref===f.items.at(-1)?.k)return f.items.map(({k,code})=>({k,code}));return [{k:'Result',code:src}]}
const script=ss=>'let\n    '+ss.map(s=>id(s.k)+' = '+s.code).join(',\n    ')+'\nin\n    '+id(ss.at(-1).k)
function evaluate(q,n=q.steps.length-1,stack=[]){if(stack.includes(q))fail('Circular query: '+q.name);let env=Object.create(null);env.$=k=>{let ref=project.queries.find(v=>v.name===k);if(!ref)fail('Unknown name or unsupported function: '+k);return evaluate(ref,undefined,[...stack,q])};env['Quion.Source']=k=>{let a=project.sources.find(v=>v.id===k);if(!a)fail('Missing source: '+k);return fromRows(a.c,a.r)};
 env['Excel.CurrentWorkbook']=()=>new Tbl(['Name','Content'],project.sources.map(s=>({Name:s.id,get Content(){return fromRows(s.c,s.r)}})))
 env['File.Contents']=path=>{let file=String(path).split(/[\\/]/).pop(),list=project.sources.filter(s=>s.file===file);if(!list.length)fail('Import '+file+' with New Source before using this query. Only imported sheets are available.');return list}
 env['Excel.Workbook']=(list,headers=false)=>new Tbl(['Name','Data','Item','Kind','Hidden'],list.map(s=>({Name:s.sheet||s.id,Item:s.sheet||s.id,Kind:'Sheet',Hidden:false,get Data(){let raw=s.headers===false?s.r:[s.c,...s.r];return headers?fromRows(raw[0].map(String),raw.slice(1)):fromRows(cols(s.c.length),raw)}})))
 env['Csv.Document']=list=>{let s=list[0];return fromRows(cols(s.c.length),s.headers===false?s.r:[s.c,...s.r])}
 return parse(script(q.steps.slice(0,n+1)))(env)}
