// Tells Bing and other IndexNow search engines which pages are new or changed.
// Run after the live site has been updated: node indexnow.mjs   (add --dry to only list the pages)
import fs from 'node:fs';
import {createHash} from 'node:crypto';

const HOST='mextension.shop',KEY='7a2583995657a47ed92269a617905cc3';
const memory=new URL('indexnow.json',import.meta.url),before=fs.existsSync(memory)?JSON.parse(fs.readFileSync(memory)):{};
const pages=[...fs.readFileSync(new URL('public/sitemap.xml',import.meta.url),'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
const now={};
for(const u of pages){
 // Ignore the version in file names, so a style change does not count as new content on every page
 const t=fs.readFileSync(new URL('public'+new URL(u).pathname+'index.html',import.meta.url),'utf8').replace(/(app\/\w+)\.\w{8}\./g,'$1.');
 now[u]=createHash('sha256').update(t).digest('hex').slice(0,12)}
const urlList=[...pages.filter(u=>now[u]!==before[u]),...Object.keys(before).filter(u=>!now[u])];   // changed or new, then removed
console.log(urlList.length?`${urlList.length} pages to report:\n${urlList.join('\n')}`:'Nothing changed.');
if(!urlList.length||process.argv.includes('--dry'))process.exit();

const key=await fetch(`https://${HOST}/${KEY}.txt`);
if((await key.text()).trim()!==KEY)throw Error('The key file is not live yet. Update the site first.');
const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify({host:HOST,key:KEY,keyLocation:`https://${HOST}/${KEY}.txt`,urlList})});
if(r.status!==200&&r.status!==202)throw Error(`IndexNow answered ${r.status}: ${await r.text()}`);
fs.writeFileSync(memory,JSON.stringify(now,null,1)+'\n');
console.log(`Reported. IndexNow answered ${r.status}.`);
