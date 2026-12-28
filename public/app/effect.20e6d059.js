const $=i=>document.getElementById(i);
/* Effects always play here, because seeing them is why people come. "Pause effects" stops everything and is remembered. */
let still=false;try{still=localStorage.getItem('mx-paused')==='1'}catch{}
const mood=()=>{document.documentElement.classList.toggle('calm',still);if($('motion'))$('motion').textContent=still?'Play effects':'Pause effects'};mood();
const remember=()=>{try{localStorage.setItem('mx-paused',still?'1':'0')}catch{}mood()};

/* The demo runs exactly the code that people copy, inside its own frame. */
const go=c=>c.replaceAll('@media (prefers-reduced-motion: reduce)',still?'@media all':'@media not all').replaceAll("matchMedia('(prefers-reduced-motion: reduce)').matches",String(still));
const doc=(e,o,mode)=>{
 const body=e.scroll&&!e.bare?`<p class="hint">${mode==='card'?'':'Scroll down'}</p>${e.html}<div style="height:28vh"></div>`:e.html;
 const base=`html{background:#000000}body{margin:0;min-height:100vh;${e.center?'display:grid;place-items:center;overflow:hidden':''}}${e.fill?'body>div{height:100vh!important}':''}.hint{margin:0;height:100vh;display:grid;place-items:center;color:#ffffff;font:600 24px system-ui}${e.scroll&&!e.bare?'.blind-reveal{height:72vh!important;margin:0 6vw}':''}${mode==='card'?'html{scrollbar-width:none}':''}`;
 const run=`const LOOP=${mode==='card'};let held=0;for(const n of['pointerdown','pointermove'])addEventListener(n,ev=>{if(ev.isTrusted)held=Date.now()});const S=(f,ms)=>{const t0=performance.now();const g=t=>{if(Date.now()-held<400)return;const p=Math.min(1,Math.max(0,(t-t0)/ms));f(p);p<1&&requestAnimationFrame(g)};requestAnimationFrame(g)},M=(e,x,y)=>e.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y}));function play(){${e.play}}addEventListener('message',m=>m.data==='play'&&play());`+(still||mode==='quiet'?'':mode==='card'?`setTimeout(play,500);setInterval(()=>Date.now()-held>5000&&play(),${e.every});`:'setTimeout(play,350);');
 return `<!DOCTYPE html><meta name="viewport" content="width=device-width"><style>${base}${go(e.css(o))}</style>${body}<script>${go(e.js)}<\/script><script>${run}<\/script>`};
/* A demo always starts in a new frame. Reusing one would add steps to the browser's Back button. */
const frame=(e,o,mode)=>{const f=document.createElement('iframe');f.title=e.name+' live demo';f.setAttribute('sandbox','allow-scripts');
 if(mode==='card'&&e.scroll){f.tabIndex=-1;f.style.pointerEvents='none'}
 f.onload=()=>f.classList.add('on');f.srcdoc=doc(e,o,mode);return f};

/* Titles slide open from the left the first time they are seen */
const to=new IntersectionObserver(x=>x.forEach(e=>{if(!e.isIntersecting)return;to.unobserve(e.target);if(!still)e.target.animate({clipPath:['inset(-10% 100% -20% 0)','inset(-10% -5% -20% 0)']},{duration:700,easing:'cubic-bezier(.76,0,.18,1)'})}),{threshold:.4});
document.querySelectorAll('h2').forEach(h=>to.observe(h));
/* The bar on top marks the part of the page you are in */
{const links=[...document.querySelectorAll('#nav nav a[href^="#"]')],mark=()=>{let on;for(const a of links){const t=$(a.hash.slice(1));if(t&&t.getBoundingClientRect().top<innerHeight*.45)on=a}for(const a of links)a===on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')};let w=0;
 addEventListener('scroll',()=>{w||=requestAnimationFrame(()=>{w=0;mark()})},{passive:true});mark()}
/* This address redirected elsewhere for a day, and browsers remember that. Ask for the homepage once more, so they forget it. */
try{if(!localStorage.getItem('mx-fresh')){const u=new URL(document.querySelector('#nav>a').href);u.search=u.hash='';fetch(u,{cache:'reload'}).then(r=>{if(r.ok)localStorage.setItem('mx-fresh','1')}).catch(()=>{})}}catch{}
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
