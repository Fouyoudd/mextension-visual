/* Library. The cards are already in the page (build.mjs writes them); this brings them to life. */
const BYID=new Map(EFFECTS.map(e=>[e.id,e])),cards=new Map([...document.querySelectorAll('.card')].map(c=>[c.id,c]));
const st={q:'',cat:'All',lvl:''};
$('count').textContent=`${EFFECTS.length} effects, all free to copy.`;
const start=m=>{stop(m);const e=BYID.get(m.closest('.card').id);m.append(frame(e,{color:e.color,speed:1,size:e.thumb||1},'card'))},stop=m=>m.querySelector('iframe')?.remove();
/* Demos start when a card has stayed in view for a moment, so fast scrolling stays smooth. Until then you see its picture. */
const seen=new IntersectionObserver(x=>x.forEach(({target:m,isIntersecting:on})=>{
 clearTimeout(m.t);
 if(on){live.add(m);if(!m.querySelector('iframe'))m.t=setTimeout(()=>start(m),160)}
 else{live.delete(m);m.style.transform='';m.t=setTimeout(()=>stop(m),500)}}),{rootMargin:'60px'});
const met=new IntersectionObserver(x=>x.forEach(e=>{if(!e.isIntersecting)return;met.unobserve(e.target);if(!still)e.target.animate({transform:['translateY(70px) scale(.94,1.14)','none'],opacity:[0,1]},{duration:800,easing:'cubic-bezier(.16,1,.3,1)'})}));
/* Cards that are in view when the page opens do not need an entrance */
requestAnimationFrame(()=>{for(const c of cards.values()){seen.observe(c.querySelector('.media'));const r=c.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)met.observe(c)}});
let first=true;
function list(){
 const q=st.q.trim().toLowerCase(),l=EFFECTS.filter(e=>(st.cat==='All'||e.cat===st.cat)&&(!st.lvl||e.level===st.lvl)&&(e.name+' '+e.cat+' '+e.level+' '+e.desc).toLowerCase().includes(q)).map(e=>cards.get(e.id));
 const move=!still&&!first,near=r=>r.bottom>-200&&r.top<innerHeight+200,was=new Map();
 if(move)for(const c of cards.values())if(!c.hidden){const r=c.getBoundingClientRect();if(near(r))was.set(c,r)}
 if(!first||l.length<cards.size){for(const c of cards.values())c.hidden=true;
  l.forEach((c,i)=>{c.hidden=false;c.classList.toggle('wide',i%5===0)})}
 if(move){let n=0;for(const[c,b]of l.map(c=>[c,c.getBoundingClientRect()]))if(near(b)){const a=was.get(c),o={duration:620,delay:Math.min(n++,6)*28,easing:'cubic-bezier(.2,1.15,.3,1)',fill:'backwards'};
  c.animate(a?{transform:[`translate(${a.left-b.left}px,${a.top-b.top}px)`,'none']}:{transform:['translateY(60px) scale(.92,1.12)','none'],opacity:[0,1]},o)}}
 first=false;pill();
 $('none').hidden=!!l.length;$('none').textContent=q?'No effect matches that search. Try "button" or "scroll", or choose All.':'No effects here. Try another level or category.'}

/* Category pill: a salmon copy of the whole row, seen through a window that stretches from one name to the next */
const chips=['All',...CATS].map(c=>`<button data-c="${c}">${c}</button>`).join('');
$('cats').innerHTML=chips+`<div id="ink" aria-hidden="true">${chips.replaceAll('<button','<button tabindex="-1"')}</div>`;
let win=null;
function pill(){
 const all=[...$('cats').children].filter(b=>b.dataset.c);let b;for(const x of all){const on=x.dataset.c===st.cat;x.setAttribute('aria-pressed',on);if(on)b=x}
 const W=$('cats').clientWidth,H=$('cats').clientHeight;if(!W)return;
 const n=[b.offsetTop,W-b.offsetLeft-b.offsetWidth,H-b.offsetTop-b.offsetHeight,b.offsetLeft],clip=r=>`inset(${r.map(v=>v+'px').join(' ')} round 6px)`,ink=$('ink');
 ink.style.clipPath=clip(n);
 if(win&&!still&&win+''!==n+'')ink.animate({clipPath:[clip(win),clip(win.map((v,i)=>Math.min(v,n[i]))),clip(n)],offset:[0,.42,1]},{duration:520,easing:'cubic-bezier(.4,0,.1,1)'});
 win=n}
$('cats').onclick=e=>{const b=e.target.closest('button');if(b){st.cat=b.dataset.c;list()}};
$('lvl').onchange=e=>{st.lvl=e.target.value;list()};
$('q').oninput=e=>{st.q=e.target.value;list()};
/* The browser may put back what was typed before */
st.q=$('q').value;st.lvl=$('lvl').value;
/* Coming from an effect page: show the same category and search as before */
if(/\/effects\/[\w-]+\//.test(self.navigation?.activation?.from?.url||document.referrer))try{Object.assign(st,JSON.parse(sessionStorage.getItem('mx-list')));$('q').value=st.q;$('lvl').value=st.lvl}catch{}
list();
{const c=location.hash.length>1&&cards.get(location.hash.slice(1));if(c&&!c.hidden)c.scrollIntoView({block:'center',behavior:'instant'})}
addEventListener('pagehide',()=>{try{sessionStorage.setItem('mx-list',JSON.stringify(st))}catch{}});
new ResizeObserver(()=>{win=null;pill()}).observe($('cats'));

onPull=v=>hero?.pull(v);
const allow=()=>{still=false;keep();play()};
const keep=()=>{remember();for(const m of live)if(m.querySelector('iframe'))start(m);if(still)hero?.rest();else hero?.wake()};
$('motion').onclick=()=>{if(still)allow();else{still=true;keep()}};
$('replayIntro').onclick=()=>{scrollTo({top:0,behavior:'smooth'});still?allow():play()};
/* Coming back with the Back button: another page may have changed the pause setting */
addEventListener('pageshow',e=>{if(!e.persisted)return;let s=still;try{s=localStorage.getItem('mx-paused')==='1'}catch{}if(s!==still){still=s;keep()}});
