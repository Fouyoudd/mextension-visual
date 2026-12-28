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
/* Hero: the name, with one thin slice of it pulled sideways into long bars. The slice follows the pointer. */
const word=$('word');
const hero=(()=>{
 word.innerHTML='<canvas></canvas>';
 const cv=word.firstElementChild,x=cv.getContext('2d'),NAME='Mextension',FONT='700 SIZE Figtree, system-ui, sans-serif';
 let W=0,H=0,D=1,white,hot,run=0,t0=-1,shown=true,at=0,goal=0,on=false;
 /* Draw the name once, at exactly the size it is needed. One scale for width and height, so letters keep their shape. */
 function make(width){
  const c=document.createElement('canvas'),g=c.getContext('2d'),set=(px)=>{g.font=FONT.replace('SIZE',px+'px');try{g.letterSpacing=-px*.03+'px'}catch{}return g.measureText(NAME)};
  let m=set(200);const px=200*width/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight);m=set(px);
  c.width=Math.ceil(m.actualBoundingBoxLeft+m.actualBoundingBoxRight)+2;c.height=Math.ceil(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)+2;set(px);
  g.fillStyle='#fff';g.fillText(NAME,m.actualBoundingBoxLeft+1,m.actualBoundingBoxAscent+1);
  const h=document.createElement('canvas');h.width=c.width;h.height=c.height;const k=h.getContext('2d');k.drawImage(c,0,0);k.globalCompositeOperation='source-in';k.fillStyle='#ff9478';k.fillRect(0,0,h.width,h.height);
  white=c;hot=h}
 const side=()=>Math.max(16,innerWidth*.03);
 function draw(open){
  if(!white)return;const w=white.width,h=white.height,left=Math.round(side()*D),y=Math.round(H*D*.45-h/2),extra=Math.round(((W-side()*2)*D-w)*open),s=Math.round(Math.min(w-3,Math.max(2,at*w)));
  x.clearRect(0,0,cv.width,cv.height);
  x.drawImage(white,0,0,s,h,left,y,s,h);
  if(extra>0){x.imageSmoothingEnabled=false;x.drawImage(hot,s,0,1,h,left+s,y,extra,h)}
  x.drawImage(white,s,0,w-s,h,left+s+extra,y,w-s,h)}
 function frame(now){
  run=0;if(!shown||still||document.hidden)return;run=requestAnimationFrame(frame);
  if(t0<0)t0=now;const t=(now-t0)/1000,b=Math.min(1,Math.max(0,(t-.25)/1.3));
  if(!on)goal=.5+.43*Math.sin(t*.32-.3);
  at+=(goal-at)*.09;draw(1-(1-b)**4)}
 const wake=()=>{if(!run&&white&&shown&&!still)run=requestAnimationFrame(frame)};
 const rest=()=>{at=.243;draw(1)};
 function fit(){
  const w=word.clientWidth,h=word.clientHeight;if(!w||!h)return;W=w;H=h;D=Math.min(2,devicePixelRatio||1);cv.width=Math.round(W*D);cv.height=Math.round(H*D);
  make((W-side()*2)*D*(W<700?.74:.66));if(still)rest();else{draw(t0<0?0:1);wake()}}
 const point=e=>{on=true;goal=(e.clientX-word.getBoundingClientRect().left-side())/(W-side()*2)},off=()=>{on=false};
 word.addEventListener('pointermove',point);word.addEventListener('pointerdown',point);
 for(const n of['pointerleave','pointercancel'])word.addEventListener(n,off);
 word.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')off()});
 new IntersectionObserver(([e])=>{shown=e.isIntersecting;wake()}).observe(word);
 document.addEventListener('visibilitychange',wake);
 at=goal=.35;
 Promise.race([document.fonts?.load('700 99px Figtree'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}).then(()=>new ResizeObserver(fit).observe(word));
 return{rest,wake}
})();
/* Library. The cards are already in the page (build.mjs writes them); this brings them to life. */
const BYID=new Map(EFFECTS.map(e=>[e.id,e])),cards=[...document.querySelectorAll('.card')],groups=[...document.querySelectorAll('.group')];
const st={q:'',lvl:''},live=new Set();
const stop=m=>m.querySelector('iframe')?.remove(),start=m=>{stop(m);const e=BYID.get(m.dataset.demo||m.closest('.card').id);m.append(frame(e,{color:e.color,speed:1,size:e.thumb||1},'card'))};
/* Demos start when a card has stayed in view for a moment, so fast scrolling stays smooth. Until then you see its picture. */
const seen=new IntersectionObserver(x=>x.forEach(({target:m,isIntersecting:on})=>{
 clearTimeout(m.t);
 if(on){live.add(m);if(!m.querySelector('iframe'))m.t=setTimeout(()=>start(m),160)}
 else{live.delete(m);m.t=setTimeout(()=>stop(m),500)}}),{rootMargin:'60px'});
