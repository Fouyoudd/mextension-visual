/* The card you pick grows into the demo on the next page, and shrinks back when you return.
   This runs in the <head>, so it is ready before the page is first drawn. */
(()=>{
 const idOf=u=>u&&(new URL(u).pathname.match(/\/effects\/([\w-]+)\//)||[])[1];
 const paused=()=>{try{return localStorage.getItem('mx-paused')==='1'}catch{return false}};
 const name=(id,vt)=>{const m=document.querySelector(`#${CSS.escape(id)} .media`);if(!m)return;const r=m.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;m.style.transform='';m.style.viewTransitionName='stage';vt.finished.catch(()=>{}).then(()=>{m.style.viewTransitionName=''})};
 addEventListener('pageswap',e=>{const v=e.viewTransition;if(!v)return;if(paused())return v.skipTransition();const id=idOf(e.activation?.entry?.url);if(id&&!document.getElementById('stage'))name(id,v)});
 addEventListener('pagereveal',e=>{const v=e.viewTransition;if(!v)return;if(paused())return v.skipTransition();v.ready.catch(()=>{});
  const from=idOf(self.navigation?.activation?.from?.url);
  if(from&&!document.getElementById('stage')){document.documentElement.dataset.go='out';const c=document.getElementById(from);if(c&&location.hash==='#'+from)c.scrollIntoView({block:'center',behavior:'instant'});if(c)name(from,v)}
  else document.documentElement.dataset.go='in'});
})();
