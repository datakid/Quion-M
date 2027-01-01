import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const source=fs.readFileSync(new URL('../imports.js',import.meta.url),'utf8')
const start=source.indexOf('function delimitedParser('),end=source.indexOf('\n}',start)+2
const context=vm.createContext({fail:message=>{throw Error(message)}})
vm.runInContext(source.slice(start,end),context)
const parse=(chunks,delimiter)=>{const parser=context.delimitedParser(delimiter);for(const chunk of chunks)parser.write(chunk);return JSON.parse(JSON.stringify(parser.finish()))}
for(const [name,delimiter,text] of [
 ['quotes, doubled quotes and embedded newlines',',','a,b\r\n"x,1","say ""hi""\r\nthere"\r\n,\r\nlast,"q"'],
 ['semicolons with Arabic and an emoji',';','الاسم;ملاحظة\nأحمد;"س;ص"\nمنى;😀\n'],
 ['tabs and a trailing empty field','\t','a\tb\t\n1\t\t3\n'],
])test('CSV split anywhere: '+name,()=>{
 const whole=parse([text],delimiter)
 assert.ok(whole.length>1)
 for(let i=0;i<=text.length;i++)assert.deepEqual(parse([text.slice(0,i),text.slice(i)],delimiter),whole,'split at '+i)
 assert.deepEqual(parse(text.split(''),delimiter),whole,'one character at a time')
})
