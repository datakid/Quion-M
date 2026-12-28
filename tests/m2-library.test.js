import test from 'node:test'
import assert from 'node:assert/strict'
import {evaluate} from '../engines/m/index.js'
import '../m.js'

const value=code=>evaluate({active:'Q',queries:[{name:'Q',code}]},globalThis.quoinModel.hostFor([]))

test('datetime clock windows',()=>{
 assert.equal(value('DateTime.IsInPreviousHour(DateTime.LocalNow() - #duration(0,1,0,0))'),true)
 assert.equal(value('DateTime.IsInNextNHours(DateTime.LocalNow() + #duration(0,2,0,0), 2)'),true)
 assert.equal(value('DateTime.IsInNextHour(#datetime(2000,1,1,0,0,0))'),false)
 assert.equal(value('Date.IsInYearToDate(#date(2000,1,1))'),false)
})

test('List.Modes, Table.SplitAt and Record.TransformFields',()=>{
 assert.equal(value('Text.Combine(List.Transform(List.Modes({1,2,2,3,3}), Text.From), ",")'),'2,3')
 assert.equal(value('Table.RowCount(Table.SplitAt(#table({"A"},{{1},{2},{3}}),1){1})'),2)
 assert.equal(value('Record.TransformFields([a="1"], {"a", Number.FromText})[a]'),1)
 assert.equal(value('Record.TransformFields([a=1], {"b", each _}, MissingField.UseNull)[b]'),null)
 assert.throws(()=>value('Record.TransformFields([a=1], {"b", each _})'),/Field not found/)
})

test('binary, GUID, random and URI functions',()=>{
 assert.equal(value('Text.Combine(List.Transform(Binary.ToList(Binary.Range(Binary.FromList({1,2,3,4}),1,2)), Text.From), ",")'),'2,3')
 assert.equal(value('List.Count(Binary.Split(Binary.FromList({1,2,3}),2))'),2)
 assert.equal(value('Binary.Length(Binary.Range(Binary.FromList({1}),0,2))'),1)
 assert.throws(()=>value('Guid.From("{05FE1DADC8C24F3BA4C2D194116B4967}")'),/Invalid GUID/)
 assert.equal(value('Guid.From("05FE1DADC8C24F3BA4C2D194116B4967")'),'05fe1dad-c8c2-4f3b-a4c2-d194116b4967')
 assert.throws(()=>value('Guid.From("abc")'),/Invalid GUID/)
 assert.equal(value('Text.Length(Text.NewGuid())'),36)
 assert.equal(value('Number.RandomBetween(5,5)'),5)
 assert.equal(value('Uri.Combine("https://a.example/x/", "y?z=1")'),'https://a.example/x/y?z=1')
})

test('datetimezone functions',()=>{
 const base='#datetimezone(2026,12,31,23,30,0,2,0)'
 assert.equal(value('DateTimeZone.ToRecord(DateTimeZone.ToUtc('+base+'))[Hour]'),21)
 assert.equal(value('DateTimeZone.ToRecord(DateTimeZone.SwitchZone('+base+', 5, 30))[Day]'),1)
 assert.equal(value('DateTimeZone.ZoneMinutes(DateTimeZone.SwitchZone('+base+', 5, 30))'),30)
 assert.equal(value('DateTimeZone.ZoneHours(DateTimeZone.UtcNow())'),0)
 assert.equal(value('DateTimeZone.ToRecord(DateTimeZone.ToUtc(DateTimeZone.ToLocal('+base+')))[Hour]'),21)
})

test('fixed-size binary formats',()=>{
 const bytes='Binary.FromList({1,0,0,2,65,66})'
 assert.equal(value('BinaryFormat.UnsignedInteger16('+bytes+')'),256)
 assert.equal(value('BinaryFormat.ByteOrder(BinaryFormat.UnsignedInteger16, ByteOrder.LittleEndian)('+bytes+')'),1)
 assert.equal(value('BinaryFormat.Record([a=BinaryFormat.UnsignedInteger32, b=BinaryFormat.Text(2)])('+bytes+')[b]'),'AB')
 assert.equal(value('List.Sum(BinaryFormat.List(BinaryFormat.Byte, 4)('+bytes+'))'),3)
 assert.throws(()=>value('BinaryFormat.Double(Binary.FromList({1}))'),/too short/)
})

test('list, record and table types',()=>{
 assert.equal(value('Type.ListItem(type {number})'),'number')
 assert.equal(value('Type.ListItem(Type.ListItem(type {{text}}))'),'text')
 assert.equal(value('Type.ListItem(type list)'),'any')
 assert.equal(value('Type.RecordFields(type [a=number, optional b=text])[b][Optional]'),true)
 assert.equal(value('Type.IsOpenRecord(type [a=number])'),false)
 assert.equal(value('Type.IsOpenRecord(Type.OpenRecord(type [a=number]))'),true)
 assert.equal(value('Type.RecordFields(Type.TableRow(type table [a=text]))[a][Type]'),'text')
 assert.equal(value('Type.TableColumn(type table [a=date], "a")'),'date')
 assert.throws(()=>value('Type.ListItem(type number)'),/list type/)
})

test('lines, format transforms and row positions',()=>{
 assert.equal(value('Binary.Length(Lines.ToBinary({"a","b"}))'),6)
 assert.equal(value('BinaryFormat.Transform(BinaryFormat.Byte, each _ * 2)(Binary.FromList({4}))'),8)
 assert.equal(value('BinaryFormat.Null(Binary.FromList({}))'),null)
 assert.equal(value('Table.PositionOfAny(#table({"a"},{{1},{2},{3}}), {[a=3],[a=2]})'),1)
 assert.equal(value('Table.PositionOfAny(#table({"a"},{{1}}), {[a=9]})'),-1)
})

test('variable formats refuse truncated or empty items',()=>{
 assert.throws(()=>value('BinaryFormat.List(BinaryFormat.UnsignedInteger16)(#binary({1,2,3}))'),/too short/)
 assert.throws(()=>value('BinaryFormat.List(BinaryFormat.Null)(#binary({1}))'),/reads no data/)
})

test('extra arguments are refused',()=>{
 for(const code of ['Type.ListItem(type {text}, 1)','BinaryFormat.Byte(#binary({1}), 2)','BinaryFormat.ByteOrder(BinaryFormat.Byte, 0, 9)','BinaryFormat.Record([], 1)','BinaryFormat.Transform(BinaryFormat.Byte, each _, 1)','Type.TableColumn(type table [a=text], "a", 3)'])assert.throws(()=>value(code),code)
})

test('Csv.Document reads text and binary',()=>{
 assert.equal(value('Table.RowCount(Csv.Document("a,b#(cr,lf)1,2#(lf)"))'),2)
 assert.equal(value('Csv.Document("x;""a;b""", [Delimiter=";"]){0}[Column2]'),'a;b')
 assert.equal(value('Csv.Document(Text.ToBinary("a,b")){0}[Column2]'),'b')
 assert.throws(()=>value('Csv.Document("""open")'),/Unterminated/)
})

test('Table.FromRecords fills missing fields',()=>{
 assert.equal(value('Table.ColumnCount(Table.FromRecords({[a=1],[a=2,b=3]}, null, MissingField.UseNull))'),1)
 assert.equal(value('Table.FromRecords({[a=1]}, {"a","b"}, MissingField.UseNull){0}[b]'),null)
})
