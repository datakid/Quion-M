import test from 'node:test'
import assert from 'node:assert/strict'
import '../m.js'
import {evaluate} from '../engines/m/index.js'
const run=code=>evaluate({queries:[{name:'q',code}],active:'q'},globalThis.quionModel.hostFor([]))
const plain=value=>JSON.parse(JSON.stringify(value))
const errors='Table.AddColumn(#table({"A"},{{1},{2}}),"B",each if [A]=1 then error "bad" else 9)'
for(const [code,expected] of [
 ['Number.IntegerDivide(-7,2)',-3],
 ['Number.IntegerDivide(null,2)',null],
 ['Number.Round(Number.PI,2)',3.14],
 ['List.Difference({1,2,2,3},{2})',[1,2,3]],
 ['List.Intersect({{1,2,2,3},{2,2,2,1}})',[1,2,2]],
 ['List.Union({{1,2,2},{2,3}})',[1,2,2,3]],
 ['List.Split({1..5},2)',[[1,2],[3,4],[5]]],
 ['List.Mode({"A",1,3,3,5,5})',5],
 ['List.RemoveFirstN({1,2,3})',[2,3]],
 ['List.RemoveLastN({1,2,3},2)',[1]],
 ['List.InsertRange({1,4},1,{2,3})',[1,2,3,4]],
 ['List.ReplaceRange({1,9,9,4},1,2,{2,3})',[1,2,3,4]],
 ['Text.At("abc",1)','b'],
 ['Text.Insert("ad",1,"bc")','abcd'],
 ['Text.RemoveRange("abcd",1,2)','ad'],
 ['Text.ReplaceRange("abXd",2,1,"c")','abcd'],
 ['Text.PositionOfAny("abc",{"c","b"})',1],
 ['Date.Month(Date.StartOfQuarter(#date(2025,8,14)))',7],
 ['Date.Day(Date.EndOfQuarter(#date(2025,8,14)))',30],
 ['Date.DayOfYear(#date(2024,12,31))',366],
 ['Record.FieldNames(Record.RenameFields([a=1,b=2],{"a","x"}))',['x','b']],
 ['Record.FieldNames(Record.ReorderFields([a=1,b=2,c=3],{"c","a"}))',['c','b','a']],
 ['Record.RenameFields([a=error "unused",b=2],{"b","y"})[y]',2],
 ['Table.ColumnNames(Table.TransformColumnNames(#table({"a"},{{1}}),Text.Upper))',['A']],
 ['Table.RowCount(Table.RemoveFirstN(#table({"a"},{{1},{2}})))',1],
 ['Table.Max(#table({"a"},{{1},{3},{2}}),"a")[a]',3],
 ['Table.Min(#table({"a"},{{1},{3},{2}}),"a")[a]',1],
 [`Table.RowCount(Table.RemoveRowsWithErrors(${errors}))`,1],
 [`Table.SelectRowsWithErrors(${errors},{"B"}){0}[A]`,1],
 [`List.Sum(Table.Column(Table.ReplaceErrorValues(${errors},{"B",0}),"B"))`,9]
])test(code,()=>assert.deepEqual(plain(run(code)),expected))
for(const [code,pattern] of [
 ['let t=Table.FromColumns({List.Repeat({1},1500)},{"a"}), u=Table.FromColumns({List.Repeat({1},1500)},{"b"}) in try Table.Join(t,"a",u,"b") otherwise 0',/Join row limit/],
 ['try Number.IntegerDivide(1,0) otherwise 0',/division by zero/],
 ['try Text.At("a",0,1) otherwise 0',/Unsupported overload/]
])test('refuses '+code.slice(0,60),()=>assert.throws(()=>run(code),pattern))
for(const code of ['List.Combine(true)','Table.SelectRows(null,{"a"})','List.Reverse(1)','let f=(n)=>@f(n+1) in f(0)','Text.PadStart("a",1000000000)'])test('controlled failure: '+code,()=>assert.throws(()=>run('try '+(code.startsWith('let ')?'('+code+')':code)+' otherwise 0'),e=>e.hard===true&&!/Cannot read|is not|call stack/.test(e.message)))
for(const [code,expected] of [['Duration.Days(null)',null],['Date.Day(Date.StartOfDay(#datetime(2024,1,2,3,4,5)))',2],['Text.PadEnd("a",3,".")','a..']])test(code,()=>assert.deepEqual(plain(run(code)),expected))
for(const code of ['Text.Length(5)','Text.Upper(5)','Text.Contains(123,"2")','Text.Combine({1,2})','Number.Abs("-1")','Date.Year("2024-01-01")','List.Numbers("1",2)'])test('rejects like Excel: '+code,()=>{assert.throws(()=>run(code));assert.equal(run('try '+code+' otherwise "caught"'),'caught')})
const monthly=[{id:'a',path:'C:\\In\\jan.csv',c:['Region','Amount'],r:[['N','1']],headers:true},{id:'b',path:'C:\\In\\feb.csv',c:['Region','Amount'],r:[['S','2']],headers:true},{id:'c',path:'C:\\In\\old\\x.csv',c:['Region','Amount'],r:[['X','9']],headers:true}]
test('combine files from a mapped folder like Excel generated code',()=>{
 const code='let Source=Folder.Files("C:\\In"), Visible=Table.SelectRows(Source, each [Attributes]?[Hidden]? <> true), TransformFile=(content)=>Table.PromoteHeaders(Csv.Document(content,[Delimiter=",",Encoding=65001]),[PromoteAllScalars=true]), Added=Table.AddColumn(Visible,"Data",each TransformFile([Content])), Kept=Table.SelectColumns(Added,{"Name","Data"}), Out=Table.ExpandTableColumn(Kept,"Data",Table.ColumnNames(TransformFile(Visible{0}[Content]))) in Out'
 const out=evaluate({queries:[{name:'q',code}],active:'q'},globalThis.quionModel.hostFor(monthly))
 assert.deepEqual(out.r.map(x=>out.c.map(k=>x[k])),[['feb.csv','S','2'],['jan.csv','N','1']])
 assert.throws(()=>evaluate({queries:[{name:'q',code:'Folder.Files("C:\\Nowhere")'}],active:'q'},globalThis.quionModel.hostFor(monthly)),/Map this folder/)
})
test('Record.TransformFields keeps other fields lazy',()=>assert.equal(run('Record.TransformFields([a=error "unused",b=2],{"b",each _*3})[b]'),6))
