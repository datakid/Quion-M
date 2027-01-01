import test from 'node:test'
import assert from 'node:assert/strict'
import {parse,evaluate} from '../engines/m/index.js'
import '../m.js'

const run=queries=>evaluate({active:queries[0].name,queries},globalThis.quoinModel.hostFor([]))

test('section documents parse into members',()=>{
 const tree=parse('[Version = "1.0"]\nsection S;\n[a=1] shared A = B + 1;\nB = 1;')
 assert.deepEqual([tree.name,tree.members.map(m=>[m.name,m.shared])],['S',[['A',true],['B',false]]])
 assert.throws(()=>parse('section S; A = 1; A = 2;'),/Duplicate/)
 assert.throws(()=>parse('section S; A = 1'))
 assert.throws(()=>run([{name:'Q',code:'section S; A = 1;'}]),/imported, not evaluated/)
})
