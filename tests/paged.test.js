import test from 'node:test'
import assert from 'node:assert/strict'
import '../m.js'
import {evaluate} from '../engines/m/index.js'
const rows=Array.from({length:12},(_,i)=>[i===3?'  paid\u0007 ':i%4===2?'paid':'free',i%2?'B':7,'صنف '+(i+1),i===5?0:i===6?null:i+1,0.5,i%3?'A':'C'])
const stock={id:'Stock',c:['kind','ref','name ','qty','price','group'],r:rows}
const master=`let
 Source = Excel.CurrentWorkbook(){[Name="Stock"]}[Content],
 Clean = Table.TransformColumns(Source, {{"kind", each if _ = null then null else Text.Trim(Text.Clean(_)), type text}}),
 Typed = Table.TransformColumnTypes(Clean, {{"ref", type any}, {"name ", type text}, {"qty", Int64.Type}, {"price", type number}}),
 Kept = Table.SelectRows(Typed, each [qty] <> null and [qty] <> 0),
 Valued = Table.AddColumn(Kept, "value", each [qty] * [price], type number)
in Valued`
const pages=`let
 Source = Table.SelectRows(Master, each [kind] = "free"),
 Trimmed = Table.RemoveColumns(Source, {"missing", "ref", "kind", "group"}, MissingField.Ignore),
 Indexed = Table.AddIndexColumn(Trimmed, "i", 0, 1, Int64.Type),
 Chunked = Table.AddColumn(Indexed, "chunk", each Number.IntegerDivide([i], 3), Int64.Type),
 Grouped = Table.Group(Chunked, {"chunk"}, {{"data", each _, type table}, {"total", each List.Sum([value]), type number}}),
 Processed = Table.AddColumn(Grouped, "done", each let t = [data], n = Table.RowCount(t), s = [total], a = Table.AddIndexColumn(t, "j", 1, 1, Int64.Type), b = Table.AddColumn(a, "page total", each if [j] = n then s else null, type number) in b),
 Expanded = Table.ExpandTableColumn(Processed[[done]], "done", {"name ", "value", "page total"})
in Expanded`
const run=active=>{const v=evaluate({queries:[{name:'Master',code:master},{name:'Pages',code:pages},{name:'Empty',code:'Table.SelectRows(Master, each [kind] = "nobody")'}],active},globalThis.quoinModel.hostFor([stock]));return {c:v.c,r:v.r.map(row=>v.c.map(k=>row[k]??null))}}
test('cleaned source keeps the rows with a quantity',()=>{
 const out=run('Master')
 assert.equal(out.r.length,10)
 assert.equal(out.r.filter(r=>r[0]==='paid').length,3)
 assert.deepEqual(out.r[3].slice(0,4),['paid','B','صنف 4',4])
})
test('paged report puts each page total on its last row',()=>{
 const out=run('Pages')
 assert.deepEqual(out.c,['name ','value','page total'])
 assert.deepEqual(out.r.map(r=>r[1]),[0.5,1,2.5,4,4.5,5,6])
 assert.deepEqual(out.r.map(r=>r[2]),[null,null,4,null,null,13.5,6])
})
test('an empty result keeps its columns',()=>{
 const out=run('Empty')
 assert.equal(out.r.length,0)
 assert.deepEqual(out.c,['kind','ref','name ','qty','price','group','value'])
})
