import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createContext,Script} from 'node:vm'
import '../m.js'
import {tokens,parse,references,evaluate} from '../engines/m/index.js'
const run=code=>evaluate({queries:[{name:'q',code}],active:'q'},globalThis.quionModel.hostFor([]))
for(const [src,value] of [
 ['Value.Metadata(4 meta [Source="sales"])[Source]','sales'],
 ['let x=1 meta [A=7] in Value.Metadata(x)[A]',7],
 ['null is nullable text',true],['4 is logical',false],['try (4 as text) otherwise 9',9],
 ['try error Error.Record("Custom","reason",5) catch (e)=>e[Detail]',5],
 ['[A=2,B=3][[B],[A]][B]',3],['Number.FromText("1.234,56","de-DE")',1234.56],
 ['Time.Hour(#time(18,42,12))',18],['Duration.TotalMinutes(#duration(1,2,3,0))',1563],
 ['DateTimeZone.ZoneHours(#datetimezone(2025,1,1,0,0,0,-5,0))',-5],
 ['Binary.Length(Text.ToBinary("木"))',3],['Text.FromBinary(#binary({65,66}))','AB'],
 ['#table(type table [A=number],{{5}}){0}[A]',5],['List.Sum(List.Generate(()=>1,each _<5,each _+1))',10],
 ['let X=2,Y=4 in List.Sum({X..Y})',9],['try #date(2023,2,29) otherwise null',null],
 ['Text.Contains("SALES","ales",Comparer.OrdinalIgnoreCase)',true]
])test(src,()=>assert.deepEqual(run(src),value))
test('scope and offsets',()=>{const s='let 雪=2, f=(Source)=>Source+雪 in f(#"原 本")',refs=references(parse(s));assert.equal(refs.length,1);assert.equal(s.slice(refs[0].at,refs[0].end),'#"原 本"')})
test('deterministic token round trips',()=>{let seed=12345;const random=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;const alphabet=Array.from('🙂雪abc 123\r\n\t/#"()[]=,;?@*');for(let i=0;i<1500;i++){const src=Array.from({length:random()%100},()=>alphabet[random()%alphabet.length]).join('');assert.equal(tokens(src).map(t=>t.v).join(''),src);try{parse(src)}catch(e){assert.notEqual(e.name,'RangeError')}}})
test('empty quoted fields across every chunk boundary',async()=>{const context=createContext({});new Script(await readFile('imports.js','utf8')).runInContext(context);const s='Name\r\n""\r\n"a""b"\r\n"雪\n木"';for(let i=0;i<=s.length;i++){const p=context.delimitedParser(',');p.write(s.slice(0,i));p.write(s.slice(i));assert.equal(JSON.stringify(p.finish()),JSON.stringify([['Name'],[''],['a"b'],['雪\n木']]))}})
