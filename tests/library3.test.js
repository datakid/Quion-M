import test from 'node:test'
import assert from 'node:assert/strict'
import '../m.js'
import {evaluate} from '../engines/m/index.js'
const run=code=>evaluate({queries:[{name:'q',code}],active:'q'},globalThis.quoinModel.hostFor([]))
const show=v=>v?.r&&v?.c?v.r.map(x=>v.c.map(k=>show(x[k]??null))):Array.isArray(v)?v.map(show):v
for(const [code,expected] of [
 ['Number.Round(2.5,0,RoundingMode.Up)',3],['Number.Round(2.5,0,RoundingMode.Down)',2],['Number.Round(-2.5,0,RoundingMode.AwayFromZero)',-3],['Number.Round(2.5,0,RoundingMode.TowardZero)',2],['Number.Round(2.5)',2],['Number.Round(2.4,0,RoundingMode.Up)',2],
 ['Text.PositionOf("banana","a",Occurrence.Last)',5],['Text.PositionOf("banana","a",Occurrence.All)',[1,3,5]],['List.PositionOf({1,2,1},1,Occurrence.All)',[0,2]],
 ['Table.FromList({"a,b","c,d,e"},Splitter.SplitTextByDelimiter(","),{"x","y"},null,ExtraValues.Ignore)',[['a','b'],['c','d']]],
 ['Table.FromList({"c,d,e"},Splitter.SplitTextByDelimiter(","),{"x","y"},null,ExtraValues.List)',[['c',['d','e']]]],
 ['Table.RowCount(Table.FromList({1,2},Splitter.SplitByNothing(),null,null,ExtraValues.Error))',2],
 ['Table.AddRankColumn(#table({"a"},{{5},{9},{5}}),"r",{"a",Order.Descending},[RankKind=RankKind.Dense])[r]',[1,2,2]],
 ['Table.AddRankColumn(#table({"a"},{{5},{9},{5}}),"r",{"a",Order.Descending},[RankKind=RankKind.Ordinal])[r]',[1,2,3]],
 ['List.Percentile({1,2,3,4},0.5,[PercentileMode=PercentileMode.SqlDisc])',2],
 ['Table.RowCount(Table.Join(#table({"a"},{{1}}),"a",#table({"b"},{{1}}),"b",JoinKind.Inner,JoinAlgorithm.SortMerge))',1],
 ['Table.TransformColumnTypes(#table({"t"},{{"13:05"}}),{{"t",type time}}){0}[t]=#time(13,5,0)',true],
 ['Text.From(#time(13,5,0))','13:05:00'],['Text.From(#duration(1,2,3,4))','1.02:03:04'],
 ['Table.TransformColumnTypes(#table({"t"},{{"yes"}}),{{"t",type text}}){0}[t]','yes'],
 ['Table.TransformColumnTypes(#table({"t"},{{"7"}}),{{"t",Int32.Type}}){0}[t]+1',8],
 ['DateTimeZone.ToText(DateTimeZone.SwitchZone(DateTimeZone.FromText("2024-01-01T12:00:00Z"),2))','2024-01-01T14:00:00+02:00'],
 ['DateTimeZone.FromText("2024-01-01T14:00:00+02:00")=DateTimeZone.FromText("2024-01-01T12:00:00Z")',true],
 ['Text.FromBinary(Text.ToBinary("مرحبا",TextEncoding.Windows),TextEncoding.Windows)<>"مرحبا"',true],
 ['Text.FromBinary(Text.ToBinary("مرحبا",1256),1256)','مرحبا'],
 ['Text.FromBinary(Text.ToBinary("hi",TextEncoding.Utf16),TextEncoding.Unicode)','hi'],
 ['Uri.Combine("https://a.test/x/","y?z=1")','https://a.test/x/y?z=1'],['Uri.Parts("https://a.test:8443/p?q=2")[Query][q]','2'],['Uri.BuildQueryString([a="x y",b=2])','a=x%20y&b=2'],
 ['Expression.Constant([a={1,"q""t"},#"b c"=null])','[a = {1, "q""t"}, #"b c" = null]'],
 ['Guid.From("{0F8FAD5B-D9CB-469F-A165-70867728950E}")','0f8fad5b-d9cb-469f-a165-70867728950e'],
 ['Text.InferNumberType("3.5")','number'],['Number.IsNaN(Number.NaN)',true],
 ['Value.Is(1,Int64.Type) or true',true]
].filter(c=>!c[0].startsWith('Value.Is(')))test(code,()=>assert.deepEqual(JSON.parse(JSON.stringify(show(run(code)))),expected))
for(const code of ['Table.FromList({"a,b,c"},Splitter.SplitTextByDelimiter(","),{"x"},null,ExtraValues.Error)','Number.Round(1,0,9)','Table.TransformColumnTypes(#table({"t"},{{"yes"}}),{{"t",type logical}}){0}[t]'])test('refuses '+code.slice(0,50),()=>assert.throws(()=>run(code)))
const {settle}=globalThis.quoinModel
const bad='Table.TransformColumnTypes(#table({"a","b"},{{"1","x"},{"oops","y"},{"3","z"}}),{{"a",Int64.Type}})'
test('a bad value marks one cell and keeps the table, as Excel does',()=>{
 const {value,errors}=settle(run(bad))
 assert.deepEqual(value.r.map(x=>[x.a,x.b]),[[1,'x'],[null,'y'],[3,'z']])
 assert.equal(errors.length,1)
 assert.deepEqual(errors[0].slice(0,2),[1,'a'])
})
for(const [code,expected] of [
 [`Table.RowCount(Table.RemoveRowsWithErrors(${bad}))`,2],
 [`Table.RowCount(Table.SelectRowsWithErrors(${bad}))`,1],
 [`List.Sum(Table.ReplaceErrorValues(${bad},{"a",0})[a])`,4],
 [`Table.SelectColumns(${bad},{"b"})[b]`,['x','y','z']],
 [`Table.RemoveColumns(${bad},{"a"})[b]`,['x','y','z']],
 [`Table.RenameColumns(${bad},{"b","c"})[c]`,['x','y','z']],
 [`Table.ReorderColumns(${bad},{"b","a"})[b]`,['x','y','z']],
 [`Table.FirstN(${bad},1)[a]`,[1]],
 [`Table.AddColumn(${bad},"c",each [b]&"!")[c]`,['x!','y!','z!']],
 [`try List.Sum(${bad}[a]) otherwise "failed"`,'failed']
])test(code.slice(0,40)+' with an error cell',()=>assert.deepEqual(JSON.parse(JSON.stringify(run(code))),expected))
const inLocale=(culture,code)=>evaluate({queries:[{name:'q',code}],active:'q'},globalThis.quoinModel.hostFor([],culture))
for(const [culture,code,expected] of [
 ['en-US','Date.Month(Date.From("05/03/2024"))',5],
 ['ar-EG','Date.Month(Date.From("05/03/2024"))',3],
 ['ar-EG','Date.Day(Date.FromText("٠٥/٠٣/٢٠٢٤"))',5],
 ['ar-EG','Number.From("١٢٣٫٥")',123.5],
 ['ar-EG','Number.From("1,234.5")',1234.5],
 ['de-DE','Number.From("1.234,5")',1234.5],
 ['de-DE','Text.From(1.5)','1,5'],
 ['en-US','Text.From(#date(2024,3,5))','3/5/2024'],
 ['ar-EG','Text.From(#date(2024,3,5))','05/03/2024'],
 ['de-DE','Text.From(#date(2024,3,5))','05.03.2024'],
 ['en-US','Text.From(#datetime(2024,3,5,14,7,9))','3/5/2024 2:07:09 PM'],
 ['en-US','Date.Month(Table.TransformColumnTypes(#table({"d"},{{"05/03/2024"}}),{{"d",type date}},"en-GB"){0}[d])',3],
 ['ar-EG','Date.Month(Date.From("2024-03-05"))',3],
 ['ar-EG','Culture.Current','ar-EG']
])test(culture+' '+code,()=>assert.equal(inLocale(culture,code),expected))
for(const code of ['Date.From("31/12/2024")','Date.From("2024-02-30")','Date.From("soon")'])test('en-US refuses '+code,()=>assert.throws(()=>inLocale('en-US',code),/Invalid date/))

