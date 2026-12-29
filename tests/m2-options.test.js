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
