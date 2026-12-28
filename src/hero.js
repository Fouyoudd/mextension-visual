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
