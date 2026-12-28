import * as engine from '../engines/m/index.js'
import {Runtime} from '../packages/kit-runtime/index.js'
// Independent examples: https://learn.microsoft.com/powerquery-m/m-spec-values
// m-spec-functions, m-spec-error-handling, m-spec-sections and m-spec-lexical-structure.
window.engine=engine;window.parse=engine.parse
const output=document.querySelector('#results'),report=[]
const request=code=>({active:'Q',queries:[{name:'Q',code}],sources:[]})
const run=code=>engine.evaluate(request(code),quoinModel.hostFor([]))
function equal(actual,expected){if(!Object.is(actual,expected))throw Error(`Expected ${expected}, received ${actual}`)}
async function check(name,fn){
 try{await fn();report.push({name,passed:true})}
 catch(e){report.push({name,passed:false,message:e.message});console.error(name,e.message)}
 output.textContent=report.map(x=>(x.passed?'PASS ':'FAIL ')+x.name+(x.message?' · '+x.message:'')).join('\n')
}
async function rejects(fn,pattern){try{await fn()}catch(e){if(pattern.test(e.message))return e;throw e}throw Error('Expected rejection')}
for(const [code,expected] of [
 ['let #"a#(0020)b"=2 in #"a b"',2],['"A#(cr,lf)B"','A\r\nB'],
 ['0x2A + .5',42.5],['List.Sum({1..3})',6],
 ['([a=error "unused",b=2][[a],[b]])[b]',2],
 ['([a=error "unused"] & [a=3])[a]',3],
 ['Record.Combine({[a=error "unused"],[a=4]})[a]',4],
 ['Record.SelectFields([a=error "unused",b=3],{"a","b"})[b]',3],
 ['Record.AddField([a=error "unused"],"b",5)[b]',5],
 ['List.Transform({error "unused",3},each _+1){1}',4],
 ['let a=List.Transform({0,1},each if _=0 then error "bad" else 7) in (try a{0} otherwise 1)+a{1}',8],
 ['let n=2,f=(x)=>let n=x in each n+_ in f(3)(4)',7],
 ['let f=(n)=>if n=0 then 1 else n*@f(n-1) in f(5)',120],
 ['let f=(optional x as nullable number)=>x??8 in f()',8],
 ['let List.Sum=(x,y)=>x+y in List.Sum(1,2)',3],
 ['let f=(x as number) as number=>x, m=Value.Metadata in m(f(2 meta [A=7]))[A]',7],
 ['List.Count({error "unused",2})',2],['{error "unused",3}{1}',3],['try {1,error "bad"}{1} catch (e)=>e[Message]','bad'],
 ['Record.RemoveFields([bad=error "unused",ok=1],"bad")[ok]',1],['-null',null],
 ['Value.Metadata((1 meta [A=7]) meta [B=2])[A]',7],
 ['Value.Metadata(1 meta [bad=error "unused",ok=8])[ok]',8],
 ['Table.RowCount(Table.AddColumn(#table({"A"},{{1}}),"B",each error "unused"))',1],
 ['let t=Table.AddColumn(#table({"A"},{{1},{2}}),"B",each if [A]=1 then error "bad" else 9) in (try t{0}[B] otherwise 0)+t{1}[B]',9],
 ['Table.RowCount(Table.Group(#table({"K"},{{#date(2025,1,1)},{"2025-01-01T00:00:00.000Z"}}),{"K"},{{"N",each Table.RowCount(_)}}))',2],
 ['Table.RowCount(Table.Join(#table({"K"},{{1},{1}}),"K",#table({"V"},{{1},{1}}),"V"))',4],
 ['try Number.FromText("1,2,3","en-US") otherwise 9',123],
 ['Excel.CurrentWorkbook(){0}?',null],
 ['Number.Round(2.5)',2],['Number.Round(-3.5)',-4],['Number.RoundDown(-1.23,1)',-1.3],['Number.RoundUp(124,-1)',130],
 ['Number.FromText("1.234,50","de-DE")',1234.5],['Table.RowCount(Table.SelectRows(#table({"a"},{{1},{2}}), each [a]>1))',1],
 ['Combiner.CombineTextByDelimiter("|")(Splitter.SplitTextByDelimiter(",")("x,y"))','x|y'],
 ['Date.Day(Date.AddMonths(#date(2024,1,31),1))',29],['Time.Minute(#time(9,15,0))',15],
 ['Json.Document(Text.ToBinary("[1,2]")){1}',2],['null and false',false],['try error "bad" otherwise 4',4]
])await check(code,()=>equal(run(code),expected))
for(const [code,re] of [
 ['"',/Unterminated/],['let a=List.Transform({1},each a{0}) in try a{0} otherwise 0',/Circular/],
 ['try Table.TransformColumnTypes(#table({"a"},{{1}}),{{"a",type binary}}) otherwise 1',/Unsupported conversion/],
 ['try List.Sum({1},2) otherwise 0',/Unsupported overload/],['let f=Text.Upper in try f("a","tr") otherwise null',/Unsupported overload/],
 ['try List.Numbers(0,1000001) otherwise 1',/limit/],['try Unknown() otherwise 2',/Unsupported or unknown/],
 ['try Csv.Document({1}) otherwise 2',/snapshot/],['let a=b,b=a in try a otherwise 1',/Circular/],['('.repeat(300)+'1'+')'.repeat(300),/nesting/]
])await check(code.slice(0,75),()=>rejects(()=>run(code),re))
await check('Section attributes, visibility, semicolon and offsets',()=>{
 const src='[A=1] section #"Sales 1"; [B=2] shared #"a;b" = "x;"; privateQ = 1;'
 const [a,b]=parseSections(src,'sales.pq');equal(a.group,'Sales 1');equal(a.name,'a;b');equal(a.shared,true);equal(b.shared,false);equal(src.slice(a.at,a.end),'"x;"')
})
await check('Review aliases, shadowing and overload spans',()=>{
 const [a,b]=sourceAudit([{name:'A',code:'let read=File.Contents, path="x" in read(path & ".csv")'},{name:'B',code:'let File.Contents=each _, f=Text.Length in f(File.Contents("a"),2)'}])
 equal(a.paths[0].path,'x.csv');equal(b.paths.length,0);equal(b.unknown[0].startsWith('Unsupported overload: Text.Length @'),true)
})
await check('CSV at every chunk boundary',()=>{
 const src='A,B\r\n"","a""b"\r\n"雪\n🙂",2'
 for(let i=0;i<=src.length;i++){const p=delimitedParser(',');p.write(src.slice(0,i));p.write(src.slice(i));equal(JSON.stringify(p.finish()),JSON.stringify([['A','B'],['','a"b'],['雪\n🙂','2']]))}
})
await check('Mapped snapshot through Csv.Document',()=>{
 const host=quoinModel.hostFor([{path:'a.csv',c:['A'],r:[['one']]}]);equal(engine.evaluate(request('Csv.Document(File.Contents("a.csv")){1}[Column1]'),host),'one')
})
await check('Workbook mapped sheet',()=>{
 const host=quoinModel.hostFor([{path:'a.xlsx',sheet:'Sheet A',c:['A'],r:[[42]]}]);equal(engine.evaluate(request('Excel.Workbook(File.Contents("a.xlsx"),true){[Item="Sheet A"]}[Data]{0}[A]'),host),42)
})
await check('Transitive input identity and query shadowing',()=>{
 const p=request('List.Sum(2,3)+Up');p.queries.push({name:'List.Sum',code:'(x,y)=>x+y'},{name:'Up',code:'let file=File.Contents in file("data")'})
 const info=engine.evaluate({...p,inspect:true},quoinModel.hostFor([]));equal(info.inputs.join(','),'File.Contents');equal(info.dependencies.join(','),'Q,List.Sum,Up')
})
const runtime=new Runtime('../worker.js'),send=(p,options)=>runtime.request('checks',1,p,options)
await check('Worker preflight · UTF-16 span in dependency',async()=>{
 const p=request('Dep');const code='/*🙂*/ try Text.Length("a",1) otherwise 4';p.queries.push({name:'Dep',code})
 const e=await rejects(()=>send(p,{operation:'preflight'}),/Unsupported overload/);equal(e.query,'Dep');equal(code.slice(e.at,e.end),'Text.Length')
})
await check('Preflight does not demand errors',async()=>equal((await send(request('let a=error "stop" in a'),{operation:'preflight'})).steps.length,1))
await check('Worker deferred error frame',async()=>{
 const p=request('Dep(1)');p.queries.push({name:'Dep',code:'(x)=>error "stop"'})
 const e=await rejects(()=>send(p),/stop/);equal(e.query,'Dep');equal(e.frames[0].query,'Q')
})
await check('Worker step budget outside try',()=>rejects(()=>send(request('try 1+2 otherwise 0'),{budget:{steps:2}}),/limit/))
await check('Worker cumulative list budget outside try',()=>rejects(()=>send(request('try List.Count({1..3} & {4..6}) otherwise 0'),{budget:{items:7}}),/Enumeration limit/))
await check('Cancel then reuse runtime',async()=>{
 const pending=send(request('List.Numbers(0,500000)'));runtime.cancel();await rejects(()=>pending,/Cancelled/)
 equal((await send(request('List.Sum({1..4})'))).grid.r[0].Value,10)
})
await check('Source manifest files',async()=>{
 const source=await (await fetch('../source.js')).text(),paths=source.match(/const paths=`([^`]+)`/)[1].split(' ')
 for(let i=0;i<paths.length;i+=6)await Promise.all(paths.slice(i,i+6).map(async path=>{
  const r=await fetch('../'+path);if(!r.ok||!(await r.arrayBuffer()).byteLength||(!path.endsWith('.html')&&r.headers.get('content-type')?.includes('text/html')))throw Error(path)
 }))
})
const summary=`${report.filter(x=>x.passed).length}/${report.length} synthetic checks passed`
console.log(summary);output.textContent+='\n'+summary;output.dataset.done='true'
const link=document.createElement('a');link.textContent='Download check results';link.download='quoin-m-checks.json';link.href=URL.createObjectURL(new Blob([JSON.stringify({summary,report},null,2)],{type:'application/json'}));output.after(link)
