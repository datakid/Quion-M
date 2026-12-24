import test from 'node:test'
import assert from 'node:assert/strict'
import '../m.js'
import {evaluate} from '../engines/m/index.js'
const sources=[
 {id:'csv',path:'C:\\Data\\sales.csv',c:['Region','Name','Amount','When'],r:[['North','ann lee','10','2024-03-01'],['South','bo di','5','2025-01-15'],['North','cy','7','2024-07-09']]},
 {id:'Sheet1',sheet:'Sheet1',path:'C:\\Data\\book.xlsx',c:['Region','Amount'],r:[['North',10],['South',5]]},
 {id:'Table1',c:['Region','Amount'],r:[['North',10],['South',5]]}]
const run=code=>evaluate({queries:[{name:'q',code}],active:'q'},globalThis.quionModel.hostFor(sources))
const head='Csv=Table.PromoteHeaders(Csv.Document(File.Contents("C:\\Data\\sales.csv"),[Delimiter=",", Columns=4, Encoding=65001, QuoteStyle=QuoteStyle.None]), [PromoteAllScalars=true]), T=Table.TransformColumnTypes(Csv,{{"Region", type text}, {"Name", type text}, {"Amount", Int64.Type}, {"When", type date}})'
const cases={
 csv:`T`,
 csvLocale:`Table.TransformColumnTypes(Csv,{{"Amount", type number}}, "en-US")`,
 excel:`let S=Excel.Workbook(File.Contents("C:\\Data\\book.xlsx"), null, true), D=S{[Item="Sheet1",Kind="Sheet"]}[Data], P=Table.PromoteHeaders(D, [PromoteAllScalars=true]) in P`,
 excelTrue:`Excel.Workbook(File.Contents("C:\\Data\\book.xlsx"), true){[Name="Sheet1"]}[Data]`,
 current:`Excel.CurrentWorkbook(){[Name="Table1"]}[Content]`,
 split:`Table.SplitColumn(T,"Name",Splitter.SplitTextByDelimiter(" ", QuoteStyle.Csv), {"Name.1","Name.2"})`,
 splitEach:`Table.SplitColumn(T,"Name",Splitter.SplitTextByEachDelimiter({" "}, QuoteStyle.Csv, false), {"A","B"})`,
 splitPos:`Table.SplitColumn(T,"Name",Splitter.SplitTextByPositions({0,2}), {"A","B"})`,
 splitTrans:`Table.SplitColumn(T,"Name",Splitter.SplitTextByCharacterTransition({"a".."z"},{" "}), {"A","B"})`,
 combine:`Table.CombineColumns(T,{"Region","Name"},Combiner.CombineTextByDelimiter(" ", QuoteStyle.None),"Merged")`,
 group:`Table.Group(T,{"Region"},{{"Count", each Table.RowCount(_), Int64.Type}, {"All", each _, type table [Region=nullable text, Name=nullable text]}})`,
 cond:`Table.AddColumn(T,"Band", each if [Amount] > 6 then "hi" else "lo", type text)`,
 year:`Table.AddColumn(T,"Y", each Date.Year([When]), Int64.Type)`,
 now:`Table.SelectRows(T, each [When] < Date.From(DateTime.LocalNow()))`,
 inYear:`Table.SelectRows(T, each Date.IsInPreviousYear([When]))`,
 merge:`let Csv=Table.PromoteHeaders(Csv.Document(File.Contents("C:\\Data\\sales.csv"))), T=Csv, M=Table.NestedJoin(T, {"Region"}, T, {"Region"}, "m", JoinKind.LeftOuter), E=Table.ExpandTableColumn(M, "m", {"Amount"}, {"m.Amount"}) in E`,
 trim:`Table.TransformColumns(T,List.Transform({"Name"}, each {_, Text.Trim, type text}))`,
 trim2:`Table.TransformColumns(T,{{"Name", Text.Proper, type text}, {"Amount", each _ * 2, Int64.Type}})`,
 ascription:`Table.AddColumn(T, "x", each [Amount] / 2, type number)`,
 renameAll:`Table.TransformColumnNames(T, Text.Upper)`,
 index:`Table.AddIndexColumn(T, "Index", 0, 1, Int64.Type)`,
 pivot:`Table.Pivot(Table.SelectColumns(T,{"Region","Name","Amount"}), List.Distinct(T[Region]), "Region", "Amount", List.Sum)`,
 unpivot:`Table.UnpivotOtherColumns(T, {"Region"}, "Attribute", "Value")`,
 types:`Table.TransformColumnTypes(T,{{"Amount", Percentage.Type}, {"When", type datetime}})`,
 typedTable:`#table(type table [a = number, b = text], {{1,"x"}})`,
 typedList:`type {number}`,
 proj:`T[[Region],[Amount]]`,
 recProj:`[a=1,b=2,c=3][[a],[c]]`,
 catchE:`try error "x" catch (e) => e[Message]`,
 catch0:`try error "x" catch () => 2`,
 meta:`Value.Metadata(1 meta [a=2])[a]`,
 sect:`let a = 1 in a`,
 esc:`"a#(tab)b#(cr,lf)#(00A9)#(#)("`,
 hex:`0xff`,
 notImpl:`try ... otherwise 3`,
 nullable:`let f=(x as nullable number) as nullable number => x in f(null)`,
 isNull:`null is nullable text`,
 asNum:`1 as number`,
 typeIs:`Value.Type(1)`,
 optSel:`T{0}[zz]?`,
 itemOpt:`T{[Region="zz"]}?`,
 errorsRec:`(try Error.Record("a","b","c"))[Value][Detail]`,
 errorDetail:`(try error [Reason="r", Message="m", Detail=5])[Error][Detail]`,
 fromCols:`Table.FromColumns({{1,2},{3}},{"a","b"})`,
 fromList:`Table.FromList({"a,b","c,d"}, Splitter.SplitTextByDelimiter(","), {"x","y"})`,
 toList:`Table.ToList(#table({"a","b"},{{"1","2"}}), Combiner.CombineTextByDelimiter("-"))`,
 recToTable:`Record.ToTable([a=1,b=2])`,
 recFromTable:`Record.FromTable(Record.ToTable([a=1]))`,
 colNames:`Table.ColumnsOfType(T, {type number, Int64.Type})`,
 tableType:`Value.Type(T)`,
 addKey:`Table.AddKey(T, {"Name"}, true)`,
 buffer:`Table.Buffer(T)`,
 binary:`Binary.FromText("aGk=", BinaryEncoding.Base64)`,
 decompress:`Table.FromRows(Json.Document(Binary.Decompress(Binary.FromText("i45WMlTSUapQitWJVjICsiqVYmMB", BinaryEncoding.Base64), Compression.Deflate)), let _t = ((type nullable text) meta [Serialized.Text = true]) in type table [a = _t, b = _t])`,
}
const show=v=>v?.r&&v?.c?[v.c,...v.r.map(x=>v.c.map(k=>show(x[k]??null)))]:v instanceof Date?[v.getFullYear(),v.getMonth()+1,v.getDate()].join('-'):v instanceof Uint8Array?Array.from(v):Array.isArray(v)?v.map(show):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).map(k=>[k,show(v[k])])):typeof v==='function'?'function':v
const result=name=>{const body=cases[name];return show(run(/^let /.test(body)?body:`let ${head} in ${body}`))}
const expected={"csv":[["Region","Name","Amount","When"],["North","ann lee",10,"2024-3-1"],["South","bo di",5,"2025-1-15"],["North","cy",7,"2024-7-9"]],"csvLocale":[["Region","Name","Amount","When"],["North","ann lee",10,"2024-03-01"],["South","bo di",5,"2025-01-15"],["North","cy",7,"2024-07-09"]],"excel":[["Region","Amount"],["North",10],["South",5]],"excelTrue":[["Region","Amount"],["North",10],["South",5]],"current":[["Region","Amount"],["North",10],["South",5]],"split":[["Region","Name.1","Name.2","Amount","When"],["North","ann","lee",10,"2024-3-1"],["South","bo","di",5,"2025-1-15"],["North","cy",null,7,"2024-7-9"]],"splitEach":[["Region","A","B","Amount","When"],["North","ann","lee",10,"2024-3-1"],["South","bo","di",5,"2025-1-15"],["North","cy",null,7,"2024-7-9"]],"splitPos":[["Region","A","B","Amount","When"],["North","an","n lee",10,"2024-3-1"],["South","bo"," di",5,"2025-1-15"],["North","cy","",7,"2024-7-9"]],"splitTrans":[["Region","A","B","Amount","When"],["North","ann"," lee",10,"2024-3-1"],["South","bo"," di",5,"2025-1-15"],["North","cy",null,7,"2024-7-9"]],"combine":[["Merged","Amount","When"],["North ann lee",10,"2024-3-1"],["South bo di",5,"2025-1-15"],["North cy",7,"2024-7-9"]],"group":[["Region","Count","All"],["North",2,[["Region","Name","Amount","When"],["North","ann lee",10,"2024-3-1"],["North","cy",7,"2024-7-9"]]],["South",1,[["Region","Name","Amount","When"],["South","bo di",5,"2025-1-15"]]]],"cond":[["Region","Name","Amount","When","Band"],["North","ann lee",10,"2024-3-1","hi"],["South","bo di",5,"2025-1-15","lo"],["North","cy",7,"2024-7-9","hi"]],"year":[["Region","Name","Amount","When","Y"],["North","ann lee",10,"2024-3-1",2024],["South","bo di",5,"2025-1-15",2025],["North","cy",7,"2024-7-9",2024]],"merge":[["Region","Name","Amount","When","m.Amount"],["North","ann lee","10","2024-03-01","10"],["North","ann lee","10","2024-03-01","7"],["South","bo di","5","2025-01-15","5"],["North","cy","7","2024-07-09","10"],["North","cy","7","2024-07-09","7"]],"trim":[["Region","Name","Amount","When"],["North","ann lee",10,"2024-3-1"],["South","bo di",5,"2025-1-15"],["North","cy",7,"2024-7-9"]],"trim2":[["Region","Name","Amount","When"],["North","Ann Lee",20,"2024-3-1"],["South","Bo Di",10,"2025-1-15"],["North","Cy",14,"2024-7-9"]],"ascription":[["Region","Name","Amount","When","x"],["North","ann lee",10,"2024-3-1",5],["South","bo di",5,"2025-1-15",2.5],["North","cy",7,"2024-7-9",3.5]],"renameAll":[["REGION","NAME","AMOUNT","WHEN"],["North","ann lee",10,"2024-3-1"],["South","bo di",5,"2025-1-15"],["North","cy",7,"2024-7-9"]],"index":[["Region","Name","Amount","When","Index"],["North","ann lee",10,"2024-3-1",0],["South","bo di",5,"2025-1-15",1],["North","cy",7,"2024-7-9",2]],"pivot":[["Name","North","South"],["ann lee",10,null],["bo di",null,5],["cy",7,null]],"unpivot":[["Region","Attribute","Value"],["North","Name","ann lee"],["North","Amount",10],["North","When","2024-3-1"],["South","Name","bo di"],["South","Amount",5],["South","When","2025-1-15"],["North","Name","cy"],["North","Amount",7],["North","When","2024-7-9"]],"types":[["Region","Name","Amount","When"],["North","ann lee",10,"2024-3-1"],["South","bo di",5,"2025-1-15"],["North","cy",7,"2024-7-9"]],"typedTable":[["a","b"],[1,"x"]],"typedList":"list","proj":[["Region","Amount"],["North",10],["South",5],["North",7]],"recProj":{"a":1,"c":3},"catchE":"x","catch0":2,"meta":2,"sect":1,"esc":"a\tb\r\n©#(","hex":255,"notImpl":3,"nullable":null,"isNull":true,"asNum":1,"typeIs":"number","optSel":null,"itemOpt":null,"errorsRec":"c","errorDetail":5,"fromCols":[["a","b"],[1,3],[2,null]],"fromList":[["x","y"],["a","b"],["c","d"]],"toList":["1-2"],"recToTable":[["Name","Value"],["a",1],["b",2]],"recFromTable":{"a":1},"colNames":["Amount"],"tableType":"table","addKey":[["Region","Name","Amount","When"],["North","ann lee",10,"2024-3-1"],["South","bo di",5,"2025-1-15"],["North","cy",7,"2024-7-9"]],"buffer":[["Region","Name","Amount","When"],["North","ann lee",10,"2024-3-1"],["South","bo di",5,"2025-1-15"],["North","cy",7,"2024-7-9"]],"binary":[104,105],"decompress":[["a","b"],["1","x"],["2","y"]]}
for(const [name,value] of Object.entries(expected))test('generated code: '+name,()=>assert.deepEqual(JSON.parse(JSON.stringify(result(name))),value))
test('generated code: relative date filters run',()=>{assert.equal(result('now')[0].length,4);assert.equal(result('inYear')[0].length,4)})
