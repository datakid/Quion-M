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
