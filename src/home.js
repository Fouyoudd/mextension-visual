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
const keep=()=>{remember();for(const m of live)if(m.querySelector('iframe'))start(m);if(still)hero?.rest();else hero?.wake()};
$('motion').onclick=()=>{still=!still;keep()};
/* Coming back with the Back button: another page may have changed the pause setting */
addEventListener('pageshow',e=>{if(!e.persisted)return;let s=still;try{s=localStorage.getItem('mx-paused')==='1'}catch{}if(s!==still){still=s;keep()}});
