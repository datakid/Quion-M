import test from 'node:test'
import assert from 'node:assert/strict'
import {evaluate} from '../engines/m/index.js'
import '../m.js'

const value=code=>evaluate({active:'Q',queries:[{name:'Q',code}]},globalThis.quionModel.hostFor([]))

test('datetime clock windows',()=>{
 assert.equal(value('DateTime.IsInPreviousHour(DateTime.LocalNow() - #duration(0,1,0,0))'),true)
 assert.equal(value('DateTime.IsInNextNHours(DateTime.LocalNow() + #duration(0,2,0,0), 2)'),true)
 assert.equal(value('DateTime.IsInNextHour(#datetime(2000,1,1,0,0,0))'),false)
 assert.equal(value('Date.IsInYearToDate(#date(2000,1,1))'),false)
})

test('List.Modes, Table.SplitAt and Record.TransformFields',()=>{
 assert.equal(value('Text.Combine(List.Transform(List.Modes({1,2,2,3,3}), Text.From), ",")'),'2,3')
 assert.equal(value('Table.RowCount(Table.SplitAt(#table({"A"},{{1},{2},{3}}),1){1})'),2)
 assert.equal(value('Record.TransformFields([a="1"], {"a", Number.FromText})[a]'),1)
 assert.equal(value('Record.TransformFields([a=1], {"b", each _}, MissingField.UseNull)[b]'),null)
 assert.throws(()=>value('Record.TransformFields([a=1], {"b", each _})'),/Field not found/)
})
