import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {evaluate} from '../engines/m/index.js'
import '../m.js'

const at=name=>new URL('../docs/research/M/'+name,import.meta.url)
const cases=JSON.parse(fs.readFileSync(at('oracle.json'),'utf8'))
const quote=s=>'"'+s.replaceAll('"','""')+'"'
const file=`let
 cases = {
${cases.map(c=>`  {${quote(c.id)}, ${quote(c.source)}, () => ${c.code}, () => ${c.expected}}`).join(',\n')}
 },
 rows = List.Transform(cases, each let got = try _{2}() in [Case = _{0}, Source = _{1}, Pass = if got[HasError] then false else got[Value] = _{3}(), Actual = if got[HasError] then got[Error][Message] else got[Value]])
in
 Table.FromRecords(rows)
`
const run=code=>evaluate({active:'Q',queries:[{name:'Q',code}]},globalThis.quionModel.hostFor([]))

if(process.env.M2_WRITE)fs.writeFileSync(at('check.pq'),file)
for(const c of cases)test('oracle '+c.id,()=>assert.equal(run(`(${c.code}) = (${c.expected})`),true))
test('check.pq matches the cases and passes here',()=>{
 assert.equal(fs.readFileSync(at('check.pq'),'utf8'),file)
 const result=run(file),pass=result.c.indexOf('Pass')
 assert.equal(result.r.length,cases.length)
 assert.ok(result.r.every(row=>(row.Pass??row[pass])===true))
})
