import test from 'node:test'
import assert from 'node:assert/strict'
import {evaluate} from '../engines/m/index.js'
import '../m.js'

const value=code=>evaluate({active:'Q',queries:[{name:'Q',code}]},globalThis.quoinModel.hostFor([]))

test('keyed lookups keep their results',()=>{
 assert.equal(value('List.RemoveItems({1,2,1,"1"},{1}) = {2,"1"}'),true)
 assert.equal(value('List.ContainsAll({1,2},{2,1})'),true)
 assert.equal(value('List.ContainsAll({1,2},{"1"})'),false)
 assert.equal(value('List.ContainsAny({1,2},{3,2})'),true)
 assert.equal(value('Table.RowCount(Table.RemoveMatchingRows(#table({"a","b"},{{1,2},{3,4}}), {[a=1], [a=3,b=9]}))'),1)
 assert.equal(value('Table.ToRows(Table.Pivot(#table({"id","a","n"},{{1,"x",2},{1,"y",3},{2,"x",4},{2,"x",5}}),{"x","y","z"},"a","n",List.Sum)) = {{1,2,3,null},{2,9,null,null}}'),true)
})
