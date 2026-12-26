import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {evaluate,parse} from '../engines/m/index.js'
import {format} from '../engines/m/format.js'
import '../m.js'

const codes=JSON.parse(fs.readFileSync(new URL('../docs/research/M/oracle.json',import.meta.url),'utf8')).map(c=>c.code)
const run=code=>{try{return JSON.stringify(evaluate({active:'Q',queries:[{name:'Q',code}]},globalThis.quionModel.hostFor([])))}catch(e){return e.message.replace(/\d+/g,'#')}}
const clean=e=>!/TypeError|RangeError|ReferenceError/.test(e.name)&&!/is not a function|Cannot read|call stack/.test(e.message)

test('formatting keeps the result and is stable',()=>{
 for(const code of codes.filter(c=>!/Random|NewGuid|Now/.test(c)))for(const width of [100,20]){
  const out=format(code,width)
  assert.equal(run(out),run(code),code)
  assert.equal(format(out,width),out,code)
 }
})

test('broken input gives a normal error',()=>{
 for(const code of codes)for(let i=1;i<code.length;i+=7){
  try{parse(code.slice(0,i))}catch(e){assert.ok(clean(e),code.slice(0,i)+' -> '+e.message)}
 }
 for(const code of ['('.repeat(20000),'-'.repeat(50000)+'1','let f = (n) => @f(n+1) in f(0)']){
  try{evaluate({active:'Q',queries:[{name:'Q',code}]},globalThis.quionModel.hostFor([]))}catch(e){assert.ok(clean(e),e.message)}
 }
})
