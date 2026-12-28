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

/* Set by the homepage */
let onPull=()=>{};const live=new Set();
/* Elastic page: edges sag, cards stretch and letters lag with scroll speed. One loop, asleep when nothing moves. */
const edges=[...document.querySelectorAll('.edge')].map(el=>{el.innerHTML='<path/><path/>';const[a,b]=el.children;a.style.fill=el.dataset.over;b.style.fill=el.dataset.under;return{el,a,b,s:0,v:0,x:.5,on:false}});
const eo=new IntersectionObserver(x=>x.forEach(e=>{edges.find(o=>o.el===e.target).on=e.isIntersecting}),{rootMargin:'120px'});edges.forEach(e=>eo.observe(e.el));
let ey=scrollY,ev=0,es=0,esv=0,eraf=0,elast=0;
function elastic(now){
 const dt=Math.min(.034,(now-elast)/1000||.016);elast=now;
 const v=(scrollY-ey)/dt;ey=scrollY;ev+=(Math.max(-4000,Math.min(4000,v))-ev)*Math.min(1,dt*14);
 esv+=((ev/4000-es)*170-esv*17)*dt;es+=esv*dt;
 let busy=Math.abs(ev)>4||Math.abs(es)>.0008||Math.abs(esv)>.004;
 const k=busy?Math.min(.09,Math.abs(es)*.11):0;
 for(const c of live)c.style.transform=k>.0006?`scale(${1-k*.3},${1+k})`:'';
 for(const e of edges){if(!e.on)continue;
  e.v+=((-es*95-e.s)*150-e.v*7)*dt;e.s+=e.v*dt;if(Math.abs(e.s)+Math.abs(e.v)>.3)busy=true;else e.s=e.v=0;
  const w=innerWidth,d=`M0 100C${w*e.x*.55} 100 ${w*(e.x-.12)} ${100+e.s*1.35} ${w*e.x} ${100+e.s*1.35}S${w*(1-(1-e.x)*.55)} 100 ${w} 100Z`;
  e.a.setAttribute('d',e.s>0?d:'');e.b.setAttribute('d',e.s<0?d:'')}
 eraf=busy?requestAnimationFrame(elastic):0}
const nudge=()=>{if(!eraf&&!still){elast=performance.now();ey=scrollY;eraf=requestAnimationFrame(elastic)}};
let sy=scrollY;
addEventListener('scroll',()=>{const d=scrollY-sy;sy=scrollY;if(still)return;if(scrollY<innerHeight)onPull(Math.max(-60,Math.min(60,d))*-46);if(!eraf){elast=performance.now()-16;ey=scrollY-d;eraf=requestAnimationFrame(elastic)}},{passive:true});
addEventListener('pointermove',e=>{if(still||e.pointerType==='touch')return;for(const o of edges){if(!o.on)continue;const y=o.el.getBoundingClientRect().top+100;
 if((o.py-y)*(e.clientY-y)<0){o.x=Math.max(.12,Math.min(.88,e.clientX/innerWidth));o.v+=Math.max(-900,Math.min(900,(e.clientY-o.py)*22));nudge()}o.py=e.clientY}},{passive:true});
/* Titles open up sideways the first time they are seen */
const to=new IntersectionObserver(x=>x.forEach(e=>{if(!e.isIntersecting)return;to.unobserve(e.target);if(!still)e.target.animate({fontStretch:['50%','135%','110%'],opacity:[0,1,1]},{duration:1000,easing:'cubic-bezier(.2,.8,.2,1)'})}),{threshold:.4});
document.querySelectorAll('h2').forEach(h=>to.observe(h));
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
