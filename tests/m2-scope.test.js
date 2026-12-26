import test from 'node:test'
import assert from 'node:assert/strict'
import {evaluate} from '../engines/m/index.js'
import '../m.js'

const value=code=>evaluate({active:'Q',queries:[{name:'Q',code}]},globalThis.quionModel.hostFor([]))

test('nested scopes shadow and capture correctly',()=>{
 assert.equal(value('let x = 1, f = (y) => x + y, g = (x) => f(x) + x in g(10)'),21)
 assert.equal(value('[a = 1, b = [a = 2, c = a + 1][c], d = a + b][d]'),4)
 assert.equal(value('let fact = (n) => if n = 0 then 1 else n * @fact(n - 1) in fact(5)'),120)
})
