import '../m.js'
import {evaluate} from '../engines/m/index.js'
import assert from 'node:assert/strict'
import {cpus} from 'node:os'
const {Tbl,hostFor}=globalThis.quionModel,host=hostFor([]),count=500000,groups=1000
const columns=['Key','Amount',...Array.from({length:18},(_,i)=>'C'+i)]
const rows=Array.from({length:count},(_,i)=>{const row={Key:i%groups,Amount:i};for(let j=2;j<20;j++)row[columns[j]]=i+j;return row})
host.bindings.Facts=new Tbl(columns,rows)
host.bindings.Dim=new Tbl(['Key','Label'],Array.from({length:groups},(_,Key)=>({Key,Label:'Region '+Key})))
const report={node:process.version,hardware:cpus()[0]?.model,count,columns:columns.length}
function run(name,code){const t=performance.now();const result=evaluate({active:'Test',queries:[{name:'Test',code}]},host);report[name]=performance.now()-t;return result}
const grouped=run('groupMs','Table.Group(Facts,{"Key"},{{"Total",each List.Sum([Amount]),type number}})')
assert.equal(grouped.r.length,groups);assert.equal(grouped.t.Total,'number')
for(const {Key,Total} of grouped.r)assert.equal(Total,500*Key+1000*499*500/2)
const joined=run('joinMs','Table.Join(Facts,"Key",Dim,"Key",JoinKind.Inner)')
assert.equal(joined.r.length,count);for(const row of joined.r)assert.equal(row.Label,'Region '+row.Amount%groups)
report.peakRSSKiB=process.resourceUsage().maxRSS;console.log(JSON.stringify(report,null,2))
