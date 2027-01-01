import fs from 'node:fs'
import zlib from 'node:zlib'
import {parse,evaluate} from '../../../engines/m/index.js'
import '../../../m.js'

function entries(buffer){
 const out={};let end=buffer.length-22
 while(end>=0&&buffer.readUInt32LE(end)!==0x06054b50)end--
 if(end<0)throw Error('Not a zip package')
 let at=buffer.readUInt32LE(end+16)
 for(let n=buffer.readUInt16LE(end+10);n>0;n--){
  const method=buffer.readUInt16LE(at+10),size=buffer.readUInt32LE(at+20),length=buffer.readUInt16LE(at+28),local=buffer.readUInt32LE(at+42)
  const name=buffer.toString('utf8',at+46,at+46+length),start=local+30+buffer.readUInt16LE(local+26)+buffer.readUInt16LE(local+28)
  out[name]=()=>method?zlib.inflateRawSync(buffer.subarray(start,start+size)):buffer.subarray(start,start+size)
  at+=46+length+buffer.readUInt16LE(at+30)+buffer.readUInt16LE(at+32)
 }
 return out
}
function section(file){
 for(const [name,read] of Object.entries(entries(fs.readFileSync(file)))){
  if(!/^customXml\/item\d+\.xml$/.test(name))continue
  const raw=read(),text=raw.toString(raw[0]===255?'utf16le':'utf8'),found=/<DataMashup[^>]*>([^<]+)</.exec(text)
  if(!found)continue
  const blob=Buffer.from(found[1],'base64')
  return entries(blob.subarray(8,8+blob.readUInt32LE(4)))['Formulas/Section1.m']().toString('utf8').replace(/^\uFEFF/,'')
 }
 throw Error('No Power Query in this workbook')
}
const source=section(process.argv[2]),queries=parse(source).members.map(m=>({name:m.name,code:source.slice(m.at,m.end)}))
const host=globalThis.quoinModel.hostFor([]),tally={}
for(const query of queries){
 let state='runs',detail=''
 try{evaluate({active:query.name,queries},host)}catch(e){detail=e.message.split('\n')[0].slice(0,120);state=/^Unsupported/.test(detail)?'engine gap':/^Map /.test(detail)?'needs source':'error'}
 tally[state]=(tally[state]??0)+1
 console.log(state.padEnd(13),query.name,detail)
}
console.log(queries.length,'queries',JSON.stringify(tally))
