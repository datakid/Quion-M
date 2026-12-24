import test from 'node:test'
import assert from 'node:assert/strict'
import '../m.js'
import {evaluate} from '../engines/m/index.js'
const table='#table({"a","b"},{{2,"x"},{1,"y"},{null,"z"}})'
const run=code=>evaluate({queries:[{name:'q',code}],active:'q'},globalThis.quionModel.hostFor([]))
const pad=n=>String(n)
const show=v=>{if(typeof v==='number'&&!Number.isFinite(v))return String(v);if(v?.r&&v?.c)return JSON.stringify([v.c,...v.r.map(x=>v.c.map(k=>x[k]??null))]);if(v instanceof Date)return 'D:'+[v.getFullYear(),v.getMonth()+1,v.getDate(),v.getHours(),v.getMinutes()].map(pad).join('-');return JSON.stringify(v)}
const cases=String.raw`1/0|Infinity
§
0/0|NaN
§
#infinity|Infinity
§
-#infinity|-Infinity
§
Number.IsNaN(0/0)|true
§
null+1|null
§
null*1|null
§
null&"a"|null
§
null=null|true
§
null<1|null
§
not null|null
§
null or true|true
§
false and error "x"|false
§
true or error "x"|true
§
{1,2}&{3}|[1,2,3]
§
"a"&"b"|"ab"
§
[a=1]&[b=2]|{"a":1,"b":2}
§
[a=1][b]?|null
§
{1,2}{5}?|null
§
#date(2024,1,1)<#date(2024,2,1)|true
§
#date(2024,1,1)=#date(2024,1,1)|true
§
Date.AddDays(#date(2024,1,1),1)-#date(2024,1,1)|{"$kind":"duration","seconds":86400}
§
#date(2024,1,1)+#duration(1,0,0,0)|D:2024-1-2-0-0
§
Duration.Days(#date(2024,3,1)-#date(2024,1,1))|60
§
#duration(1,0,0,0)+#duration(0,1,0,0)|{"$kind":"duration","seconds":90000}
§
{1,2}={1,2}|true
§
[a=1]=[a=1]|true
§
"a"<"B"|false
§
Number.Mod(-7,3)|-1
§
Text.Start("ab",5)|"ab"
§
Text.End("abc",2)|"bc"
§
Text.Middle("abc",1)|"bc"
§
Text.Middle("abc",5,1)|""
§
Text.Upper(null)|null
§
Text.Lower(null)|null
§
Text.Length(null)|null
§
Text.Trim(null)|null
§
Text.Proper("hELLO wORLD")|"Hello World"
§
Text.Trim("xxaxx","x")|"a"
§
Text.PadStart("7",3,"0")|"007"
§
Text.Combine({"a",null,"b"},",")|"a,b"
§
Text.From(12.5)|"12.5"
§
Text.From(true)|"true"
§
Text.From(null)|null
§
Text.PositionOf("banana","a")|1
§
Text.Split("a,b",",")|["a","b"]
§
Text.Contains(null,"a")|null
§
Text.StartsWith(null,"a")|null
§
Text.Replace(null,"a","b")|null
§
Text.BeforeDelimiter("a-b-c","-",1)|"a-b"
§
Text.AfterDelimiter("a-b-c","-",1)|"c"
§
Text.BetweenDelimiters("x[1]y","[","]")|"1"
§
Number.From(true)|1
§
Number.From("")|null
§
Number.From(#date(2024,1,1))|45292
§
Number.Abs(null)|null
§
Number.Sqrt(null)|null
§
Number.Round(null)|null
§
Number.Power(2,10)|1024
§
Logical.From("true")|true
§
Date.From("2024-03-05")|D:2024-3-5-0-0
§
Date.Year(null)|null
§
Date.Month(null)|null
§
Date.AddDays(null,1)|null
§
Date.StartOfMonth(null)|null
§
Date.DayOfWeek(#date(2024,1,7),Day.Monday)|6
§
Date.ToText(#date(2024,1,7),"yyyy-MM-dd")|"2024-01-07"
§
Date.ToText(#date(2024,1,7),[Format="dd/MM/yyyy"])|"07/01/2024"
§
List.Sum({})|null
§
List.Sum({1,null,2})|3
§
List.Average({})|null
§
List.Max({1,5,3})|5
§
List.Max({},0)|0
§
List.Count({})|0
§
List.Sort({3,1,2},Order.Descending)|[3,2,1]
§
List.Sort({"b","a"})|["a","b"]
§
List.Distinct({1,1,2})|[1,2]
§
List.Distinct({[a=1],[a=1]})|[{"a":1}]
§
List.Contains({{1}},{1})|true
§
List.PositionOf({1,2},3)|-1
§
List.FirstN({1,2,3},each _<3)|[1,2]
§
List.LastN({1,2,3},2)|[2,3]
§
List.Skip({1,2,3},each _<2)|[2,3]
§
List.Numbers(5,3)|[5,6,7]
§
List.Generate(()=>[i=0],each [i]<3,each [i=[i]+1],each [i])|[0,1,2]
§
List.Zip({{1,2},{3}})|[[1,3],[2,null]]
§
List.Range({1,2,3,4},1,2)|[2,3]
§
List.Repeat({1},3)|[1,1,1]
§
List.Reverse({1,2})|[2,1]
§
Record.FieldOrDefault([a=null],"a",5)|null
§
Record.FromList({1,2},{"a","b"})|{"a":1,"b":2}
§
Table.RowCount(Table.Distinct(#table({"a"},{{1},{1}})))|1
§
Table.Sort(@T,{{"a",Order.Ascending}})|[["a","b"],[null,"z"],[1,"y"],[2,"x"]]
§
Table.Sort(@T,"a")|[["a","b"],[null,"z"],[1,"y"],[2,"x"]]
§
Table.SelectRows(@T,each [a]<>null and [a]>1)|[["a","b"],[2,"x"]]
§
Table.FirstN(@T,1)|[["a","b"],[2,"x"]]
§
Table.FirstN(@T,each [a]<>null)|[["a","b"],[2,"x"],[1,"y"]]
§
Table.Skip(@T,2)|[["a","b"],[null,"z"]]
§
Table.RenameColumns(@T,{{"zz","c"}},MissingField.Ignore)|[["a","b"],[2,"x"],[1,"y"],[null,"z"]]
§
Table.RemoveColumns(@T,{"zz"},MissingField.Ignore)|[["a","b"],[2,"x"],[1,"y"],[null,"z"]]
§
Table.SelectColumns(@T,{"zz"},MissingField.UseNull)|[["zz"],[null],[null],[null]]
§
Table.ReplaceValue(@T,null,0,Replacer.ReplaceValue,{"a"})|[["a","b"],[2,"x"],[1,"y"],[0,"z"]]
§
Table.ReplaceValue(@T,"x","q",Replacer.ReplaceText,{"b"})|[["a","b"],[2,"q"],[1,"y"],[null,"z"]]
§
Table.AddColumn(#table({"a"},{{2}}),"d",each [a]*2,type number)|[["a","d"],[2,4]]
§
Table.TransformColumns(#table({"a"},{{"x"}}),{{"a",Text.Upper,type text}})|[["a"],["X"]]
§
Table.Group(#table({"k","v"},{{"a",1},{"a",2}}),"k",{"s",each List.Sum([v])})|[["k","s"],["a",3]]
§
Table.Group(#table({"k"},{{"a"},{"b"},{"a"}}),{"k"},{{"n",Table.RowCount}},GroupKind.Local)|[["k","n"],["a",1],["b",1],["a",1]]
§
Table.AddIndexColumn(#table({"a"},{{1}}),"i",1,1,Int64.Type)|[["a","i"],[1,1]]
§
Table.ExpandRecordColumn(#table({"r"},{{[x=1]}}),"r",{"x"})|[["x"],[1]]
§
Table.ExpandListColumn(#table({"l"},{{{}}}),"l")|[["l"],[null]]
§
Table.ColumnNames(Table.Pivot(#table({"k","v"},{{"a",1}}),{"a"},"k","v"))|["a"]
§
Table.Column(Table.SelectRows(@T,each [b]="y"),"a")|[1]
§
@T[a]|[2,1,null]
§
@T{0}[b]|"x"
§
@T{[b="y"]}[a]|1
§
Table.ColumnNames(Table.SelectColumns(@T,"b"))|["b"]
§
Table.First(#table({"a"},{}))|null
§
Table.RowCount(Table.FromRecords({}))|0
§
Value.Is(1,type number)|true
§
Value.Is("a",type number)|false
§
1 is number|true
§
"3" as text|"3"
§
let f=(x,optional y)=>y in f(1)|null
§
try 1/0|{"HasError":false,"Value":null}
§
(try error "m")[Error][Message]|"m"
§
(try error Error.Record("r","m"))[Error][Reason]|"r"
§
if null then 1 else 2|ERR
§
1+"a"|ERR
§
"a"+"b"|ERR
§
{1}{-1}|ERR
§
Text.Format("#{0}-#{1}",{"a",1})|"a-1"
§
Lines.FromText("a#(lf)b")|["a","b"]
§
Int64.From("3.5")|4
§
List.Accumulate({1,2,3},0,+)|ERR
§
let x = 1, y = x + 1 // c
in y|2
§
/* c */ 1|1
§
#"a b"|ERR`.split('\n§\n')
for(const line of cases){
 const at=line.lastIndexOf('|'),code=line.slice(0,at).replaceAll('@T',table),want=line.slice(at+1)
 test(line,()=>{if(want==='ERR')assert.throws(()=>run(code));else assert.equal(show(run(code)),want)})
}
