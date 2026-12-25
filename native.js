(()=>{
const make=(tag,props)=>Object.assign(document.createElement(tag),props)
window.quionAsk=(message,value)=>new Promise(done=>{
 const box=make('dialog',{className:'ask'}),form=make('form',{method:'dialog'}),text=make('p',{textContent:message}),row=make('div',{})
 const input=value===undefined?null:make('input',{value,ariaLabel:message}),no=make('button',{value:'no',textContent:'Cancel'}),yes=make('button',{value:'yes',textContent:'OK'})
 row.append(no,yes);form.append(text,...input?[input]:[],row);box.append(form);document.body.append(box)
 form.onsubmit=e=>{if(input&&!e.submitter){e.preventDefault();box.close('yes')}}
 input?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();box.close('yes')}})
 box.onclose=()=>{const ok=box.returnValue==='yes';box.remove();done(input?ok?input.value:null:ok)}
 box.showModal();(input??yes).focus();input?.select()
})
let tip,owner
const hide=()=>{tip?.remove();tip=owner=null}
const show=e=>{const el=e.target.closest?.('[title],[data-tip]');if(el===owner)return;hide();if(!el)return
 if(el.title){el.dataset.tip=el.title;if(!el.ariaLabel&&!el.textContent.trim())el.ariaLabel=el.title;el.removeAttribute('title')}
 if(!el.dataset.tip)return
 owner=el;tip=make('div',{className:'tip',role:'tooltip',textContent:el.dataset.tip});(el.closest('dialog')??document.body).append(tip)
 const at=el.getBoundingClientRect(),size=tip.getBoundingClientRect()
 tip.style.left=Math.max(4,Math.min(at.left,innerWidth-size.width-4))+'px'
 tip.style.top=(at.bottom+size.height+8>innerHeight?at.top-size.height-4:at.bottom+4)+'px'}
addEventListener('pointerover',show);addEventListener('focusin',show)
for(const type of ['pointerdown','keydown','scroll','focusout'])addEventListener(type,hide,true)
})()
