import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import library from '../packages/kit-editor/library.js'
const code=fs.readFileSync(new URL('../packages/kit-editor/index.js',import.meta.url),'utf8')
const from=code.indexOf('const lexeme='),to=code.indexOf('function parameters(')
const context=new Function(code.slice(from,to).replace('export function context','function context')+';return context')()
test('help data carries real signatures',()=>{
 assert.match(library['Table.SelectRows'][0],/^\(table as table, condition as function\)/)
 assert.ok(library['Table.SelectRows'][1].length>10)
})
for(const [before,expected] of [
 ['Table.SelectRows(Source, each ',{call:'Table.SelectRows',argument:1}],
 ['Table.Group(Source, {"a", "b"}, {{"n", each List.Sum(',{call:'List.Sum',argument:0}],
 ['Table.Group(Source, {"a, (b"}, ',{call:'Table.Group',argument:2}],
 ['Table.SelectRows(Source, each [Ord',{field:'Ord'}],
 ['Table.SelectColumns(Source, {"Or',{quoted:'Or'}],
 ['Text.Upper("ab',{quoted:null}],
 ['[a = 1, b',{field:null}],
 ['f(1) // [x\n',{field:null}]
])test('context of '+before,()=>{const found=context(before);for(const [k,v] of Object.entries(expected))assert.equal(found[k],v,k+' in '+JSON.stringify(found))})
