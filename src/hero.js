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
