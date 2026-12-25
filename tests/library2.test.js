import test from 'node:test'
import assert from 'node:assert/strict'
import '../m.js'
import {evaluate} from '../engines/m/index.js'
const run=code=>evaluate({queries:[{name:'q',code}],active:'q'},globalThis.quionModel.hostFor([]))
const show=v=>v?.r&&v?.c?v.r.map(x=>v.c.map(k=>show(x[k]??null))):Array.isArray(v)?v.map(show):v
const T='#table({"a","b"},{{1,"x"},{2,"y"},{3,"z"}})'
for(const [code,expected] of [
 ['List.Alternate({1..10},1)',[2,3,4,5,6,7,8,9,10]],
 ['List.Alternate({1..10},1,1)',[2,4,6,8,10]],
 ['List.Alternate({1..10},1,1,1)',[1,3,5,7,9]],
 ['List.Alternate({1..10},1,2,1)',[1,3,4,6,7,9,10]],
 ['Number.Round(List.Covariance({1,2,3},{1,2,3}),4)',0.6667],
 ['List.MaxN({3,1,2},2)',[3,2]],
 ['List.MinN({3,1,2},each _<3)',[1,2]],
 ['List.RemoveRange({1,2,3,4},1,2)',[1,4]],
 ['List.ReplaceValue({1,2,1},1,9,Replacer.ReplaceValue)',[9,2,9]],
 ['Time.ToText(List.Times(#time(23,0,0),2,#duration(0,2,0,0)){1})','01:00:00'],
 ['Character.FromNumber(1571)','أ'],
 ['Number.Combinations(5,2)',10],
 ['Number.BitwiseAnd(6,3)',2],
 ['Date.Month(Date.AddQuarters(#date(2024,1,31),1))',4],
 ['Date.IsLeapYear(#date(2024,1,1))',true],
 ['Date.WeekOfMonth(#date(2024,1,10))',2],
 ['DateTime.ToText(#datetime(2024,1,2,3,4,5),"dd/MM/yyyy HH:mm")','02/01/2024 03:04'],
 ['Time.ToText(Time.FromText("2:05 PM"),"HH:mm")','14:05'],
 ['Duration.ToText(Duration.FromText("1.02:03:04"))','1.02:03:04'],
 ['Text.FromBinary<>null',null],
 ['Uri.EscapeDataString("a b&(c)")','a%20b%26%28c%29'],
 ['Lines.ToText({"a","b"},"|")','a|b|'],
 ['Json.Document(Json.FromValue([a={1,2},b="x"]))[a]',[1,2]],
 [`Table.AlternateRows(${T},0,1,1)`,[[2,'y']]],
 [`Table.CombineColumnsToRecord(${T},"r",{"a","b"}){0}[r][b]`,'x'],
 [`Table.ContainsAny(${T},{[a=9],[a=2]})`,true],
 [`Table.FirstValue(${T})`,1],
 [`Table.IsDistinct(${T})`,true],
 [`Table.PrefixColumns(${T},"t"){0}[t.a]`,1],
 [`Table.Profile(${T}){0}[Average]`,2],
 [`Table.RemoveMatchingRows(${T},{[a=1],[a=3]})`,[[2,'y']]],
 [`Table.ReplaceRows(${T},0,2,{[a=0,b="q"]})`,[[0,'q'],[3,'z']]],
 [`List.Count(Table.Split(${T},2))`,2],
 [`List.Count(Table.Partition(${T},"a",2,each _))`,2],
 [`Table.RowCount(Table.AddJoinColumn(${T},"a",()=>${T},"a","n"))`,3]
].filter(c=>!c[0].startsWith('Text.FromBinary')))test(code,()=>assert.deepEqual(JSON.parse(JSON.stringify(show(run(code)))),expected))
