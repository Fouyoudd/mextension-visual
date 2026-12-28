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

/* Titles widen into place the first time they are seen. No bounce. */
const to=new IntersectionObserver(x=>x.forEach(e=>{if(!e.isIntersecting)return;to.unobserve(e.target);if(!still)e.target.animate({fontStretch:['60%','125%'],opacity:[0,1]},{duration:700,easing:'cubic-bezier(.16,1,.3,1)'})}),{threshold:.4});
document.querySelectorAll('h2').forEach(h=>to.observe(h));
/* The bar on top marks the part of the page you are in */
{const links=[...document.querySelectorAll('#nav nav a[href^="#"]')],mark=()=>{let on;for(const a of links){const t=$(a.hash.slice(1));if(t&&t.getBoundingClientRect().top<innerHeight*.45)on=a}for(const a of links)a===on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')};let w=0;
 addEventListener('scroll',()=>{w||=requestAnimationFrame(()=>{w=0;mark()})},{passive:true});mark()}
/* Hero: the word as machined plates that extend into depth, drawn with plain WebGL.
   A background thread measures how far every pixel is from the edge of a letter. The shader then
   walks through a stack of plates, front to back, and draws the lit rim of each one it can see. */
const word=$('word');
const hero=(()=>{
 const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
 if(!gl)return null;
 const phone=matchMedia('(pointer:coarse)').matches,VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`,FS=`#version 300 es
precision highp float;
uniform sampler2D T;uniform vec2 R,V;uniform vec4 B;uniform float S,D,I,X,W,P,C;out vec4 o;
const float N=${phone?'26.':'40.'};
float dist(vec2 p){vec2 u=(p-B.xy)/B.zw;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return -99.;return texture(T,u).r*C;}
void main(){
 vec2 p=vec2(gl_FragCoord.x/S,R.y-gl_FragCoord.y/S);
 vec3 hot=vec3(1.,.58,.47),blue=vec3(.227,.286,.902),deep=vec3(.043,.082,.565),c=vec3(0);
 float d=dist(p),face=clamp(d*S+.5,0.,1.)*I;
 if(face<1.){
  float see=1.;vec2 r=p-V;
  for(float i=1.;i<=N;i++){
   float z=i/N,k=1.+z*D,e=dist(V+r*k)/k;
   /* Rims get thinner than a pixel far away: fade them instead of letting them flicker */
   float rim=clamp(1.15-abs(e-.5)*S*.8,0.,1.),run=fract(z-P);
   float lit=smoothstep(.86,1.,run);
   vec3 tone=mix(mix(hot,blue,smoothstep(0.,.22,z)),deep,smoothstep(.2,1.,z));
   tone=mix(tone,hot*1.15,lit*(1.-z*.55));
   c+=see*rim*tone*(1.-z*.35)*(z<I*1.02?1.:0.);
   if(e>0.){see*=1.-clamp(e*S,0.,1.)*(z<I*1.02?1.:0.);if(see<.02)break;}
  }
 }
 /* Front plate: dark blue metal, solid light where the beam stands */
 float s=p.x+(p.y-B.y-B.w*.5)*.32,beam=clamp((W-abs(s-X))*S,0.,1.);
 float edge=clamp(1.6-abs(d-1.)*.9,0.,1.);
 vec3 f=mix(mix(deep*.62,deep*1.12,clamp((p.y-B.y)/B.w,0.,1.)),hot,beam);
 f=mix(f,mix(hot,vec3(1.,.9,.86),beam),edge);
 o=vec4(mix(c,f,face),1.);
}`;
 const prog=gl.createProgram();
 for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);gl.attachShader(prog,x)}
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){console.warn('hero',gl.getProgramInfoLog(prog));return null}
 gl.useProgram(prog);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const A=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(A);gl.vertexAttribPointer(A,2,gl.FLOAT,false,0,0);
 const un=Object.fromEntries([...'TRVBSDIXWPC'].map(n=>[n,gl.getUniformLocation(prog,n)]));
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);

 const TW=1280,PAD=10;let W=0,H=0,box=[0,0,1,1],key='',scale=Math.min(phone?1.6:1.5,devicePixelRatio||1),ready=false,job=0;
 /* Runs in a background thread. Two exact distance passes, inside and outside the letters. */
 function measure(ink,w,h){
  const far=1e9,line=(f,n,d,v,z)=>{let k=0;v[0]=0;z[0]=-far;z[1]=far;for(let q=1;q<n;q++){let s;do{const r=v[k];s=(f[q]+q*q-f[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=far}k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;d[q]=(q-v[k])**2+f[v[k]]}};
  const run=g=>{const m=Math.max(w,h),f=new Float64Array(m),d=new Float64Array(m),v=new Int32Array(m),z=new Float64Array(m+1);
   for(let x=0;x<w;x++){for(let y=0;y<h;y++)f[y]=g[y*w+x];line(f,h,d,v,z);for(let y=0;y<h;y++)g[y*w+x]=d[y]}
   for(let y=0;y<h;y++){for(let x=0;x<w;x++)f[x]=g[y*w+x];line(f,w,d,v,z);for(let x=0;x<w;x++)g[y*w+x]=d[x]}return g};
  const n=w*h,a=new Float64Array(n),b=new Float64Array(n);
  for(let i=0;i<n;i++){const t=ink[i]/255;a[i]=t>=1?0:t<=0?far:Math.max(0,.5-t)**2;b[i]=t<=0?0:t>=1?far:Math.max(0,t-.5)**2}
  run(a);run(b);const out=new Float32Array(n);for(let i=0;i<n;i++)out[i]=Math.sqrt(b[i])-Math.sqrt(a[i]);return out}
 function field(lines,aspect){
  const TH=Math.round(TW/aspect),c=document.createElement('canvas');c.width=TW;c.height=TH;
  const x=c.getContext('2d',{willReadFrequently:true}),gap=lines.length>1?TH*.035:0,rh=(TH-PAD*2-gap*(lines.length-1))/lines.length;
  lines.forEach((t,i)=>{x.setTransform(1,0,0,1,0,0);x.font=`800 ${lines.length>1?'ultra-expanded':'expanded'} 200px Anybody, Figtree, sans-serif`;try{x.letterSpacing='4px'}catch{}
   const m=x.measureText(t),l=m.actualBoundingBoxLeft,w=l+m.actualBoundingBoxRight-(lines.length>1?0:4),h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,sx=(TW-PAD*2)/w,sy=rh/h;
   x.setTransform(sx,0,0,sy,PAD+l*sx,PAD+i*(rh+gap)+m.actualBoundingBoxAscent*sy);x.fillText(t,0,0)});
  const px=x.getImageData(0,0,TW,TH).data,ink=new Uint8Array(TW*TH);for(let i=0;i<ink.length;i++)ink[i]=px[i*4+3];
  const me=++job,done=out=>{if(me!==job)return;gl.texImage2D(gl.TEXTURE_2D,0,gl.R16F,TW,TH,0,gl.RED,gl.FLOAT,out);const first=!ready;ready=true;if(first)t0=-1;still?rest():wake()};
  try{const url=URL.createObjectURL(new Blob([`${measure};onmessage=e=>{const r=measure(...e.data);postMessage(r,[r.buffer])}`],{type:'text/javascript'})),w=new Worker(url);
   w.onmessage=e=>{done(e.data);w.terminate();URL.revokeObjectURL(url)};w.onerror=()=>{w.terminate();done(measure(ink,TW,TH))};w.postMessage([ink,TW,TH])}catch{done(measure(ink,TW,TH))}}

 const m={x:0,y:0,on:0,hold:0};let t0=-1,run=0,last=0,shown=true,slow=0,count=0,lastDraw=0,seen=-9e9;
 let depth=0,vx=0,vy=0,beam=0,build=0,pulse=0;
 function draw(){
  gl.uniform2f(un.R,W,H);gl.uniform2f(un.V,vx,vy);gl.uniform4f(un.B,...box);gl.uniform1f(un.S,scale);gl.uniform1f(un.D,depth);gl.uniform1f(un.I,build);
  gl.uniform1f(un.X,beam);gl.uniform1f(un.W,Math.max(26,box[2]*.06));gl.uniform1f(un.P,pulse);gl.uniform1f(un.C,box[2]/TW);gl.drawArrays(gl.TRIANGLES,0,3)}
 function size(){cv.width=Math.max(1,Math.round(W*scale));cv.height=Math.max(1,Math.round(H*scale));gl.viewport(0,0,cv.width,cv.height)}
 const DEPTH=()=>W<H*1.1?.55:1;
 function frame(now){
  run=0;if(!ready||!shown||still||document.hidden)return;run=requestAnimationFrame(frame);
  const gap=now-last;last=now;
  if(now-seen>6000&&now-lastDraw<30&&t0>0&&now-t0>3000)return;lastDraw=now;
  if(gap<120&&now-seen<6000){slow+=gap;if(++count===30){if(slow/30>21&&scale>.75){scale=Math.max(.75,scale*.8);size()}slow=count=0}}
  if(t0<0){t0=now;seen=now;beam=-W*.2;depth=0}
  const dt=Math.min(.05,gap/1000||.016),t=(now-t0)/1000,k=r=>1-Math.exp(-dt*r),b=Math.min(1,Math.max(0,(t-.15)/1.5));
  build=1-(1-b)**4;pulse=(t*(m.hold?.9:.28))%1;
  /* Everything glides to its goal and stops there: no spring, no bounce */
  const gone=Math.min(1,scrollY/Math.max(1,H)),free=!m.on;
  const gx=free?W*(.5+.24*Math.sin(t*.31+.6)):W*.5+(m.x-W*.5)*1.1,gy=free?H*(1+.1*Math.sin(t*.23)):H*(.86+.4*m.y/H);   /* always below the word, so there is always depth to see */
  vx+=(gx-vx)*k(3.2);vy+=(gy-vy)*k(3.2);
  beam+=((free?W*(.5+.62*Math.sin(t*.55-1.2)):m.x)-beam)*k(free?2.4:9);
  depth+=(DEPTH()*(1+gone*2.2+(m.hold?1.6:0))-depth)*k(m.hold?5:3);
  draw()}
 const wake=()=>{if(!run&&ready&&shown&&!still){last=performance.now();run=requestAnimationFrame(frame)}};
 function rest(){build=1;pulse=.4;depth=DEPTH();vx=W*.5;vy=H*.98;beam=W*.3;if(W&&ready)draw()}
 function fit(){
  const w=word.clientWidth,h=word.clientHeight;if(!w||!h||w===W&&h===H)return;W=w;H=h;size();
  const tall=w<h*1.1,lines=tall?['MEX','TEN','SION']:['MEXTENSION'],side=Math.max(16,w*.03),bw=w-side*2+PAD*2*w/TW;
  const bh=tall?Math.min(h*.56,bw*1.02):Math.min(h*.47,bw*.235),asp=Math.round(bw/bh*20)/20;
  box=[(w-bw)/2,h*(tall?.05:.075),bw,bw/asp];
  if(vx===0){vx=W*.5;vy=H}
  const n=lines+asp;if(n!==key){key=n;field(lines,asp)}
  if(still)rest();else if(ready){draw();wake()}}
 const at=e=>{const r=cv.getBoundingClientRect();m.x=e.clientX-r.left;m.y=e.clientY-r.top;m.on=1;seen=performance.now();wake()};
 word.addEventListener('pointermove',at);
 word.addEventListener('pointerdown',e=>{at(e);m.hold=1});
 for(const n of['pointerup','pointercancel','pointerleave'])addEventListener(n,e=>{m.hold=0;if(e.pointerType!=='mouse')m.on=0});
 word.addEventListener('pointerleave',()=>{m.hold=0;m.on=0});
 addEventListener('scroll',()=>{if(scrollY<H)seen=performance.now()},{passive:true});
 new IntersectionObserver(([e])=>{shown=e.isIntersecting;wake()}).observe(word);
 document.addEventListener('visibilitychange',wake);
 cv.addEventListener('webglcontextlost',()=>{cv.remove();word.classList.add('plain')});
 return{cv,fit,rest,wake}
})();
word.innerHTML='<span>MEXTENSION</span>';
if(hero){word.append(hero.cv);Promise.race([Promise.all(['expanded','ultra-expanded'].map(s=>document.fonts?.load(`800 ${s} 100px Anybody`))),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}).then(()=>{new ResizeObserver(hero.fit).observe(word);hero.fit()})}
else word.classList.add('plain');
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
