// Takes the preview picture of each effect. Needs Playwright. Run: node shots.mjs [id ...]
import fs from 'node:fs';import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=new URL('public/shots/',import.meta.url);fs.mkdirSync(dir,{recursive:true});
const src=n=>fs.readFileSync(new URL('src/'+n,import.meta.url),'utf8');
// Milliseconds after start at which each effect looks its best
const WHEN={'curtain-opening':1650,'counter-burst':2550,'shape-grow':1500,'logo-draw':1500,'glitch-cut':640,'page-peel':900,'strip-slices':780,'ripple-swap':850,'pixel-dissolve':620,'confetti-pop':1000,'press-burst':520,'eight-bit-press':680,'water-fill':800,'blind-reveal':1450,'zoom-through-word':1250,'stacking-cards':1450,'line-draws-itself':2200,'starfield-warp':1500,'falling-letters':1000,'scramble-decode':900,'split-flap-board':1500,'pixel-trail':1700,'holographic-card':1100,'tilt-depth-card':1100,'magnifying-lens':2900,'live-ascii':1500};
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const doc=src('common.js'),a=doc.indexOf('/* The demo runs exactly'),z=doc.indexOf('/* A demo always starts');
const {EFFECTS,make}=new Function('const still=false;'+src('effects.js')+doc.slice(a,z)+';return{EFFECTS,make:e=>doc(e,{color:e.color,speed:1,size:e.center?(e.cat==="Button clicks"?1.6:1.3):1},"stage")}')();
const want=process.argv.slice(2),jobs=EFFECTS.filter(e=>!want.length||want.includes(e.id));
const one=async()=>{for(let e;e=jobs.shift();){const p=await b.newPage({viewport:{width:1200,height:630}});await p.setContent(make(e));await p.waitForTimeout(WHEN[e.id]??1900);await p.screenshot({path:new URL(e.id+'.jpg',dir).pathname,type:'jpeg',quality:78});await p.close()}};
await Promise.all([one(),one(),one()]);
if(!want.length||want.includes('home')){const p=await b.newPage({viewport:{width:1200,height:630}});await p.goto(new URL('public/index.html',import.meta.url).href);await p.addStyleTag({content:'.hero{height:630px}#nav,#motion{display:none!important}'});await p.waitForTimeout(2600);await p.mouse.move(752,300);await p.waitForTimeout(1500);await p.screenshot({path:new URL('home.jpg',dir).pathname,type:'jpeg',quality:84})}
await b.close();
