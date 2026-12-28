// Builds the whole website into public/. Run: node build.mjs
import fs from 'node:fs';
import {createHash} from 'node:crypto';

const SITE=process.env.SITE||'https://mextension.shop';   // a test copy can use its own address
const EMAIL='clydebusinessnarido@gmail.com';   // shown publicly in "Want this on your site?"

const src=n=>fs.readFileSync(new URL('src/'+n,import.meta.url),'utf8');
const out=(p,t)=>{const u=new URL('public/'+p,import.meta.url);fs.mkdirSync(new URL('.',u),{recursive:true});fs.writeFileSync(u,t)};
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const {EFFECTS,CATS:ALL,codeOf}=new Function(src('effects.js')+';return{EFFECTS,CATS,codeOf}')();
// Order of the categories on the page, most eye-catching first
const CATS=['Glass and liquid','Backgrounds','Transitions','Cursor','Text','Button clicks','Scroll','Cards and images','Intro and loading','Pixel and retro'];
if(CATS.length!==ALL.length)throw Error('A category is missing from the page order');
const NOUN={'Button clicks':'button click effect','Transitions':'page transition','Intro and loading':'page intro animation','Scroll':'scroll animation','Text':'text effect','Cards and images':'image effect','Backgrounds':'animated background','Cursor':'cursor effect','Glass and liquid':'liquid effect','Pixel and retro':'retro effect'};

// Assets get a version from their content, so browsers can keep them for a year
const bundle={'style.css':src('style.css'),'effects.js':src('effects.js'),'home.js':src('common.js')+src('hero.js')+src('home.js'),'effect.js':src('common.js')+src('effect.js')};
// The version is part of the file name, so a visitor who arrives during an update never keeps a mix of old and new
const v={};
fs.rmSync(new URL('public/app',import.meta.url),{recursive:true,force:true});
for(const[n,t]of Object.entries(bundle)){v[n]=n.replace('.',`.${createHash('sha256').update(t).digest('hex').slice(0,8)}.`);out('app/'+v[n],t)}
const brand=n=>new URL('brand/'+n,import.meta.url),logo=fs.readFileSync(brand('logo-inline.svg'),'utf8');
fs.copyFileSync(brand('icon.svg'),new URL('public/app/icon.svg',import.meta.url));
fs.copyFileSync(brand('touch.png'),new URL('public/app/touch.png',import.meta.url));

