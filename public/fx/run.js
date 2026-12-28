/* Builds the live demo page. It runs exactly the code that people copy, inside its own frame. */
const force=c=>c.replaceAll('@media (prefers-reduced-motion: reduce)','@media not all').replaceAll("matchMedia('(prefers-reduced-motion: reduce)').matches",'false');
const photos=c=>c.replace(/photo-(\d)\.jpg/g,(_,n)=>PICS[n-1]);
const RUNNER=`
const root=document.body.firstElementChild;let held=0,run=0;
const at=(x,y)=>({clientX:x*innerWidth,clientY:y*innerHeight,bubbles:true,pointerId:1,pointerType:'mouse'});
let under=null;const send=(t,x,y)=>{const o=at(x,y),e=document.elementFromPoint(o.clientX,o.clientY)||root;if(e!==under){under?.dispatchEvent(new PointerEvent('pointerout',o));under=e;e.dispatchEvent(new PointerEvent('pointerover',o))}e.dispatchEvent(new(t==='click'?MouseEvent:PointerEvent)(t,{...o,detail:1}))};
const sweep=(ms,f)=>{const me=++run,t0=performance.now();const go=t=>{if(me!==run||held)return;const p=Math.min(1,Math.max(0,(t-t0)/ms));send('pointermove',...f(p));if(p<1)requestAnimationFrame(go);else{root.dispatchEvent(new PointerEvent('pointerleave'));under?.dispatchEvent(new PointerEvent('pointerout',{bubbles:true}));under=null}};requestAnimationFrame(go)};
const tap=(x=.5,y=.5,ms=130)=>{send('pointermove',x,y);send('pointerdown',x,y);setTimeout(()=>{send('pointerup',x,y);send('click',x,y)},ms)};
const hold=(wait,ms)=>setTimeout(()=>{if(held)return;send('pointerdown',.5,.5);setTimeout(()=>send('pointerup',.5,.5),ms)},wait);
const near=(a=.2,b=.8)=>[a+Math.random()*(b-a),a+Math.random()*(b-a)];
let idle;addEventListener('pointermove',e=>{if(e.isTrusted){held=1;clearTimeout(idle);idle=setTimeout(()=>held=0,2500)}},true);
addEventListener('pointerdown',e=>{if(e.isTrusted){held=1;clearTimeout(idle);idle=setTimeout(()=>held=0,4000)}},true);
addEventListener('pagehide',()=>document.querySelectorAll('canvas').forEach(c=>{const g=c.getContext('webgl2')||c.getContext('webgl');g?.getExtension('WEBGL_lose_context')?.loseContext()}));
addEventListener('webglcontextlost',()=>parent.postMessage('lost','*'),true);
addEventListener('message',e=>{if(e.data==='play'){held=0;play()}else if(e.data?.x!=null){held=1;clearTimeout(idle);idle=setTimeout(()=>held=0,2500);send('pointermove',e.data.x,e.data.y)}});`;
const demo=(e,o,mode)=>{
 const small=mode==='card'?`(()=>{const raf=requestAnimationFrame.bind(window);let hot=0;document.documentElement.addEventListener('pointerenter',()=>hot=1);document.documentElement.addEventListener('pointerleave',()=>hot=0);let q=[],on=0,n=0;const tick=t=>{n++;if(!hot&&n%2){raf(tick);return}const r=q;q=[];on=0;r.forEach(f=>f(t))};window.requestAnimationFrame=f=>{q.push(f);if(!on){on=1;raf(tick)}return q.length};Object.defineProperty(window,'devicePixelRatio',{value:1})})();`:'';
 const base=`html{background:#000}body{margin:0;height:100vh;overflow:hidden;color:#fff;font:16px system-ui,sans-serif}${e.cat==='Buttons'?'body{display:grid;place-items:center;background:radial-gradient(circle at 50% 45%,#0c1558,#02030f 70%)}':''}${mode==='stage'&&(e.cat==='Cursor'||e.cat==='Backgrounds')?'body>*{touch-action:none}':''}`;
 return photos(`<!DOCTYPE html><meta name="viewport" content="width=device-width"><style>${base}${force(e.css(o))}</style>${e.html}<script>${small}${force(e.js)}<\/script><script>${RUNNER}const play=()=>{${e.play}};${mode==='paused'?"setTimeout(()=>window.requestAnimationFrame=()=>0,1200);":mode==='hero'?'':`setTimeout(play,250);setInterval(()=>{if(!held&&!document.hidden)play()},${e.every});`}<\/script>`)};
