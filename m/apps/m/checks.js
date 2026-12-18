import {Runtime} from '../../packages/kit-runtime/index.js'
import {pack,unpack,delimited} from '../../packages/kit-io/index.js'
import {sample} from './sample.js'
export async function checks(progress){
 const runtime=new Runtime(new URL('./worker.js',import.meta.url)),results=[]
 const run=(code,extras={})=>runtime.request('checks',1,{queries:[{name:'Test',code}],active:'Test',...extras})
 const workbook=sample()
 const query=(active,step)=>run('',{queries:workbook.queries,active,step})
 async function test(name,fn){
  progress(name)
  try{if(!(await fn()))throw Error('Unexpected output');results.push('PASS  '+name)}catch(e){results.push('FAIL  '+name+' · '+e.message)}
 }
 for(const [name,code,value] of [
  ['Precedence','2 + 3 * 4',14],
  ['Nested closure','let x=2, f=(y)=>x+y in let x=9 in f(3)',5],
  ['Local shadowing','let List.Sum=(x)=>x+1 in List.Sum(3)',4],
  ['Lazy binding','let unused=error "ignored" in 4',4],
  ['Lazy field','[x=4,y=error "ignored"][x]',4],
  ['Error recovery','try error "x" otherwise 9',9],
  ['Quoted identifier','let #"成本 🧮"=8 in #"成本 🧮"',8],
  ['Range and transformation','List.Sum(List.Transform({1..5}, each _ * 2))',30],
  ['Non-final output','let a=4,b=9 in a',4],
  ['Strict logical','try (if 1 then 2 else 3) otherwise 7',7],
  ['Typed column','Table.AddColumn(#table({"x"},{{2}}),"y",each [x]*3,type number){0}[y]',6]
 ])await test(name,async()=>Object.is((await run(code)).rows[0][0],value))
 await test('Refuse unknown call in try',async()=>{try{await run('try Missing() otherwise 3');return false}catch(e){return e.at===4&&e.message.includes('Missing')}})
 await test('Detect cycle',async()=>{try{await run('let x=y,y=x in x');return false}catch(e){return e.message.includes('Circular')}})
 await test('Sample source step',async()=> (await query('Sales Overview',0)).rows.length===1440)
 await test('Sample output',async()=>{const t=await query('Sales Overview');return t.rows.length===1280&&t.columns.length===6&&t.rows.every(r=>r[5]===r[3]*r[4])})
 await test('Grouping',async()=>{const t=await query('Sales by Region');return t.rows.length===4&&t.rows.reduce((n,r)=>n+r[2],0)===1280})
 await test('Parameter chain',async()=> (await query('Top Products')).rows.length===5)
 await test('CSV quoting',()=>delimited('A,B\r\n"a,b","x""y\nz"').rows[0][1]==='x"y\nz')
 await test('Project round trip',async()=>{const p=await unpack(pack(workbook));return p.active===workbook.active&&p.queries.length===workbook.queries.length&&p.queries.every((q,i)=>['id','name','group','data','code'].every(k=>JSON.stringify(q[k])===JSON.stringify(workbook.queries[i][k])))})
 await test('Reject corrupted project',async()=>{const bytes=new Uint8Array(await pack(workbook).arrayBuffer());bytes[60]^=1;try{await unpack(new Blob([bytes]));return false}catch{return true}})
 await test('Cancellation',async()=>{const task=run('1');runtime.cancel();try{await task;return false}catch(e){return e.message==='Cancelled'}})
 return results
}
