import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {parse,evaluate} from '../engines/m/index.js'
import {format} from '../engines/m/format.js'
import '../m.js'

const stricter=new Set(['M-let-duplicate-name'])
const cases=fs.readFileSync(new URL('../docs/research/M/cases.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse)
const value=code=>evaluate({active:'Q',queries:[{name:'Q',code}]},globalThis.quionModel.hostFor([]))

for(const c of cases){
 const code=c.inputRef?.text
 if(code==null||stricter.has(c.id)||/^\s*(\[.*\]\s*)?section\b/.test(code))continue
 test(c.id,()=>{if(c.expectedRef.parse==='ok')parse(code);else assert.throws(()=>parse(code))})
}

test('field names starting with a digit',()=>{
 assert.equal(value('[1a = 2][1a]'),2)
 assert.equal(value('[Total 2nd = 3][Total 2nd]'),3)
 assert.match(format('[1a=2]'),/\b1a\b/)
})

test('nothing is of type none',()=>{
 assert.equal(value('1 is none'),false)
 assert.equal(value('null is none'),false)
})
