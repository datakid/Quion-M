import '../m.js'
import {evaluate,parse,references} from '../engines/m/index.js'
import {readFile,writeFile} from 'node:fs/promises'
import {isDeepStrictEqual} from 'node:util'
const {hostFor,table}=globalThis.quionModel
const cases=process.argv[2]?JSON.parse(await readFile(process.argv[2],'utf8')):[]
if(!Array.isArray(cases))throw Error('Expected an array of cases')
const bindings=hostFor([]).bindings,inventory=new Set([...Object.keys(bindings),'Value.Metadata','Value.ReplaceMetadata']),counts=new Map,results=[]
for(const fixture of cases){
 const {active,queries,sources=[],expected}=fixture
 const result={active,passed:false,calls:Object.create(null)};results.push(result)
 try{
  const visited=new Set,observed=new Set
  function scan(name,depth){
   if(visited.has(name))return;visited.add(name)
   const query=queries.find(x=>x.name===name);if(!query?.code)return
   for(const {name:key} of references(parse(query.code))){
    if(queries.some(x=>x.name===key)){scan(key,depth+1);continue}
    const entry=counts.get(key)||{name:key,uses:0,maxDepth:0,registered:inventory.has(key),matchedCases:0}
    observed.add(key);entry.uses++;entry.maxDepth=Math.max(depth,entry.maxDepth);counts.set(key,entry)
   }
  }
  scan(active,0)
  const host=hostFor(sources)
  for(const [key,fn] of Object.entries(host.bindings)){
   if(typeof fn!=='function')continue
   host.bindings[key]=new Proxy(fn,{apply(target,self,args){
    const signature=key+'/'+args.length
    result.calls[signature]=(result.calls[signature]??0)+1
    return Reflect.apply(target,self,args)
   }})
  }
  const value=evaluate({active,queries},host);if(typeof value==='function')throw Error('Function requires invocation')
  const t=table(value),actual={columns:t.c,types:t.c.map(k=>t.t[k]??'any'),rows:t.r.map(row=>t.c.map(k=>row[k]??null))}
  const canonical=JSON.parse(JSON.stringify(actual,function(k,v){const x=this[k];if(x instanceof Date)return {$date:x.toISOString()};if(x instanceof Uint8Array)return {$binary:Array.from(x)};if(typeof x==='number'&&!Number.isFinite(x))return {$number:String(x)};if(typeof x==='function')throw Error('Function in output');return v}))
  if(!expected)throw Error('Missing expected output')
  result.passed=isDeepStrictEqual(canonical,expected)
  if(result.passed)for(const key of observed)counts.get(key).matchedCases++
  if(!result.passed){result.differences=[];for(const k of ['columns','types','rows']){const a=canonical[k],b=expected[k]||[];for(let i=0;i<Math.max(a.length,b.length);i++)if(!isDeepStrictEqual(a[i],b[i])){result.differences.push({field:k,index:i,actual:a[i],expected:b[i]});if(result.differences.length>=25)break}}}
 }catch(e){result.error={frames:e.frames,hard:e.hard,message:e.message,query:e.query,offset:e.at,end:e.end}}
}
const ranked=[...counts.values()].sort((a,b)=>b.uses-a.uses||b.maxDepth-a.maxDepth)
const passed=results.filter(r=>r.passed).length
await writeFile('coverage.json',JSON.stringify({note:'Static references do not prove invocation. Per-case calls count attempted host invocations by name/arity, including handled errors. Engine intrinsics and internal helpers are not tracked. No parity claim.',registered:[...inventory].sort(),withoutMatchedCase:[...inventory].filter(k=>!counts.get(k)?.matchedCases).sort(),observed:ranked,unresolved:ranked.filter(x=>!x.registered),passed,total:cases.length,results},null,2))
console.log(`coverage.json: ${passed}/${cases.length} matched`)
if(!cases.length||passed!==cases.length)process.exitCode=1
