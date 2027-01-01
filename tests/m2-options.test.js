import test from 'node:test'
import assert from 'node:assert/strict'
import {evaluate} from '../engines/m/index.js'
import '../m.js'

const value=code=>evaluate({active:'Q',queries:[{name:'Q',code}]},globalThis.quoinModel.hostFor([]))
const t='#table({"id","n"},{{2,"a"},{1,"A"},{3,"b"}})'

test('documented optional arguments of common table functions',()=>{
 assert.equal(value(`Table.Sort(${t}, each [id]){0}[id]`),1)
 assert.equal(value(`Table.RowCount(Table.Distinct(${t}, {"n", Comparer.OrdinalIgnoreCase}))`),2)
 assert.equal(value(`Table.RowCount(Table.RemoveMatchingRows(${t}, {[id=1,n="x"]}, "id"))`),2)
 assert.equal(value(`Table.PositionOf(${t}, [id=3,n="x"], Occurrence.First, "id")`),2)
 assert.equal(value('Date.DayOfWeekName(#date(2024,3,5), "fr-FR")'),'mardi')
 assert.equal(value('Date.MonthName(#date(2024,3,5), "fr-FR")'),'mars')
 assert.equal(value('Date.DayOfWeekName(#date(2024,3,5))'),'Tuesday')
})

test('time and duration arithmetic, culture text and D format',()=>{
 assert.equal(value('#duration(1,0,0,0) * 2 = #duration(2,0,0,0)'),true)
 assert.equal(value('2 * #duration(1,0,0,0) / #duration(1,0,0,0)'),2)
 assert.equal(value('#time(23,0,0) - #time(1,0,0) = #duration(0,22,0,0)'),true)
 assert.equal(value('Number.ToText(-5, "D3")'),'-005')
 assert.equal(value('Text.From(1.5, "de-DE")'),'1,5')
 assert.equal(value('Number.ToText(1.1)'),'1.1')
 assert.equal(value('Text.From(1.1, "en-US")'),'1.1')
})

test('time parts of a datetime and percent text',()=>{
 assert.equal(value('Time.Minute(#datetime(2024,1,1,13,7,0))'),7)
 assert.equal(value('Time.Second(#time(1,2,3))'),3)
 assert.equal(value('Time.Hour(null)'),null)
 assert.equal(value('Percentage.From("12.5%")'),0.125)
})

test('dates read with a culture or format',()=>{
 assert.equal(value('Date.From("15/03/2024","en-GB") = #date(2024,3,15)'),true)
 assert.equal(value('Date.FromText("3/4/2024",[Culture="en-US"]) = #date(2024,3,4)'),true)
 assert.equal(value('Date.FromText("15 03 2024",[Format="dd MM yyyy"]) = #date(2024,3,15)'),true)
 assert.equal(value('Date.From("")'),null)
 assert.equal(value('Time.From("12:00 AM") = #time(0,0,0)'),true)
 assert.throws(()=>value('Date.FromText("31/02/2024",[Format="dd/MM/yyyy"])'),/Invalid date/)
 assert.throws(()=>value('Date.From("15/03/2024","xx-XX")'),/Unsupported/)
})

test('dates written in another culture',()=>{
 assert.equal(value('Date.ToText(#date(2024,3,5), "dd/MM/yyyy", "en-GB")'),'05/03/2024')
 assert.equal(value('Date.ToText(#date(2024,3,5), [Format="d MMM yyyy", Culture="de-DE"])'),'5 März 2024')
 assert.equal(value('DateTime.ToText(#datetime(2024,3,5,14,7,0), [Format="HH:mm dd.MM", Culture="de-DE"])'),'14:07 05.03')
 assert.equal(value('Date.ToText(null, [Culture="fr-FR"])'),null)
 assert.throws(()=>value('Date.ToText(#date(2024,3,5), "D", "fr-FR")'),/Unsupported/)
})

test('Web.Contents reads a mapped copy and never fetches',()=>{
 const host=globalThis.quoinModel.hostFor([{path:'https://example.test/a.csv',name:'a',c:['Column1'],r:[['x']]}])
 const run=code=>evaluate({active:'Q',queries:[{name:'Q',code}]},host)
 assert.equal(run('Table.RowCount(Csv.Document(Web.Contents("https://example.test/a.csv")))'),2)
 assert.throws(()=>run('Csv.Document(Web.Contents("https://example.test/other.csv"))'),/Map this path/)
 assert.throws(()=>run('Web.Contents("https://example.test/a.csv", [Timeout=1])'),/Unsupported Web.Contents options/)
})
