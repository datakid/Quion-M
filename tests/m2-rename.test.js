import test from 'node:test'
import assert from 'node:assert/strict'
import {evaluate} from '../engines/m/index.js'
import '../m.js'

test('queries written before the rename still run',()=>{
 const host=globalThis.quoinModel.hostFor([{id:'Sales',name:'Sales',c:['a'],r:[{a:1}]}])
 const run=code=>{try{return JSON.stringify(evaluate({active:'Q',queries:[{name:'Q',code}]},host))}catch(e){return e.message}}
 assert.equal(run('Quion.Source("Sales")'),run('Quoin.Source("Sales")'))
})
