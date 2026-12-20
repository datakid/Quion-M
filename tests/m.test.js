import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Script,createContext} from 'node:vm'
import '../m.js'
import {evaluate} from '../engines/m/index.js'
import {entries,zipFiles} from '../packages/kit-io/index.js'
const host=globalThis.quionModel.hostFor([])
const run=(code,step)=>evaluate({queries:[{name:'Check',code}],active:'Check',step},host)
const cases=[
 ['let x = 2, f = (y) => x * y in f(5)',10],
 ['let a = b + 1, b = 4 in a',5],
 ['let bad = error "unused" in 1',1],
 ['let f = (optional n as nullable number) as number => n ?? 9 in f()',9],
 ['let f = (x as number) => x in try f("x") otherwise 0',0],
 ['let f = (x) => if x = 0 then 1 else x * @f(x - 1) in f(5)',120],
 ['[Unit Price = 2][Unit Price]',2],
 ['[A=1][B]? ?? 2',2],
 ['(try error "bad")[Error][Message]','bad'],
 ['null and false',false],['null or false',null],['null or true',true],
 ['List.Sum({1..4} & {5})',15],['List.Sum({null})',null],
 ['List.Accumulate({1..3}, 1, (x,y) => x * y)',6],
 ['List.Zip({{1,2},{3}}){1}{1}',null],
 ['Text.Combine({"A",null,"B"}, "-")','A-B'],
 ['Date.Day(Date.AddMonths(#date(2024,1,31),1))',29],
 ['Table.RowCount(Table.ExpandListColumn(#table({"A"}, {{{1,2}}}), "A"))',2],
 ['Table.ExpandRecordColumn(#table({"R"}, {{[X=5]}}), "R", {"X"}){0}[X]',5]
]
for(const [code,expected] of cases)test(code,()=>assert.deepEqual(run(code),expected))
test('step preview uses the full scope',()=>assert.equal(run('let A = B + 1, B = 4 in B',0),5))
test('cycle diagnostics',()=>assert.throws(()=>run('let a=b,b=a in a'),/Circular dependency/))
test('unresolved reference cannot be caught',()=>assert.throws(()=>run('try Unknown.Function() otherwise null'),/Unsupported or unknown/))
test('typed group totals',()=>{
 const result=run('let Source = #table({"Region","Amount"},{{"N","5"},{"S","1"},{"N","7"}}), Typed = Table.TransformColumnTypes(Source,{{"Amount",type number}}) in Table.Group(Typed,{"Region"},{{"Total",each List.Sum([Amount])}})')
 assert.deepEqual(result.c,['Region','Total']);assert.deepEqual(result.r,[{Region:'N',Total:12},{Region:'S',Total:1}])
})
test('archive round trip',async()=>assert.equal((await entries(zipFiles(new Map([['sample.pq','Été']])))).get('sample.pq'),'Été'))
test('classic scripts compile together',async()=>{
 const html=await readFile('index.html','utf8'),scripts=[]
 for(const [,path] of html.matchAll(/<script src="(.*?)"/g))if(!['xlsx.js','lucide.js'].includes(path))scripts.push(await readFile(path,'utf8'))
 new Script(scripts.join('\n;\n'))
})
test('CSV quote and Unicode chunk boundaries',async()=>{
 const context=createContext({});new Script(await readFile('imports.js','utf8')).runInContext(context)
 const parser=context.delimitedParser(',');for(const ch of 'a,b\r\n"a""b","木\nÉ"')parser.write(ch)
 assert.equal(JSON.stringify(parser.finish()),JSON.stringify([['a','b'],['a"b','木\nÉ']]))
})
test('source manifest covers application imports',async()=>{
 const source=await readFile('source.js','utf8'),files=source.match(/const paths=`([^`]+)`/)[1].split(' ')
 for(const file of files)assert.ok((await readFile(file)).length,file)
 const html=await readFile('index.html','utf8');for(const [,path] of html.matchAll(/(?:src|href)="(.*?)"/g))assert.ok(files.includes(path),path)
})
