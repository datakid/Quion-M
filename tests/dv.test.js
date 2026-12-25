import test from 'node:test'
import assert from 'node:assert/strict'
import {dax,vba} from '../engines/dv.js'

const book={Sales:[['Region','Amount'],['West',5],['East',7],['West',null]]}
const value=code=>dax('EVALUATE ROW("v", '+code+')',book).out[1][0]

test('DAX selection and iterator functions',()=>{
 assert.equal(value('SWITCH(2, 1, "a", 2, "b", "c")'),'b')
 assert.equal(value('SWITCH(9, 1, "a", "c")'),'c')
 assert.equal(value('HASONEVALUE(Sales[Region])'),false)
 assert.equal(value('SELECTEDVALUE(Sales[Region], "many")'),'many')
 assert.equal(value('COUNTX(Sales, Sales[Amount])'),2)
 assert.equal(value('COUNTBLANK(Sales[Amount])'),1)
 assert.equal(value('CONCATENATEX(VALUES(Sales[Region]), Sales[Region], ", ")'),'West, East')
})

test('DAX math and text functions',()=>{
 assert.equal(value('ROUNDUP(1.1, 2)'),1.1)
 assert.equal(value('ROUNDDOWN(-1.29, 1)'),-1.2)
 assert.equal(value('POWER(2, 10)'),1024)
 assert.equal(value('SUBSTITUTE("a-b-c", "-", "+")'),'a+b+c')
})

test('VBA InStr and Replace',()=>{
 const run=code=>vba('Debug.Print '+code,structuredClone(book),'Sales').logs[0]
 assert.equal(run('InStr("Quion", "io")'),'3')
 assert.equal(run('Replace("a-b", "-", "")'),'ab')
 assert.throws(()=>run('InStr(1, "a", "a")'),/two arguments/)
})

test('DAX instance number and order-by arguments',()=>{
 assert.equal(value('SUBSTITUTE("a-b-c", "-", "+", 2)'),'a-b+c')
 assert.equal(value('CONCATENATEX(VALUES(Sales[Region]), Sales[Region], ",", Sales[Region], DESC)'),'West,East')
 assert.equal(value('CONCATENATEX(VALUES(Sales[Region]), Sales[Region], ",", Sales[Region])'),'East,West')
})
