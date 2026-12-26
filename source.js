import {zipFiles,download} from './packages/kit-io/index.js'
export async function bundle(notify){
 const paths=`README.md index.html style.css workbench.css controls.css actions.js data.js events.js controls.js imports.js lucide.js m.js parser.js ui.js viewer.js source.js worker.js xlsx.js engines/m/index.js packages/kit-io/index.js packages/kit-io/container.js packages/kit-io/project.js packages/kit-runtime/index.js packages/kit-editor/index.js packages/kit-editor/cm.js packages/kit-editor/LICENSE.txt brand/m.svg brand/display.woff2 brand/mono.woff2 brand/sans.woff2 brand/LUCIDE-LICENSE.txt brand/OFL-Display.txt brand/OFL-Plex.txt docs/plan/M.md docs/plan/M-HANDOFF.md docs/plan/SHARED.md docs/plan/fable/PLAN.md docs/plan/AUDIT.md docs/plan/TRACE.md docs/plan/RESEARCH.md docs/research/THIRD_PARTY.md package.json tests/m.test.js tests/extended.test.js tests/coverage.js tests/benchmark.js tests/browser.html tests/browser.js audit.js pages.js apps/m/index.html apps/m/bridge.js apps/m/bridge.css packages/contracts.d.ts packages/kit-ui/index.js packages/kit-ui/grid.js packages/kit-ui/kit.css packages/kit-runtime/worker.js packages/kit-io/host.js packages/kit-io/workbook.js tests/kit.test.js tests/library.test.js tests/conformance.test.js tests/format.test.js tests/library2.test.js tests/library3.test.js engines/m/format.js tests/generated.test.js tests/e2e.py tests/e2e_kit.py .github/workflows/ci.yml desktop/Cargo.toml desktop/Cargo.lock desktop/build.rs desktop/tauri.conf.json desktop/rustfmt.toml desktop/.gitignore desktop/src/lib.rs desktop/src/main.rs desktop/src/bridge.js desktop/icons/32x32.png desktop/icons/128x128.png desktop/icons/128x128@2x.png desktop/icons/icon.png desktop/icons/icon.ico desktop/icons/icon.icns .github/workflows/desktop.yml tests/fixtures/workbook.xlsx native.js native.css`.split(' ')
 const files=new Map()
 notify('Preparing Quion M source…')
 for(let i=0;i<paths.length;i+=6)await Promise.all(paths.slice(i,i+6).map(async path=>{
  const response=await fetch(path,{cache:'no-store'})
  if(!response.ok||(!path.endsWith('.html')&&response.headers.get('content-type')?.includes('text/html')))throw Error('Could not package '+path)
  files.set('Quion-M/'+path,new Uint8Array(await response.arrayBuffer()))
 }))
 download('Quion-M-source.zip',zipFiles(files));notify('Source ZIP requested · Workspace data excluded')
}