const slug=c=>c.toLowerCase().replace(/ /g,'-');
const nav=(base,home)=>{const u=home?'':base;return`<header id="nav" class="wrap"><a href="${home?'#top':base}" aria-label="Mextension, home">${logo}</a><nav aria-label="Main"><a href="${home?'#effects':`${base}#effects`}"${home?'':' data-back'}>Effects</a><a href="${u}#use">How to use</a><a href="#help">Get help</a></nav></header>`};
const page=({title,desc,path,img,base,script,body,ld,expect=''})=>`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Mextension">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}"><meta property="og:image" content="${SITE}/shots/${img}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0b1590">
<link rel="icon" href="${base}app/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${base}app/touch.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="${base}app/${v['style.css']}">${expect}
<script>
${src('transition.js')}</script>
<script defer src="${base}app/${v['effects.js']}"></script>
<script defer src="${base}app/${v[script]}"></script>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>
</head><body>
${nav(base,script==='home.js')}
${body}
<section id="help" class="wrap"><h2>Want one on your site?</h2><p class="soft">Write to us with your website and the effect you like, and we will add it for you. The code stays free either way.</p><a href="mailto:${EMAIL}?subject=Add%20an%20effect%20to%20my%20site">${EMAIL}</a></section>
<footer class="wrap">${CATS.map(c=>`<div><b>${c}</b>${EFFECTS.filter(e=>e.cat===c).map(e=>`<a href="${base}effects/${e.id}/">${e.name}</a>`).join('')}</div>`).join('')}<p>Mextension. Every effect is free to copy and use.</p></footer>
</body></html>
`;
const shot=(e,base,lazy=true)=>`<img src="${base}shots/${e.id}.jpg" alt="" width="1200" height="630"${lazy?' loading="lazy"':''} decoding="async">`;

const card=e=>`<article class="card" id="${e.id}"><div class="media">${shot(e,'')}</div><a href="effects/${e.id}/"><h3>${e.name}</h3><span>${e.level}</span></a></article>`;
const sample=EFFECTS.find(e=>e.id==='confetti-pop'),sc=codeOf(sample,{color:sample.color,speed:1,size:1});
const how=`${sc.HTML}\n\n<style>\n${sc.CSS}\n</style>\n\n<script>\n${sc.JavaScript}\n</script>`;
const home=`<div class="hero" id="top">
 <div id="word" role="img" aria-label="Mextension"></div>
 <div class="say wrap"><h1>${EFFECTS.length} website effects you can play with here, then copy into your own site for free.</h1><button id="motion">Pause effects</button></div>
</div>
<main id="effects">
 <div id="tools" class="wrap"><input id="q" type="search" placeholder="Search ${EFFECTS.length} effects" aria-label="Search effects"><select id="lvl" aria-label="Filter by level"><option value="">Any level</option><option>Easy</option><option>Advanced</option></select></div>
 <div class="strip"><nav id="cats" aria-label="Categories"><div class="row">${CATS.map(c=>`<a href="#${slug(c)}">${c}</a>`).join('')}</div></nav></div>
 <div id="list" class="wrap">
${CATS.map((c,i)=>`<section class="group" id="${slug(c)}"><h2>${c}</h2><div class="set ${'adbc'[i%4]}">${EFFECTS.filter(e=>e.cat===c).map(card).join('\n')}</div></section>`).join('\n')}
 <p id="none" class="soft" role="status" hidden></p></div>
</main>
<section id="use"><div><h2>How to use</h2><p>This is a whole effect. Paste it into any page and the button on this screen is yours. Every effect works the same way.</p><pre id="how" tabindex="0">${esc(how)}</pre><button id="copyHow" class="go">Copy all of it</button></div><div class="media" data-demo="confetti-pop">${shot(sample,'')}</div></section>`;
fs.rmSync(new URL('public/effects',import.meta.url),{recursive:true,force:true});
out('index.html',page({title:`Mextension: ${EFFECTS.length} free website effects to copy and paste`,desc:`Play with ${EFFECTS.length} original website effects: buttons, cursors, text, transitions, backgrounds and more. Change them, then copy plain HTML, CSS and JavaScript for free.`,path:'/',img:'home',base:'',script:'home.js',body:home,expect:'\n<link rel="expect" href="#use" blocking="render">',
 ld:{'@context':'https://schema.org','@type':'WebSite',name:'Mextension',url:SITE+'/'}}));

EFFECTS.forEach((e,i)=>{
 const base='../../',o={color:e.color,speed:1,size:1},code=codeOf(e,o),path=`/effects/${e.id}/`,noun=NOUN[e.cat];
 const same=EFFECTS.filter(x=>x.cat===e.cat&&x!==e);
 const body=`<main id="fx" class="wrap" data-id="${e.id}">
 <div class="top"><h1>${e.name}</h1><p class="soft"><b class="lv">${e.level}</b> ${e.desc}</p></div>
 <div class="desk"><div id="stage">${shot(e,base,false)}</div>
  <div class="ctl">
   <label for="color">Color<input type="color" id="color" value="${e.color}"></label>
   <label for="speed"><span>Speed <output id="speedO">1x</output></span><input type="range" id="speed" min="50" max="200" step="10" value="100"></label>
   <label for="size"><span>Size <output id="sizeO">100%</output></span><input type="range" id="size" min="60" max="160" step="10" value="100"></label>
   <div><button id="replay" class="go">Replay</button><button id="reset">Reset</button></div>
  </div></div>
 <div class="codes"><div id="tabs" role="group" aria-label="Code language">${Object.keys(code).map((t,n)=>`<button data-t="${t}" aria-pressed="${!n}">${t}</button>`).join('')}</div><div><button id="copy" class="go">Copy HTML</button><button id="copyP">Copy AI prompt</button></div></div>
${Object.entries(code).map(([t,c],n)=>` <pre data-t="${t}" tabindex="0" aria-label="${t} code"${n?' hidden':''}>${esc(c)}</pre>`).join('\n')}
 <details><summary>Read the AI prompt</summary><p id="prompt">${esc(e.prompt(o))}</p></details>
 <section><h2>Add it to your site</h2><ol>
 <li>Paste the HTML where you want the effect to appear.</li>
 <li>Paste the CSS into your stylesheet, or between &lt;style&gt; tags.</li>
 <li>Paste the JavaScript between &lt;script&gt; tags at the end of the page, just before &lt;/body&gt;.</li></ol>
 <p class="soft">No libraries needed. Visitors who ask their device for less motion get a calm version automatically.</p></section>
 <section><h2>More in ${e.cat}</h2><div class="more">${same.map(x=>`<article class="card"><div class="media">${shot(x,base)}</div><a href="../${x.id}/"><h3>${x.name}</h3><span>${x.level}</span></a></article>`).join('')}</div></section>
</main>`;
 out(`effects/${e.id}/index.html`,page({title:`${e.name}: free ${noun} in HTML, CSS and JavaScript | Mextension`,desc:`${e.desc} Try it live, change color, speed and size, then copy the code for free.`,path,img:e.id,base,script:'effect.js',body,
  ld:{'@context':'https://schema.org','@type':'SoftwareSourceCode',name:`${e.name} ${noun}`,description:e.desc,url:SITE+path,image:`${SITE}/shots/${e.id}.jpg`,programmingLanguage:['HTML','CSS','JavaScript'],isAccessibleForFree:true}}))});

out('404.html',`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | Mextension</title><meta name="robots" content="noindex"><style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:20px;padding:24px;text-align:center;background:#0b1590;color:#fff;font:18px/1.5 system-ui,sans-serif}h1{margin:0;color:#ff9478;font-size:clamp(40px,9vw,90px);line-height:1}a{color:#000;background:#ff9478;padding:14px 22px;border-radius:6px;text-decoration:none;font-weight:600}</style><h1>Stretched too far</h1><p>This page does not exist.</p><a href="/">See all effects</a></html>`);
out('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/',...EFFECTS.map(e=>`/effects/${e.id}/`)].map(p=>`<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
out('7a2583995657a47ed92269a617905cc3.txt','7a2583995657a47ed92269a617905cc3');   // IndexNow key. It is meant to be public: it proves that the list of pages comes from this site.
out('robots.txt',`User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
out('_headers',`/app/*\n  Cache-Control: public, max-age=31536000, immutable\n/shots/*\n  Cache-Control: public, max-age=604800\n/*\n  Strict-Transport-Security: max-age=2592000\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
const missing=['home',...EFFECTS.map(e=>e.id)].filter(i=>!fs.existsSync(new URL(`public/shots/${i}.jpg`,import.meta.url)));
console.log(`${EFFECTS.length} effect pages built.`+(missing.length?` Missing pictures: ${missing.join(', ')}. Run: node shots.mjs ${missing.join(' ')}`:''));
