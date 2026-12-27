import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {format} from '../engines/m/format.js'
import {tokens} from '../engines/m/index.js'
const meaning=text=>tokens(text).map(t=>t.v).filter(v=>!/^\s+$/.test(v))
const cases=[
 ['1+2*-3','1 + 2 * -3'],
 ['{1..3}','{1..3}'],
 ['each [a]>1 and [b]<>null','each [a] > 1 and [b] <> null'],
 ['Table.SelectRows(x,each List.Contains({-1,2},[a]))','Table.SelectRows(x, each List.Contains({-1, 2}, [a]))'],
 ['x{[Item="S",Kind="Sheet"]}[Data]','x{[Item = "S", Kind = "Sheet"]}[Data]'],
 ['(a as number,optional b as text)=>a','(a as number, optional b as text) => a'],
 ['try x[y]? otherwise -x','try x[y]? otherwise -x'],
 ['type table [a=nullable text,b=Int64.Type]','type table [a = nullable text, b = Int64.Type]'],
 ['let a=1,b=a+1 in b','let\n    a = 1,\n    b = a + 1\nin\n    b'],
 ['let // start\n a=1, /* mid */ b=2\n// end\nin b','let\n    // start\n    a = 1,\n    /* mid */\n    b = 2\n    // end\nin\n    b'],
 ['let f=(x)=>let y=x in y in f(1)','let\n    f = (x) =>\n        let\n            y = x\n        in\n            y\nin\n    f(1)']
]
for(const [input,expected] of cases)test('format '+input.slice(0,40),()=>{
 const out=format(input)
 assert.deepEqual(meaning(out),meaning(input))
 assert.equal(format(out),out)
 if(!input.startsWith('let //'))assert.equal(out,expected)
})
test('format keeps every token and is stable on long code',()=>{
 const source=fs.readFileSync(new URL('./generated.test.js',import.meta.url),'utf8')
 const bodies=[...source.matchAll(/^ \w+:`(.*)`,$/gm)].map(m=>m[1].replaceAll('\\\\','\\')).filter(code=>!code.includes('${'))
 assert.ok(bodies.length>30)
 for(const code of bodies){const out=format(code,40);assert.deepEqual(meaning(out),meaning(code),code);assert.equal(format(out,40),out,code)}
})
test('format rejects unbalanced code',()=>{for(const code of ['(1','let a=1','[a}'])assert.throws(()=>format(code))})
test('very long and hostile input stays fast and controlled',async()=>{
 const {parse}=await import('../engines/m/index.js')
 assert.throws(()=>parse('1 /* open'),/Unterminated comment/)
 assert.throws(()=>parse('type '+'{'.repeat(20000)),/nesting/)
 const started=Date.now()
 format('1'+'+1'.repeat(100000))
 format('/*'.repeat(100000))
 assert.ok(Date.now()-started<5000,'formatter is no longer linear')
})
