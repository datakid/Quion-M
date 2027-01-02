import test from 'node:test'
import assert from 'node:assert/strict'
test('mutated programs never raise internal errors',async()=>{

const {evaluate}=await import('../engines/m/index.js')
await import('../m.js')
const host=globalThis.quoinModel.hostFor([])
const seeds=['let a={1,2,3}, b=List.Sum(a) in b','[x=1,y=x+1][y]','each _ + 1','try error "x" otherwise 2','#table({"a"},{{1}}){0}[a]','(optional x as nullable number) => x','Text.Split("a,b",",")','if 1>0 then type {number} else null','1 meta [a=2]','section S; shared a=1;']
const bits=['(',')','{','}','[',']',',','=','=>','..','@','?','"','#"','/*','let','in','each','type','try','meta','as','is',' ','1','x']
let s=7;const rnd=n=>(s=(s*48271)%2147483647)%n,bad=new Map
for(let i=0;i<4000;i++){let c=seeds[rnd(seeds.length)];for(let k=rnd(3)+1;k>0;k--){const p=rnd(c.length+1);c=c.slice(0,p)+(rnd(3)?bits[rnd(bits.length)]:'')+c.slice(p+rnd(3))}
try{evaluate({active:'q',queries:[{name:'q',code:c}]},host)}catch(e){if(['TypeError','RangeError','ReferenceError','SyntaxError'].includes(e?.constructor?.name)){const k=e.message.slice(0,80);if(!bad.has(k)||bad.get(k).length>c.length)bad.set(k,c)}}}
assert.deepEqual([...bad],[])
})
