import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {evaluate,parse} from '../engines/m/index.js'
import '../m.js'

const at=name=>new URL('../docs/research/M/'+name,import.meta.url)
const cases=JSON.parse(fs.readFileSync(at('oracle.json'),'utf8'))
const quote=s=>'"'+s.replaceAll('"','""')+'"'
const text=s=>quote(s.replaceAll('#(','#(#)('))
const harness=(source,open)=>`let
 cases = {
${cases.map(c=>`  {${quote(c.id)}, ${quote(c.source)}, ${source(c.code)}, ${source(c.expected)}}`).join(',\n')}
 },
 show = (v) => try Text.FromBinary(Json.FromValue(v)) otherwise "(cannot display)",
 check = (c) => let got = try ${open('c{2}')}, pass = try got[Value] = ${open('c{3}')} otherwise false in [Case = c{0}, Source = c{1}, Pass = pass, Actual = if got[HasError] then got[Error][Message] else show(got[Value])],
 rows = List.Transform(cases, check),
 failed = List.Select(rows, each not [Pass])
in
 Table.FromRecords(if List.IsEmpty(failed) then {[Case = "All " & Text.From(List.Count(rows)) & " passed", Source = "", Pass = true, Actual = ""]} else failed)
`
const file=harness(text,x=>`Expression.Evaluate(${x}, #shared)`)
const local=harness(code=>`() => ${code}`,x=>`${x}()`)
const run=code=>evaluate({active:'Q',queries:[{name:'Q',code}]},globalThis.quionModel.hostFor([]))

if(process.env.M2_WRITE)fs.writeFileSync(at('check.pq'),file)
for(const c of cases)test('oracle '+c.id,()=>assert.equal(run(`(${c.code}) = (${c.expected})`),true))
test('check.pq matches the cases and passes here',()=>{
 assert.equal(fs.readFileSync(at('check.pq'),'utf8'),file)
 parse(file)
 const result=run(local),name=result.c.indexOf('Case')
 assert.equal(result.r.length,1)
 assert.equal(result.r[0].Case??result.r[0][name],`All ${cases.length} passed`)
})
