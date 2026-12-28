/* One effect: live demo, controls and code. The page already holds the standard code; this keeps it in step with the controls. */
const cur=EFFECTS.find(e=>e.id===$('fx').dataset.id),def=()=>({color:cur.color,speed:1,size:1});
let o=def(),tab='HTML',timer;
const code=()=>codeOf(cur,o);
function show(){
 $('color').value=o.color;$('speed').value=o.speed*100;$('size').value=o.size*100;
 $('speedO').textContent=o.speed+'x';$('sizeO').textContent=Math.round(o.size*100)+'%';
 const c=code();for(const p of document.querySelectorAll('pre[data-t]')){p.hidden=p.dataset.t!==tab;if(p.textContent!==c[p.dataset.t])p.textContent=c[p.dataset.t]}
 $('prompt').textContent=cur.prompt(o);$('copy').textContent='Copy '+tab;
 for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.t===tab)}
const load=()=>{const old=$('stage').querySelector('iframe'),f=frame(cur,o,'stage');f.addEventListener('load',()=>old?.remove());$('stage').append(f)};
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){tab=b.dataset.t;show()}};
for(const k of['color','speed','size'])$(k).oninput=e=>{o[k]=k==='color'?e.target.value:e.target.value/100;show();clearTimeout(timer);timer=setTimeout(load,250)};
$('replay').onclick=()=>{if(still){still=false;remember();load()}else $('stage').querySelector('iframe:last-of-type')?.contentWindow.postMessage('play','*')};
$('reset').onclick=()=>{o=def();show();load()};
async function copy(b,text,pick){
 const was=b.id==='copy'?null:b.dataset.w??=b.textContent;
 try{await navigator.clipboard.writeText(text);b.textContent='Copied'}
 catch{if(pick.closest('details'))pick.closest('details').open=true;getSelection().selectAllChildren(pick);b.textContent='Selected, press Ctrl+C'}
 setTimeout(()=>{b.textContent=was??'Copy '+tab},1800)}
$('copy').onclick=e=>copy(e.currentTarget,code()[tab],document.querySelector(`pre[data-t="${tab}"]`));
$('copyP').onclick=e=>copy(e.currentTarget,cur.prompt(o),$('prompt'));
/* "All effects" goes back to exactly where you were, when you came from there */
document.querySelector('[data-back]').onclick=e=>{const f=self.navigation?.activation?.from?.url||document.referrer;if(f&&history.length>1&&!e.ctrlKey&&!e.metaKey&&new URL(f).origin===location.origin&&new URL(f).pathname===new URL('../../',location.href).pathname){e.preventDefault();history.back()}};
show();load();
