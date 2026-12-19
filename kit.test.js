import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {blank,part,migrate,encode,decode,inspect} from './packages/kit-io/project.js'
import {entries,zipFiles,pack,delimited} from './packages/kit-io/index.js'
import {Runtime} from './packages/kit-runtime/index.js'
import {dax,vba} from './engines/dv.js'
import {evaluate} from './engines/m/index.js'
import {million} from './packages/kit-ui/grid.js'
import {changed,additions} from './source.js'
import './m.js'

test('all upstream files remain and unmodified files match Git',async()=>{
 const index=JSON.parse(await readFile('tree.json','utf8'));assert.equal(index.truncated,false);assert.equal(index.sha,'5504a3df64aaed89c087e63d981195ebc578abd1')
 for(const {path,type,sha} of index.tree){if(type!=='blob')continue;const bytes=await readFile(path);if(!changed.includes(path))assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha,path)}
 for(const name of additions)assert.ok((await readFile(name)).length,name)
})
for(const app of ['m','d','v'])test('blank and draft round trip '+app,async()=>{
 const p=blank(app);assert.deepEqual(await decode(encode(p)),p);p.docs[0].code='😀\r\ninvalid(';p.docs.push(part('v','Class','End Sub','cls'));assert.deepEqual((await inspect(encode(p))).project,p)
})
test('legacy mixed workspace remains recoverable',async()=>{
 const raw=JSON.stringify({title:'Book',mode:'VBA',current:{DAX:0,VBA:1},active:'Sheet1',size:13,book:{Sheet1:[['A'],[false],[0],[null]]},docs:[{name:'A',mode:'DAX',code:'1'},{name:'B',mode:'VBA',code:'Dim b'}]})
 const p=migrate(raw),copy=await decode(encode(p));assert.equal(copy.original,raw);assert.equal(copy.active,copy.docs[1].id);assert.deepEqual(copy.book,JSON.parse(raw).book)
})
test('M unused dates and groups survive',async()=>{
 const raw=JSON.stringify({name:'M',index:0,groups:['empty'],queries:[{name:'A',steps:[{k:'X',code:'5'}]}],sources:[{id:'unused',c:['D'],r:[[{$quionDate:'2025-02-10'}]]}]});const p=await decode(encode(migrate(raw)));assert.equal(p.original,raw);assert.deepEqual(p.settings.groups,['empty']);assert.equal(p.book.unused[1][0].$quionDate,'2025-02-10')
})
test('preview v1 is still readable',async()=>{const file=pack({id:'p',name:'P',active:'a',queries:[{id:'a',name:'Q',code:'1',group:'Queries'}]});assert.equal((await inspect(file)).project.docs[0].code,'1')})
test('unknown versions, duplicate ID, corrupt data and paths refused',async()=>{
 const p=blank('m'),blob=encode(p),files=await entries(blob),bytes=new Uint8Array(await blob.arrayBuffer());bytes[60]^=1;await assert.rejects(decode(new Blob([bytes])));files.set('manifest.json',JSON.stringify({...JSON.parse(files.get('manifest.json')),schemaVersion:3}));await assert.rejects(decode(zipFiles(files)));files.set('../extra.txt','x');await assert.rejects(entries(zipFiles(files)));p.docs.push(p.docs[0]);assert.throws(()=>encode(p))
})
test('CSV quoting and rectangularity',()=>{assert.deepEqual(delimited('A,B\r\n"a,b",2').rows,[['a,b','2']]);assert.throws(()=>delimited('A,B\n1'))})
test('M typed grouping',()=>{
 const code='let Source = #table({"Region", "Amount"}, {{"N", "5"}, {"N", "7"}, {"S", "1"}}), Typed = Table.TransformColumnTypes(Source, {{"Amount", type number}}), Summary = Table.Group(Typed, {"Region"}, {{"Total", each List.Sum([Amount])}}) in Summary'
 const result=evaluate({active:'Q',queries:[{name:'Q',code}]},globalThis.quionModel.hostFor([]));assert.deepEqual(result.col('Total'),[12,1])
})
test('D and V local calculations',()=>{const book={Sales:[['Amount'],[5],[7]]};assert.equal(dax('EVALUATE ROW("Total", SUM(Sales[Amount]))',book).out[1][0],12);assert.equal(vba('Cells(2,2).Value = Sum(Range("A2:A3"))',structuredClone(book),'Sales').out[1][1],12);assert.equal(book.Sales[1].length,1)})
test('virtual extent',()=>assert.equal(million.get(999999,49),50000000))
test('runtime rejects replaced work and ignores stale replies',async()=>{
 let last;globalThis.Worker=class {constructor(){last=this}postMessage(m){this.m=m}terminate(){this.terminated=true}}
 try{const rt=new Runtime('test'),a=rt.request('p',1,{}),first=last,b=rt.request('p',2,{});await assert.rejects(a,/Cancelled/);assert.ok(first.terminated);last.onmessage({data:{...last.m,revision:1,result:'stale'}});last.onmessage({data:{...last.m,result:'ok'}});assert.equal(await b,'ok');assert.ok(last.terminated)}finally{delete globalThis.Worker}
})
