/* Hero: the word as soft 3D balloons, drawn with plain WebGL.
   1. field(): turn the text into a height map (each letter is "blown up" like a balloon).
   2. A small grid of springs bends the picture, so letters can be grabbed and pulled.
   3. The shader reads both, once per pixel, and lights the result. */
const word=$('word'),soft=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const hero=(()=>{
 const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'high-performance'});
 if(!gl)return null;
 const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`,FS=`#version 300 es
precision highp float;
uniform sampler2D T,D;uniform vec2 R,L;uniform vec4 B;uniform float S,I,X,U,K;out vec4 o;
float box(vec2 p,vec2 b,float e){vec2 d=abs(p)-b;return 1.-smoothstep(-e,e,max(d.x,d.y));}
void main(){
 vec2 p=vec2(gl_FragCoord.x/S,R.y-gl_FragCoord.y/S),g=texture(D,p/R).xy,uv=(p-g-B.xy)/B.zw;
 uv.x=.5+(uv.x-.5)/X;
 float a=smoothstep(0.,1.,I*1.7-uv.x*.7);
 vec4 f=texture(T,uv);f.x-=U*.045;
 float sh=texture(T,uv-vec2(-.35,1.)*B.w*.085/B.zw).a*.62*a;
 float v=f.x-U*(1.-a)*(1.-a);
 float edge=clamp(v/(length(f.yz)*K+1e-4),0.,1.);
 vec3 c=vec3(0);
 if(edge>0.){
  float h=sqrt(2.*v);
  vec3 n=normalize(vec3(-f.yz/max(h,.4)*.95,1.));
  vec3 l=normalize(vec3(L-p,300.)),r=reflect(vec3(0,0,-1),n);
  float d=dot(n,l),fr=pow(1.-n.z,2.6);
  c=mix(vec3(.36,.07,.24),vec3(1.,.58,.47),smoothstep(-.35,.8,d));
  c+=vec3(1.,.36,.2)*.16*smoothstep(.2,1.,d);
  c=mix(c,vec3(.27,.36,1.),fr*.75*smoothstep(-.2,.9,n.y*.8+.35-n.x*.3));
  vec2 q=r.xy-l.xy*1.15;
  c+=vec3(1.,.97,.95)*(.88*box(q,vec2(.2,.13),.07)+.3*box(r.xy-vec2(-.55,.66),vec2(.34,.04),.05));
  c+=vec3(1.,.8,.75)*.22*smoothstep(.55,.95,-r.y);
 }
 float al=edge+(1.-edge)*sh;o=vec4(c*edge,al);
}`;
 const prog=gl.createProgram();
 for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);gl.attachShader(prog,x)}
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){console.warn('hero',gl.getProgramInfoLog(prog));return null}
 gl.useProgram(prog);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const A=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(A);gl.vertexAttribPointer(A,2,gl.FLOAT,false,0,0);
 const u=n=>gl.getUniformLocation(prog,n),un=Object.fromEntries([...'TDRLBSIXUK'].map(n=>[n,u(n)]));
 const tex=i=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)};
 tex(0);tex(1);gl.uniform1i(un.T,0);gl.uniform1i(un.D,1);

 let TW=1024;const PAD=26,ROOM=120;   /* ROOM: space below for letters that are pulled down */
 let W=0,H=0,box=[0,0,1,1],rows='',top=1,scale=Math.min(2,devicePixelRatio||1);
 /* Runs in a background thread, so the page never freezes while the balloons are made */
 function blow(ink,TW,TH){
  const N=TW*TH,list=[];let h=new Float32Array(N),top=0;
  for(let i=0;i<N;i++){const X=i%TW,Y=i/TW|0;if(!X||!Y||X===TW-1||Y===TH-1)ink[i]=0;else if(ink[i])list.push(i)}
  const ids=Int32Array.from(list);
  /* Air pressure inside a skin: every cell settles a little above its neighbors */
  for(let n=0;n<110;n++)for(let k=0;k<ids.length;k++){const i=ids[k];h[i]+=1.88*((h[i-1]+h[i+1]+h[i-TW]+h[i+TW]+1)/4-h[i])}
  for(let k=0;k<ids.length;k++)top=Math.max(top,h[ids[k]]);
  let s=new Float32Array(N),z=new Float32Array(N);
  const blur=(a,b,len,cnt,step,jump,r)=>{for(let j=0;j<cnt;j++){let q=j*jump,sum=0;for(let i=-r;i<len;i++){if(i+r<len)sum+=a[q+(i+r)*step];if(i-r-1>=0)sum-=a[q+(i-r-1)*step];if(i>=0)b[q+i*step]=sum/(2*r+1)}}};
  /* Soften the outline so it has no stair steps, then a wide blur for the shadow */
  for(let n=0;n<2;n++){blur(h,z,TW,TH,1,TW,1);blur(z,h,TH,TW,TW,1,1)}
  s.set(ink);for(let n=0;n<2;n++){blur(s,z,TW,TH,1,TW,9);blur(z,s,TH,TW,TW,1,9)}
  const out=new Float32Array(N*4);
  for(let i=TW+1;i<N-TW-1;i++){out[i*4]=h[i];out[i*4+1]=(h[i+1]-h[i-1])/2;out[i*4+2]=(h[i+TW]-h[i-TW])/2;out[i*4+3]=s[i]}
  return{out,top}}
 let ready=false,job=0;
 function field(lines,aspect){TW=lines.length>1?720:1024;
  const TH=Math.round(TW/aspect),c=document.createElement('canvas');c.width=TW;c.height=TH;
  const x=c.getContext('2d',{willReadFrequently:true}),rh=(TH-PAD*2)/lines.length,gap=lines.length>1?14:0;
  x.fillStyle=x.strokeStyle='#000';x.lineJoin='round';x.lineWidth=7;
  lines.forEach((t,i)=>{x.setTransform(1,0,0,1,0,0);x.font=`900 ${lines.length>1?'expanded':'condensed'} 200px Anybody, Figtree, sans-serif`;
   try{x.letterSpacing='6px'}catch{}
   const m=x.measureText(t),l=m.actualBoundingBoxLeft,w=l+m.actualBoundingBoxRight,h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
   const sx=(TW-PAD*2)/w,sy=(rh-gap)/h;x.setTransform(sx,0,0,sy,PAD+l*sx,PAD+i*rh+gap/2+m.actualBoundingBoxAscent*sy);x.fillText(t,0,0);x.strokeText(t,0,0)});
  const px=x.getImageData(0,0,TW,TH).data,ink=new Uint8Array(TW*TH);
  for(let i=0;i<ink.length;i++)ink[i]=px[i*4+3]>127;
  const me=++job,done=({out,top:t})=>{if(me!==job)return;top=t;gl.activeTexture(gl.TEXTURE0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,TW,TH,0,gl.RGBA,gl.FLOAT,out);ready=true;t0=-1;still?rest():wake()};
  try{
   const url=URL.createObjectURL(new Blob([`${blow};onmessage=e=>{const r=blow(...e.data);postMessage(r,[r.out.buffer])}`],{type:'text/javascript'})),w=new Worker(url);
   w.onmessage=e=>{done(e.data);w.terminate();URL.revokeObjectURL(url)};w.onerror=()=>{w.terminate();done(blow(ink,TW,TH))};w.postMessage([ink,TW,TH])
  }catch{done(blow(ink,TW,TH))}
 }

 const GW=48,GH=20,G=GW*GH,dx=new Float32Array(G),dy=new Float32Array(G),vx=new Float32Array(G),vy=new Float32Array(G),up=new Float32Array(G*4);
 const m={x:0,y:0,px:0,py:0,in:0,hold:0,gx:0,gy:0,lx:0,ly:0};
 let t0=-1,sx=1,sv=0,inflate=0,run=0,last=0,shown=true,quiet=0,slow=0,count=0,wave=0,lastDraw=0,push=0;
 function step(dt){
  const cw=W/(GW-1),ch=H/(GH-1),mvx=(m.x-m.px)/dt,mvy=(m.y-m.py)/dt;m.px=m.x;m.py=m.y;let e=0;
  const R=Math.max(90,Math.min(170,W*.13)),lim=R*.8;let hx=m.x-m.gx,hy=m.y-m.gy;const hl=Math.hypot(hx,hy);if(hl>lim){const k=lim*(1+Math.log(hl/lim)*.25)/hl;hx*=k;hy*=k}
  for(let j=0,i=0;j<GH;j++)for(let k=0;k<GW;k++,i++){
   const x=k*cw,y=j*ch,l=k?i-1:i,r=k<GW-1?i+1:i,a=j?i-GW:i,b=j<GH-1?i+GW:i;
   let fx=(dx[l]+dx[r]+dx[a]+dx[b]-4*dx[i])*620-dx[i]*95-vx[i]*5,fy=(dy[l]+dy[r]+dy[a]+dy[b]-4*dy[i])*620-dy[i]*95-vy[i]*5;
   fy+=push*(.35+j/GH);
   if(wave>0){const w=Math.exp(-(((x/W)-(1.25-wave*1.5))**2)*90);fy-=w*2600}
   if(m.in||m.hold){const ox=x-m.x,oy=y-m.y,g=Math.exp(-(ox*ox+oy*oy)/(R*R));
    if(m.hold){fx+=(hx-dx[i])*g*900;fy+=(hy-dy[i])*g*900}
    else if(g>.01){fx+=mvx*g*13+ox*g*26;fy+=mvy*g*13+oy*g*26}}
   vx[i]+=fx*dt;vy[i]+=fy*dt;e+=Math.abs(vx[i])+Math.abs(vy[i])}
  for(let i=0;i<G;i++){dx[i]+=vx[i]*dt;dy[i]+=vy[i]*dt}
  return e/G}
 function draw(){
  if(!ready)return;
  for(let i=0;i<G;i++){up[i*4]=dx[i];up[i*4+1]=dy[i]}
  gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,GW,GH,0,gl.RGBA,gl.FLOAT,up);
  gl.uniform2f(un.R,W,H);gl.uniform2f(un.L,m.lx,m.ly);gl.uniform4f(un.B,...box);
  gl.uniform1f(un.S,scale);gl.uniform1f(un.I,inflate);gl.uniform1f(un.X,Math.max(.02,sx));gl.uniform1f(un.U,top);gl.uniform1f(un.K,TW/box[2]/scale);
  gl.drawArrays(gl.TRIANGLES,0,3)}
 function size(){cv.width=Math.max(1,Math.round(W*scale));cv.height=Math.max(1,Math.round(H*scale));gl.viewport(0,0,cv.width,cv.height)}
 function frame(now){
  run=0;if(!ready||!shown||still||document.hidden)return;run=requestAnimationFrame(frame);
  const gapT=now-last;last=now;
  /* Resting letters only need 30 pictures a second */
  if(quiet>240&&now-lastDraw<30)return;lastDraw=now;
  if(gapT<120&&quiet<=240){slow+=gapT;if(++count===40){if(slow/40>21&&scale>.7){scale=Math.max(.7,scale*.8);size()}slow=count=0}}
  const dt=Math.min(.034,gapT/1000||.016);
  if(t0<0)t0=now;const t=(now-t0)/1000;
  inflate=soft(.25,1.9,t);
  const goal=t<.15?.05:1;sv+=((goal-sx)*62-sv*8.5)*dt;sx+=sv*dt;
  if(wave>0)wave=Math.max(0,wave-dt*.75);else if(quiet>400){wave=1;quiet=0}
  const e=(step(dt/2),step(dt/2));push*=Math.exp(-dt*9);
  quiet=e<14&&!m.hold&&t>3?quiet+1:wave>0?quiet:0;
  const ax=m.in||m.hold?m.x:W*(.5+.42*Math.sin(now/2600)),ay=m.in||m.hold?m.y-40:H*(.1+.12*Math.sin(now/1900));
  m.lx+=(ax-m.lx)*Math.min(1,dt*5);m.ly+=(ay-m.ly)*Math.min(1,dt*5);
  draw()}
 const wake=()=>{if(!run&&ready&&shown&&!still){last=performance.now();run=requestAnimationFrame(frame)}};
 function rest(){inflate=1;sx=1;sv=0;dx.fill(0);dy.fill(0);vx.fill(0);vy.fill(0);m.lx=W*.35;m.ly=0;if(W)draw()}
 function fit(){
  const w=word.clientWidth,h=word.clientHeight;if(!w||!h||w===W&&h+ROOM===H)return;W=w;H=h+ROOM;size();
  const tall=w/h<1.6,lines=tall?['MEX','TEN','SION']:['MEXTENSION'];
  const bw=w*(tall?.99:.985),bh=Math.min(h*(tall?.97:.86),tall?bw*1.25:bw*.36),asp=Math.round(bw/bh*20)/20;
  box=[(w-bw)/2,(h-bw/asp)/2,bw,bw/asp];
  const key=lines+asp;if(key!==rows){rows=key;field(lines,asp)}
  if(still)rest();else wake()}
 const at=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 word.addEventListener('pointerenter',e=>{[m.x,m.y]=at(e);m.px=m.x;m.py=m.y;m.in=1;quiet=0});
 word.addEventListener('pointermove',e=>{[m.x,m.y]=at(e);m.in=1;quiet=0;wake()});
 word.addEventListener('pointerdown',e=>{[m.x,m.y]=at(e);m.px=m.x;m.py=m.y;m.gx=m.x;m.gy=m.y;m.hold=1;m.in=1;quiet=0;word.classList.add('held');if(e.pointerType==='mouse')try{word.setPointerCapture(e.pointerId)}catch{}
  const cw=W/(GW-1),ch=H/(GH-1);for(let i=0;i<G;i++){const x=i%GW*cw-m.x,y=(i/GW|0)*ch-m.y,d=Math.hypot(x,y)||1,k=Math.exp(-((d/110)**2))*420;vx[i]+=x/d*k;vy[i]+=y/d*k}wake()});
 const up2=e=>{m.hold=0;word.classList.remove('held');if(e.pointerType!=='mouse'||e.type!=='pointerup')m.in=0;quiet=0};
 for(const n of['pointerup','pointercancel','pointerleave'])word.addEventListener(n,e=>{if(n==='pointerleave'&&m.hold&&e.pointerType==='mouse')return;up2(e)});
 new IntersectionObserver(([e])=>{shown=e.isIntersecting;wake()}).observe(word);
 document.addEventListener('visibilitychange',wake);
 cv.addEventListener('webglcontextlost',()=>{cv.remove();word.classList.add('plain')});
 return{cv,fit,rest,wake,play(){t0=-1;sx=.05;sv=0;inflate=0;quiet=0;wake()},pull(v){push+=v;quiet=0}}
})();
word.innerHTML='<span>MEXTENSION</span>';
if(hero)word.append(hero.cv);else word.classList.add('plain');
const play=()=>still?hero?.rest():hero?.play();
if(hero){Promise.race([Promise.all(['condensed','expanded'].map(s=>document.fonts?.load(`900 ${s} 100px Anybody`))),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}).then(()=>{new ResizeObserver(hero.fit).observe(word);hero.fit()})}