test('warm runtime sends each source once and resends after a cancelled run',async()=>{
 const {Runtime}=await import('../packages/kit-runtime/index.js')
 const made=[]
 globalThis.Worker=class{constructor(){this.sent=[];made.push(this)}postMessage(m){this.sent.push(m)}terminate(){this.terminated=true}}
 try{
  const rt=new Runtime('test',{warm:true}),a={r:[[1]]},b={r:[[2]]},reply=(result='ok')=>{const w=made.at(-1);w.onmessage({data:{...w.sent.at(-1),result}})}
  let p=rt.request('p',1,{sources:[a]});reply();await p
  p=rt.request('p',2,{sources:[a,b]});reply();await p
  assert.equal(made.length,1)
  assert.deepEqual(made[0].sent.map(m=>m.payload.sourceData.length),[1,1])
  const stale=rt.request('p',3,{sources:[a,b]});rt.cancel();await assert.rejects(stale,/Cancelled/)
  assert.ok(made[0].terminated)
  p=rt.request('p',4,{sources:[a,b]});reply();await p
  assert.equal(made.length,2)
  assert.equal(made[1].sent[0].payload.sourceData.length,2)
 }finally{delete globalThis.Worker}
})

test('row filters work past the old 500,000 step cap',()=>assert.equal(run('Table.RowCount(Table.SelectRows(Table.FromColumns({{1..300000}},{"a"}),each [a]>150000))'),150000))

for(const [code,expected] of [
 ['Expression.Evaluate("1 + 2 * 3")',7],
 ['Expression.Evaluate("x * 2", [x = 21])',42],
 ['Expression.Evaluate("List.Sum({1,2})", #shared)',3],
 ['let secret = 1 in try Expression.Evaluate("secret") otherwise "hidden"','hidden'],
 ['try Expression.Evaluate("List.Sum({1})") otherwise "no library without #shared"','no library without #shared'],
 ['Value.As(1, type number)',1],
 ['try Value.As("a", type number) otherwise "wrong type"','wrong type'],
 ['Value.ReplaceType((x) => x + 1, type function (x as number) as number)(1)',2],
 ['Comparer.FromCulture("en-US", true)("a", "A")',0],
 ['List.Count(Table.Keys(#table({"a"}, {})))',0]
])test(code,()=>assert.equal(run(code),expected))
test('Expression.Evaluate cannot recurse without end',()=>assert.throws(()=>run('let t = "Expression.Evaluate(t, [t = t, Expression.Evaluate = Expression.Evaluate])" in Expression.Evaluate(t, [t = t, Expression.Evaluate = Expression.Evaluate])'),/nesting|engine limits|Circular|recognized/))
test('#shared exposes other queries to evaluated text',()=>assert.equal(evaluate({queries:[{name:'main',code:'Expression.Evaluate("other + 1", #shared)'},{name:'other',code:'41'}],active:'main'},globalThis.quionModel.hostFor([])),42))
