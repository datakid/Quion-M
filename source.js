// Explicit runtime inventory. Keep in sync with new application files.
import {zipFiles,download} from './packages/kit-io/index.js'
export async function bundle(notify){
 const paths=`README.md index.html style.css workbench.css actions.js data.js events.js lucide.js m.js parser.js ui.js viewer.js source.js worker.js xlsx.js engines/m/index.js packages/kit-io/index.js packages/kit-runtime/index.js docs/upstream.json docs/spec.json docs/research/fixtures/manifest.json docs/research/README.md docs/research/THIRD_PARTY.md docs/research/decisions.md docs/research/formats.csv docs/research/legacy.csv docs/research/sources.csv docs/research/proof/README.md docs/research/proof/manifest.json docs/research/proof/RESULTS-template.csv docs/research/proof/result-schema.json`.split(' ')
 const {tree}=await (await fetch('docs/upstream.json')).json()
 for(const {path,type} of tree){
  if(type!=='blob')continue
  if(path.startsWith('m/brand/'))paths.push(path.slice(2))
  if(/^quion plan fall\/(?:[^/]+\.md|fable\/(?:PLAN.md|README.md|index.html.txt))$/.test(path))paths.push(path.replace('quion plan fall/','docs/plan/'))
  if(/^research\/(M|proof\/m)\//.test(path))paths.push('docs/'+path)
 }
 const files=new Map()
 notify('Preparing code and documentation…')
 for(let i=0;i<paths.length;i+=6)await Promise.all(paths.slice(i,i+6).map(async path=>{
  const r=await fetch(path,{cache:'no-store'})
  if(!r.ok||(!path.endsWith('.html')&&r.headers.get('content-type')?.includes('text/html')))throw Error('Could not package '+path)
  files.set('Quion-M/'+path,new Uint8Array(await r.arrayBuffer()))
 }))
 download('Quion-M-source.zip',zipFiles(files));notify('Source ZIP requested · Workspace data excluded')
}
