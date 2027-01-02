import {parse,evaluate} from '../../../engines/m/index.js'
import '../../../m.js'
import {section} from './workbook.mjs'

const source=section(process.argv[2]),queries=parse(source).members.map(m=>({name:m.name,code:source.slice(m.at,m.end)}))
const host=globalThis.quoinModel.hostFor([]),tally={}
for(const query of queries){
 let state='runs',detail=''
 try{evaluate({active:query.name,queries},host)}catch(e){detail=e.message.split('\n')[0].slice(0,120);state=/^Unsupported/.test(detail)?'engine gap':/^Map /.test(detail)?'needs source':'error'}
 tally[state]=(tally[state]??0)+1
 console.log(state.padEnd(13),query.name,detail)
}
console.log(queries.length,'queries',JSON.stringify(tally))