/* Cards open from a thin line, like a shutter */
const met=new IntersectionObserver(x=>{let n=0;x.forEach(e=>{if(!e.isIntersecting)return;met.unobserve(e.target);if(!still)e.target.querySelector('.media').animate({clipPath:['inset(49.6% 0)','inset(0 0)']},{duration:760,delay:n++*70,easing:'cubic-bezier(.76,0,.18,1)',fill:'backwards'})})},{threshold:.12});
requestAnimationFrame(()=>{document.querySelectorAll('.media').forEach(m=>seen.observe(m));for(const c of cards){const r=c.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)met.observe(c)}});

function list(){
 const q=st.q.trim().toLowerCase(),on=!!(q||st.lvl);let n=0;
 for(const c of cards){const e=BYID.get(c.id);c.hidden=!((!st.lvl||e.level===st.lvl)&&(e.name+' '+e.cat+' '+e.level+' '+e.desc).toLowerCase().includes(q));n+=!c.hidden}
 for(const g of groups){g.classList.toggle('found',on);g.hidden=!g.querySelector('.card:not([hidden])')}
 $('none').hidden=!!n;$('none').textContent=q?'No effect matches that search. Try "button" or "scroll".':'No effects here.';
 spy(true)}

/* Category bar: a salmon copy of the row, seen through a window that slides to the part you are looking at */
const strip=$('cats'),row=strip.firstElementChild,ink=row.cloneNode(true);ink.id='ink';ink.setAttribute('aria-hidden','true');ink.querySelectorAll('a').forEach(a=>{a.tabIndex=-1});
strip.firstElementChild.after(ink);
const tabs=[...row.children];let now=-1,win='';
function spy(force){
 const line=innerHeight*.4;let i=-1;groups.forEach((g,n)=>{if(!g.hidden&&g.getBoundingClientRect().top<line)i=n});
 if(i<0)i=groups.findIndex(g=>!g.hidden);if(i===now&&force!==true)return;now=i;
 tabs.forEach((t,n)=>n===i?t.setAttribute('aria-current','true'):t.removeAttribute('aria-current'));
 const t=tabs[i];if(!t){ink.style.clipPath='inset(0 100% 0 0)';return}
 const next=`inset(0 ${row.scrollWidth-t.offsetLeft-t.offsetWidth}px 0 ${t.offsetLeft}px)`;
 ink.style.clipPath=next;if(win&&!still&&win!==next)ink.animate({clipPath:[win,next]},{duration:420,easing:'cubic-bezier(.76,0,.18,1)'});win=next;
 strip.scrollTo({left:t.offsetLeft-strip.clientWidth/2+t.offsetWidth/2,behavior:still?'instant':'smooth'})}
let wait=0;addEventListener('scroll',()=>{wait||=requestAnimationFrame(()=>{wait=0;spy()})},{passive:true});
new ResizeObserver(()=>{win='';spy(true)}).observe(row);
$('lvl').onchange=e=>{st.lvl=e.target.value;list()};
$('q').oninput=e=>{st.q=e.target.value;list();const y=$('list').getBoundingClientRect().top;if(y<0)$('effects').scrollIntoView({behavior:'instant'})};
/* The browser may put back what was typed before */
st.q=$('q').value;st.lvl=$('lvl').value;
/* Coming from an effect page: show the same search as before */
if(/\/effects\/[\w-]+\//.test(self.navigation?.activation?.from?.url||document.referrer))try{const o=JSON.parse(sessionStorage.getItem('mx-list'));st.q=$('q').value=o.q||'';st.lvl=$('lvl').value=o.lvl||''}catch{}
list();
{const c=location.hash.length>1&&cards.find(c=>c.id===location.hash.slice(1));if(c&&!c.hidden)c.scrollIntoView({block:'center',behavior:'instant'})}
addEventListener('pagehide',()=>{try{sessionStorage.setItem('mx-list',JSON.stringify(st))}catch{}});

$('copyHow').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText($('how').textContent);b.textContent='Copied'}catch{getSelection().selectAllChildren($('how'));b.textContent='Selected, press Ctrl+C'}setTimeout(()=>{b.textContent='Copy all of it'},1800)};
const keep=()=>{remember();for(const m of live)if(m.querySelector('iframe'))start(m);if(still)hero.rest();else hero.wake()};
$('motion').onclick=()=>{still=!still;keep()};
/* Coming back with the Back button: another page may have changed the pause setting */
addEventListener('pageshow',e=>{if(!e.persisted)return;let s=still;try{s=localStorage.getItem('mx-paused')==='1'}catch{}if(s!==still){still=s;keep()}});
