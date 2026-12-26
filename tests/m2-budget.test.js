import test from 'node:test'
import assert from 'node:assert/strict'
import {evaluate} from '../engines/m/index.js'
import '../m.js'

const value=code=>evaluate({active:'Q',queries:[{name:'Q',code}]},globalThis.quionModel.hostFor([]))

test('ordinary repeated lists stay inside the item budget',()=>{
 assert.equal(value('List.Count(List.Accumulate({1..3000}, {}, (s,x) => s & {x}))'),3000)
 assert.equal(value('List.Count(List.Select({1..3000}, each List.Contains({1..1000}, _)))'),1000)
})

test('runaway list growth is still stopped',()=>{
 assert.throws(()=>value('List.Count(List.Accumulate({1..50000}, {}, (s,x) => s & {x}))'),/Enumeration limit/)
})
