import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {parse,evaluate} from '../../../engines/m/index.js'
import '../../../m.js'
import {section} from './workbook.mjs'

const helper=fileURLToPath(new URL('tables.py',import.meta.url))
const revive=(k,v)=>v&&typeof v==='object'&&'$d' in v?new Date(v.$d):v
const norm=read=>{let v;try{v=read()}catch{return null}if(v==null||v==='')return null;if(typeof v==='number')return String(+v.toPrecision(10));if(v instanceof Date)return 'D'+v.getTime();return String(v)}

for(const file of process.argv.slice(2)){
 const out=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'quoin-')),'tables.json')
 execFileSync('python3',[helper,file,out])
 const tables=JSON.parse(fs.readFileSync(out,'utf8'),revive)
 fs.rmSync(path.dirname(out),{recursive:true})
 const code=section(file),queries=parse(code).members.map(m=>({name:m.name,code:code.slice(m.at,m.end)}))
 const host=globalThis.quoinModel.hostFor(tables.map(t=>({id:t.name,name:t.name,c:t.c,r:t.r.map(x=>t.c.map(k=>x[k]??null))})))
 console.log(path.basename(file))
 for(const query of queries){
  const loaded=tables.find(t=>t.query===query.name)
  let line
  try{
   const got=evaluate({active:query.name,queries},host)
   if(!loaded)line='runs, not loaded to a sheet'
   else if(!got?.c)line='DIFF not a table'
   else{
    const rows=t=>t.r.map(r=>JSON.stringify(loaded.c.map(c=>norm(()=>r[c]))))
    const ours=rows(got),excel=rows({r:loaded.r.filter(r=>loaded.c.some(c=>r[c]!=null))})
    if(got.c.join('|')!==loaded.c.join('|'))line='DIFF columns'
    else if(ours.join()===excel.join())line='MATCH '+ours.length+' rows'
    else if(ours.sort().join()===excel.sort().join())line='ORDER only, '+ours.length+' rows'
    else line='DIFF values, '+ours.length+' rows here and '+excel.length+' in Excel'
   }
  }catch(e){line='FAIL '+e.message.split('\n')[0].slice(0,120)}
  console.log(' ',query.name,'|',line)
 }
}
