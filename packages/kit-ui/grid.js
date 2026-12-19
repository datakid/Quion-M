export function matrix(data,header=true){
 const cols=data.reduce((n,r)=>Math.max(n,r.length),0)
 return {rows:Math.max(0,data.length-Number(header)),cols,label:j=>header?String(data[0]?.[j]??j+1):String(j+1),get:(i,j)=>data[i+Number(header)]?.[j]}
}
export const million={rows:1000000,cols:50,label:j=>'Column '+(j+1),get:(i,j)=>i*50+j+1}
const display=v=>v==null?'null':v instanceof Date?v.toISOString():typeof v==='object'?JSON.stringify(v):String(v)
export function grid(root,model,report){
 const {rows,cols,label,get}=model,h=28,w=154,g=60,max=12000000
 let scale=1
 root.replaceChildren();root.tabIndex=0;root.setAttribute('role','grid');root.setAttribute('aria-rowcount',rows+1);root.setAttribute('aria-colcount',cols+1)
 const canvas=document.createElement('div');canvas.style.cssText=`position:relative;width:${g+cols*w}px;height:${Math.min(max,h+rows*h)}px;overflow:clip`;root.append(canvas)
 let r=0,c=0,ar=0,ac=0,frame=0
 function draw(){
  frame=0;scale=Math.max(1,(rows*h+h-root.clientHeight)/(max-root.clientHeight));const y=root.scrollTop,x=root.scrollLeft,first=Math.max(0,Math.floor(y*scale/h)-1),last=Math.min(rows,first+Math.ceil(root.clientHeight/h)+4),start=Math.max(0,Math.floor(x/w)-1),end=Math.min(cols,start+Math.ceil(root.clientWidth/w)+3),frag=document.createDocumentFragment()
  const cell=(i,j,v)=>{
   const el=document.createElement('div'),s=display(v),top=i<0?y:(i+1)*h-y*(scale-1),left=j<0?x:g+j*w
   el.className='gc'+(i<0||j<0?' gh':'')+(i>=0&&j>=0&&i>=Math.min(ar,r)&&i<=Math.max(ar,r)&&j>=Math.min(ac,c)&&j<=Math.max(ac,c)?' marked':'')+(typeof v==='number'?' number':'')
   el.style.cssText=`left:${left}px;top:${top}px;width:${j<0?g:w}px;z-index:${Number(i<0)+Number(j<0)}`;el.textContent=s;el.title=s;el.dataset.i=i;el.dataset.j=j;el.setAttribute('role',i<0?'columnheader':j<0?'rowheader':'gridcell');el.setAttribute('aria-rowindex',i+2);el.setAttribute('aria-colindex',j+2)
   if(i===r&&j===c){el.id='active-cell';root.setAttribute('aria-activedescendant',el.id)}frag.append(el)
  }
  for(let i=first;i<last;i++){cell(i,-1,i+1);for(let j=start;j<end;j++){try{cell(i,j,get(i,j))}catch(e){cell(i,j,'Error: '+e.message)}}}
  for(let j=start;j<end;j++){const v=rows?get(0,j):null;cell(-1,j,(typeof v==='number'?'123  ':typeof v==='boolean'?'T/F  ':typeof v==='string'?'ABC  ':'')+label(j))}cell(-1,-1,'#');canvas.replaceChildren(frag)
 }
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(draw)}
 function go(i,j,extend){if(!rows||!cols)return;r=Math.max(0,Math.min(rows-1,i));c=Math.max(0,Math.min(cols-1,j));if(!extend){ar=r;ac=c}
  if(r*h<root.scrollTop*scale)root.scrollTop=r*h/scale
  else if((r+2)*h>root.scrollTop*scale+root.clientHeight)root.scrollTop=Math.ceil(((r+2)*h-root.clientHeight)/scale)
  if(c*w<root.scrollLeft)root.scrollLeft=c*w
  else if((c+1)*w+g>root.scrollLeft+root.clientWidth)root.scrollLeft=(c+1)*w+g-root.clientWidth
  schedule();report(`Row ${r+1} · Column ${c+1} · ${display(get(r,c)).slice(0,100)}`)
 }
 root.onclick=e=>{const {i,j}=e.target.dataset;if(+i>=0&&+j>=0)go(+i,+j,e.shiftKey)}
 root.onkeydown=e=>{const mod=e.ctrlKey||e.metaKey,limit=Math.max(1,Math.floor(root.clientHeight/h)-2),pos={ArrowDown:[r+1,c],ArrowUp:[r-1,c],ArrowLeft:[r,c-1],ArrowRight:[r,c+1],Home:[mod?0:r,0],End:[mod?rows-1:r,cols-1],PageDown:[r+limit,c],PageUp:[r-limit,c]}[e.key];if(pos){e.preventDefault();go(...pos,e.shiftKey)}}
 root.oncopy=e=>{e.preventDefault();if((1+Math.abs(r-ar))*(1+Math.abs(c-ac))>50000)return report('Copy limit: 50,000 cells');const lines=[];for(let i=Math.min(r,ar);i<=Math.max(r,ar);i++){const line=[];for(let j=Math.min(c,ac);j<=Math.max(c,ac);j++){let s=display(get(i,j));if(/^[=+@-]/.test(s)&&typeof get(i,j)==='string')s="'"+s;line.push(/[\r\n\t"]/.test(s)?'"'+s.replaceAll('"','""')+'"':s)}lines.push(line.join('\t'))}e.clipboardData.setData('text/plain',lines.join('\n'));report('Copied TSV')}
 const observer=new ResizeObserver(schedule);observer.observe(root);root.onscroll=schedule;root.scrollTop=root.scrollLeft=0;draw()
 return ()=>{observer.disconnect();cancelAnimationFrame(frame);root.onscroll=root.onkeydown=root.onclick=root.oncopy=null;root.removeAttribute('role');root.removeAttribute('aria-activedescendant');root.replaceChildren()}
}
