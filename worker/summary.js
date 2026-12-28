/* Once a day: one email to the owner about new people. No new people, no email. */
const TO='clydebusinessnarido@gmail.com',FROM={email:'updates@mextension.shop',name:'Mextension'},LIST='https://mextension.shop/admin',MOST=50;
const esc=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
export async function sendSummary(env){
 const db=env.DB,until=new Date().toISOString(),since=(await db.prepare("SELECT v FROM settings WHERE k='summary'").first())?.v||'';
 const {results}=await db.prepare("SELECT e.email,e.news,(SELECT group_concat(effect,', ') FROM downloads d WHERE d.email=e.email) AS effects FROM emails e WHERE e.first>? AND e.first<=? ORDER BY e.first").bind(since,until).all();
 if(!results.length)return 'nobody new';
 const n=results.length,title=n===1?'1 new person downloaded your effects':n+' new people downloaded your effects',few=results.slice(0,MOST),more=n>MOST?`and ${n-MOST} more`:'',news=results.filter(p=>p.news).length;
 const total=(await db.prepare('SELECT COUNT(*) AS n FROM emails').first()).n,sum=`${news} of them want${news===1?'s':''} news. Your list now has ${total} ${total===1?'person':'people'}.`;
 await env.MAIL.send({to:TO,from:FROM,subject:title,
  text:`${title}.\n${sum}\n\n${few.map(p=>`${p.email}\n  ${p.effects||''}${p.news?'\n  Wants news':''}`).join('\n\n')}${more?'\n\n'+more:''}\n\nSee everyone: ${LIST}\n`,
  html:`<div style="max-width:560px;margin:auto;padding:28px;background:#0c1450;color:#fff;border-radius:24px;font:16px/1.5 Arial,sans-serif"><h1 style="margin:0 0 8px;font-size:26px;line-height:1.2">${title}</h1><p style="margin:0 0 20px;color:#aeb6e4">${sum}</p>${few.map(p=>`<p style="margin:0;padding:12px 0;border-top:1px solid #26309c"><b style="color:#fff">${esc(p.email)}</b><br><span style="color:#aeb6e4">${esc(p.effects||'')}${p.news?'<br>Wants news':''}</span></p>`).join('')}${more?`<p style="color:#aeb6e4">${more}</p>`:''}<p style="margin:22px 0 0"><a href="${LIST}" style="display:inline-block;padding:13px 24px;border-radius:99px;background:#ff8f70;color:#140720;text-decoration:none;font-weight:bold">See everyone</a></p></div>`});
 /* Only now are these people counted as reported. If sending fails, they are in tomorrow's email. */
 await db.prepare("INSERT INTO settings(k,v) VALUES('summary',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(until).run();
 return 'sent'}
