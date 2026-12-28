/* The server part of mextension.shop. It only answers /api/email and /admin; every other address is a plain file.
   Nothing secret is written here. The admin password is stored in the database as a slow hash. */
import{sendSummary}from'./summary.js';
const EFFECTS=new Set(["Silk folds","Polar lights","Living map","Gravity well","Star warp","Mercury","Rainy window","Dot ocean","Ember current","Pool light","Shockwave","Burn through","Page curl","Melt down","Shattered glass","Signal loss","Turning columns","Whirlpool","Hyper zoom","Light smear","Ink smoke","Satin ribbon","Magnetic ring","Night torch","Welding sparks","Liquid invert","Photo trail","Tesla touch","Compass field","Sand picture","Water tank","Confetti cannon","Jelly body","Break and mend","Neon sign","Hold to launch","Send and check","Paper plane","Chunky key","Black hole"]);
const MIN=60,HOUR=60*MIN,ROUNDS=20000,LONG=12;
const now=()=>Math.floor(Date.now()/1000),bytes=t=>new TextEncoder().encode(t);
const hex=b=>[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('');
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const sha=async t=>hex(await crypto.subtle.digest('SHA-256',bytes(t)));
const same=(a,b)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
const slow=async(password,salt,rounds)=>hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes(salt),iterations:rounds},await crypto.subtle.importKey('raw',bytes(password),'PBKDF2',false,['deriveBits']),256));
const get=async(db,k)=>(await db.prepare('SELECT v FROM settings WHERE k=?').bind(k).first())?.v;
const put=(db,k,v)=>db.prepare('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k,v);

/* Counts tries per visitor. The address is stored only as a salted hash and is thrown away after the time window. */
async function tooMany(db,request,what,most,seconds){
 let salt=await get(db,'salt');if(!salt){await db.prepare("INSERT OR IGNORE INTO settings(k,v) VALUES('salt',?)").bind(random(16)).run();salt=await get(db,'salt')}
 const ip=request.headers.get('CF-Connecting-IP')||'local',net=ip.includes(':')?ip.split(':').slice(0,4).join(':'):ip,k=what+':'+(await sha(salt+net)).slice(0,24),t=now();
 const r=await db.prepare('INSERT INTO hits(k,n,ends) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN ends<?3 THEN 1 ELSE n+1 END,ends=CASE WHEN ends<?3 THEN ?2 ELSE ends END RETURNING n').bind(k,t+seconds,t).first();
 if(Math.random()<.05)await db.prepare('DELETE FROM hits WHERE ends<?').bind(t).run();
 return r.n>most}

/* ---------- Saving an email ---------- */
const reply=(status,o,more={})=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...more}});
const good=e=>e.length<=254&&/^[^\s@<>()[\]\\,;:"]{1,64}@([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(e)&&!/^\.|\.\.|\.@/.test(e);
const ours=(request,url)=>{const o=request.headers.get('Origin');return!!o&&o===url.origin};
async function saveEmail(request,url,db){
 if(request.method!=='POST')return reply(405,{error:'Use POST.'},{Allow:'POST'});
 if(!ours(request,url))return reply(403,{error:'Not allowed.'});
 if(!/^application\/json/i.test(request.headers.get('Content-Type')||''))return reply(415,{error:'Send JSON.'});
 const text=await request.text();if(text.length>1000)return reply(413,{error:'Too long.'});
 let d;try{d=JSON.parse(text)}catch{return reply(400,{error:'Send JSON.'})}
 const email=typeof d?.email==='string'?d.email.trim().toLowerCase():'';
 if(!good(email))return reply(400,{error:'That email is not valid.'});
 if(!EFFECTS.has(d.effect))return reply(400,{error:'Unknown effect.'});
 if(await tooMany(db,request,'email',30,10*MIN))return reply(429,{error:'Too many tries. Wait a few minutes.'},{'Retry-After':'600'});
 const t=new Date().toISOString();
 await db.batch([
  db.prepare('INSERT INTO emails(email,news,first,last) VALUES(?1,?2,?3,?3) ON CONFLICT(email) DO UPDATE SET last=?3,news=MAX(news,?2)').bind(email,d.news===true?1:0,t),
  db.prepare('INSERT OR IGNORE INTO downloads(email,effect,first) VALUES(?,?,?)').bind(email,d.effect,t)]);
 return reply(200,{ok:true})}

/* ---------- The private page ---------- */
const esc=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const SAFE={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const page=(title,body,status=200,more={})=>new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Mextension</title><link rel="icon" href="/icon.svg"><style>
*{box-sizing:border-box}body{margin:0;padding:clamp(16px,4vw,56px);background:#000;color:#fff;font:17px/1.5 Figtree,system-ui,sans-serif}main{max-width:1000px;margin:auto}main.small{max-width:460px;margin-top:8vh;padding:clamp(24px,5vw,40px);border-radius:36px;background:#0c1450}
h1{margin:0 0 8px;font-size:clamp(30px,5vw,46px);line-height:1.05;letter-spacing:-.035em}p{margin:0 0 20px;color:#aeb6e4}form{display:grid;gap:14px}label{display:grid;gap:8px;font-weight:600}
input{font:16px system-ui;color:#fff;min-height:52px;padding:0 22px;border:0;border-radius:99px;background:#000;width:100%}button,.btn{font:600 16px/1.2 system-ui;min-height:48px;padding:0 24px;border:0;border-radius:99px;background:#ff8f70;color:#140720;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}.dim{background:#151f70;color:#fff}
:focus-visible{outline:3px solid #ff8f70;outline-offset:3px}.bad{color:#ff8f70;font-weight:600}.row{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0}.row form{display:block}ul{list-style:none;margin:0;padding:0}li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 20px;padding:16px 0;border-top:1px solid #26309c;overflow-wrap:anywhere}li b{font-size:18px}small{color:#aeb6e4;font-size:15px}details{grid-row:1/3;grid-column:2;text-align:right}summary{cursor:pointer;color:#aeb6e4;min-height:44px;list-style:none}
</style></head><body>${body}</body></html>`,{status,headers:{'Content-Type':'text/html; charset=utf-8',...SAFE,...more}});
const small=(h,p,rest)=>`<main class="small"><h1>${h}</h1>${p?`<p>${p}</p>`:''}${rest}</main>`;
const go=(to,more={})=>new Response(null,{status:303,headers:{Location:to,...SAFE,...more}});
const COOKIE='__Host-mx-admin';
const loginPage=(bad='',status=200,more)=>page('Sign in',small('Your emails','',`${bad?`<p class="bad" role="alert">${bad}</p>`:''}<form method="post" action="/admin/login"><label>Password<input type="password" name="password" autocomplete="current-password" required autofocus></label><button>Sign in</button></form>`),status,more);
const setupPage=(code,bad='',status=200)=>page('Set your password',small('Set your password',`Choose at least ${LONG} characters. A short sentence works well. Nobody else can see it, so keep it somewhere safe.`,`${bad?`<p class="bad" role="alert">${bad}</p>`:''}<form method="post" action="/admin/setup"><input type="hidden" name="code" value="${esc(code)}"><label>New password<input type="password" name="password" minlength="${LONG}" maxlength="200" autocomplete="new-password" required autofocus></label><label>Type it again<input type="password" name="again" minlength="${LONG}" maxlength="200" autocomplete="new-password" required></label><button>Save password</button></form>`),status);
const session=async(db,request)=>{const m=(request.headers.get('Cookie')||'').match(new RegExp('(?:^|;\\s*)'+COOKIE+'=([a-f0-9]{64})'));if(!m)return null;const id=await sha(m[1]);return(await db.prepare('SELECT id FROM sessions WHERE id=? AND ends>?').bind(id,now()).first())?id:null};
async function signIn(db){const token=random(32);await db.batch([db.prepare('DELETE FROM sessions WHERE ends<?').bind(now()),db.prepare('INSERT INTO sessions(id,ends) VALUES(?,?)').bind(await sha(token),now()+12*HOUR)]);return go('/admin',{'Set-Cookie':`${COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${12*HOUR}`})}
const PEOPLE="SELECT e.email,e.news,e.first,e.last,(SELECT group_concat(effect,'; ') FROM (SELECT effect FROM downloads d WHERE d.email=e.email ORDER BY d.first)) AS effects FROM emails e ORDER BY e.last DESC";
async function admin(request,url,db){
 const path=url.pathname.replace(/\/$/,''),post=request.method==='POST';
 if(!post&&request.method!=='GET')return new Response('Not allowed',{status:405,headers:{Allow:'GET, POST',...SAFE}});
 if(post&&!ours(request,url))return new Response('Not allowed',{status:403,headers:SAFE});
 let form=null;if(post){if(+(request.headers.get('Content-Length')||0)>5000)return new Response('Too long',{status:413,headers:SAFE});try{form=await request.formData()}catch{return new Response('Bad request',{status:400,headers:SAFE})}}
 const field=n=>{const v=form?.get(n);return typeof v==='string'?v:''};

 if(path==='/admin/setup'){   /* Works once, with a one-time code */
  const code=post?field('code'):url.searchParams.get('code')||'';
  if(await tooMany(db,request,'setup',20,15*MIN))return page('Wait',small('Too many tries','Wait 15 minutes and try again.',''),429);
  const saved=((await get(db,'setup'))||'').split('|'),okay=/^[a-f0-9]{32,64}$/.test(code)&&saved.length===2&&+saved[1]>now()&&same(await sha(code),saved[0]);
  if(!okay)return page('Link not valid',small('This link does not work','It was already used or is too old. Ask for a new one.','<a class="btn" href="/admin">Sign in instead</a>'),403);
  if(!post)return setupPage(code);
  const p=field('password');
  if(p.length<LONG||p.length>200)return setupPage(code,`Use at least ${LONG} characters.`,400);
  if(p!==field('again'))return setupPage(code,'The two passwords are not the same.',400);
  if(!(await db.prepare("DELETE FROM settings WHERE k='setup' AND v=? RETURNING k").bind(saved.join('|')).first()))return page('Link not valid',small('This link does not work','It was already used.',''),403);
  const salt=random(16);await db.batch([put(db,'password',`${ROUNDS}|${salt}|${await slow(p,salt,ROUNDS)}`),db.prepare('DELETE FROM sessions')]);
  return signIn(db)}

 if(path==='/admin/login'&&post){
  if(await tooMany(db,request,'login',8,15*MIN))return loginPage('Too many tries. Wait 15 minutes.',429);
  const saved=((await get(db,'password'))||'').split('|'),p=field('password').slice(0,200);
  const okay=saved.length===3&&same(await slow(p,saved[1],+saved[0]),saved[2]);
  return okay?signIn(db):loginPage('That password is not right.',401)}

 const id=await session(db,request);
 if(!id)return path==='/admin'&&!post?loginPage():go('/admin');
 if(path==='/admin/logout'&&post){await db.prepare('DELETE FROM sessions WHERE id=?').bind(id).run();return go('/admin',{'Set-Cookie':`${COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0`})}
 if(path==='/admin/delete'&&post){const e=field('email');await db.batch([db.prepare('DELETE FROM downloads WHERE email=?').bind(e),db.prepare('DELETE FROM emails WHERE email=?').bind(e)]);return go('/admin')}
 if(path==='/admin/emails.csv'&&!post){
  const {results}=await db.prepare(PEOPLE).all(),c=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
  const csv='\ufeff'+[['Email','Wants news','Effects','First download','Last download'],...results.map(p=>[p.email,p.news?'yes':'no',p.effects,p.first,p.last])].map(r=>r.map(c).join(',')).join('\r\n')+'\r\n';
  return new Response(csv,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="mextension-emails-${new Date().toISOString().slice(0,10)}.csv"`,...SAFE}})}
 if(path!=='/admin'||post)return go('/admin');
 const total=await db.prepare('SELECT COUNT(*) AS n,COALESCE(SUM(news),0) AS news FROM emails').first(),{results}=await db.prepare(PEOPLE+' LIMIT 500').all(),day=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Manila'});
 return page('Your emails',`<main><h1>Your emails</h1><p>${total.n===1?'1 person has':total.n+' people have'} downloaded files. ${total.news} want${total.news===1?'s':''} news.${total.n>500?' The newest 500 are shown. The CSV has all of them.':''}</p>
<div class="row"><a class="btn" href="/admin/emails.csv">Download CSV</a><form method="post" action="/admin/logout"><button class="dim">Sign out</button></form></div>
<ul>${results.map(p=>`<li><b>${esc(p.email)}</b><small>${esc(p.effects||'')}<br>${p.news?'Wants news. ':''}First ${day(p.first)}, last ${day(p.last)}</small><details><summary>Delete</summary><form method="post" action="/admin/delete"><input type="hidden" name="email" value="${esc(p.email)}"><button class="dim">Yes, delete</button></form></details></li>`).join('')||'<li><small>Nobody yet. New emails appear here right after a download.</small></li>'}</ul></main>`)}

export default{
 scheduled(event,env,ctx){ctx.waitUntil(sendSummary(env))},
 async fetch(request,env){
 const url=new URL(request.url),api=url.pathname==='/api/email',private_=url.pathname==='/admin'||url.pathname.startsWith('/admin/');
 if(!api&&!private_)return url.pathname.startsWith('/api/')?reply(404,{error:'Not found.'}):env.ASSETS.fetch(request);
 try{return api?await saveEmail(request,url,env.DB):await admin(request,url,env.DB)}
 catch(e){console.error(e);return api?reply(500,{error:'Something went wrong.'}):page('Problem',small('Something went wrong','Try again in a minute.',''),500)}}};
