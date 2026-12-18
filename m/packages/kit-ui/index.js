export const $=id=>document.getElementById(id)
export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths={folder:'M2 6Q2 4 4 4H9L12 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18Z',open:'M2 19V5H9L12 8H20V11M2 19L5 11H23L20 19Z',save:'M4 3H16L21 8V21H3V3ZM8 3V9H15V3M8 21V14H16V21',search:'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21',sun:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 1V3M12 21V23M1 12H3M21 12H23M4 4L6 6M18 18L20 20M20 4L18 6M6 18L4 20',help:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M9 9A3 3 0 1 1 13 12Q12 12 12 14M12 17V17.4',plus:'M5 12H19M12 5V19',import:'M12 2V15M7 10L12 15L17 10M3 15V21H21V15',download:'M12 2V15M7 10L12 15L17 10M4 20H20',panel:'M3 4H21V20H3ZM10 4V20',more:'M5 12h.5M12 12h.5M19 12h.5',grid:'M3 4H21V20H3ZM3 10H21M3 15H21M10 10V20',code:'M7 6L1 12L7 18M17 6L23 12L17 18M14 3L10 21',undo:'M4 10L10 4M4 10L10 16M4 10H14Q21 10 21 19',redo:'M20 10L14 4M20 10L14 16M20 10H10Q3 10 3 19',play:'M6 3L21 12L6 21Z',check:'M4 12L10 18L21 6',copy:'M8 8H21V21H8ZM4 16H3V3H16V4',expand:'M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14',clock:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 14',shield:'M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6ZM8 12L11 15L16 9',close:'M5 5L19 19M19 5L5 19',down:'M6 9L12 15L18 9',db:'M4 6C4 1 20 1 20 6C20 11 4 11 4 6V18C4 23 20 23 20 18V6M4 12C4 17 20 17 20 12',sliders:'M3 7H9M13 7H21M3 17H14M18 17H21M9 5H13V9H9ZM14 15H18V19H14Z',ok:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M7 12L11 16L17 9',sort:'M5 9L12 16L19 9',arrow:'M4 12H20M14 6L20 12L14 18',stop:'M5 5H19V19H5Z'}
export const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" class="${k}"><path d="${paths[k]}"/></svg>`
export function decorate(){document.querySelectorAll('[data-icon]').forEach(el=>{el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon));if(el.title)el.setAttribute('aria-label',el.title)})}
export const display=x=>x===null?'null':typeof x==='object'?JSON.stringify(x):String(x)
export function grid(view,data,inspect){
 const {columns,rows}=data
 let ordered=rows,sort=-1,direction=1
 const w=Math.max(120,(view.clientWidth-46)/Math.max(1,columns.length)),width=44+columns.length*w
 const types=columns.map((_,i)=>{const a=rows.slice(0,200).map(r=>r[i]).filter(v=>v!=null);return !a.length?'any':a.every(x=>typeof x==='number')?'123':a.every(x=>typeof x==='string')?'ABC':a.every(x=>typeof x==='boolean')?'T/F':'any'})
 const host=document.createElement('div');host.className='sheet';view.replaceChildren(host);view.scrollTop=view.scrollLeft=0
 function render(){const start=Math.max(0,Math.floor(view.scrollTop/28)-2),end=Math.min(ordered.length,start+Math.ceil(view.clientHeight/28)+5),first=Math.max(0,Math.floor(view.scrollLeft/w)-1),last=Math.min(columns.length,first+Math.ceil(view.clientWidth/w)+2)
 const slice=columns.slice(first,last),offset=first*w
 host.style.cssText=`width:${width}px;height:${36+ordered.length*28}px;--w:${w}px;--off:${offset}px`
 let html='<div class="row heads"><small>#</small>'+slice.map((c,j)=>`<button data-col="${first+j}" title="Sort preview by ${esc(c)}"><em>${types[first+j]}</em><b>${esc(c)}</b>${sort===first+j?(direction===1?'↑':'↓'):icon('sort')}</button>`).join('')+'</div>'
 for(let i=start;i<end;i++)html+=`<div class="row" style="top:${36+28*i}px"><small>${i+1}</small>`+ordered[i].slice(first,last).map((x,j)=>`<span data-row="${i}" data-col="${first+j}" class="${typeof x==='number'?'number':x===null?'null':''}">${esc(display(x).slice(0,250))}</span>`).join('')+'</div>'
 host.innerHTML=html}
 view.onscroll=render;host.onclick=e=>{const el=e.target.closest('[data-col]');if(!el)return;const j=+el.dataset.col;if(el.dataset.row!=null){inspect(columns[j],display(ordered[el.dataset.row][j]));return}direction=sort===j?-direction:1;sort=j;ordered=ordered.slice().sort((a,b)=>direction*(a[j]===b[j]?0:a[j]<b[j]?-1:1));view.scrollTop=0;render()};render();return render
}
