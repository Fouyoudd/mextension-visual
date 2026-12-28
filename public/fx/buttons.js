const BTN=(n,t)=>`<button class="${n}">${t}</button>`;
/* --s scales the whole button */
const btnCss=(name,o,look='',extra='')=>`.${name} {
  --color: ${o.color};
  --speed: ${o.speed};
  --s: ${o.size};
  position: relative;
  border: 0;
  padding: calc(24px * var(--s)) calc(46px * var(--s));
  border-radius: calc(16px * var(--s));
  font: 700 calc(26px * var(--s))/1.2 system-ui, sans-serif;
  letter-spacing: -.02em;
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
${look}}
.${name}:focus-visible { outline: 3px solid #fff; outline-offset: 6px; }${extra}`;
add('Buttons',[
{id:'water-tank',name:'Water tank',color:'#ff8a66',level:'Advanced',desc:'Hover and it fills with sloshing water. Press to splash it to the brim.',look:'a dark glass-like button that fills with liquid in the main color on hover; the surface is a real wave simulation that ripples where the pointer moves, a press makes a big splash with drops, and the label switches to dark where the water covers it',
play:"const r=document.querySelector('button').getBoundingClientRect();const X=x=>(r.left+r.width*x)/innerWidth;sweep(3400,p=>p<.12?[.05,.1]:p<.85?[X(.5+.42*Math.sin(p*16)),.5]:[.05,.1]);setTimeout(()=>tap(X(.6),.5),1900)",every:4300,
html:BTN('water-tank','Fill me up'),css:o=>btnCss('water-tank',o,`  overflow: hidden;
  color: transparent;
  background: #101c78;
  box-shadow: inset 0 0 0 2px #3a4be0;
`,`
.water-tank canvas { position: absolute; inset: 0; width: 100%; height: 100%; }`),
js:`document.querySelectorAll('.water-tank').forEach(btn => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(btn);
  const color = css.getPropertyValue('--color').trim(), speed = +css.getPropertyValue('--speed');
  const label = btn.textContent, W = btn.offsetWidth, H = btn.offsetHeight, N = 64;
  const canvas = btn.appendChild(document.createElement('canvas')), ctx = canvas.getContext('2d');
  const sharp = Math.min(devicePixelRatio, 2);
  canvas.width = W * sharp;
  canvas.height = H * sharp;
  ctx.scale(sharp, sharp);
  ctx.font = css.font;
  ctx.letterSpacing = css.letterSpacing;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const up = new Float32Array(N), v = new Float32Array(N);   // height and speed of each strip of water
  let drops = [], level = 0, goal = 0, over = false, full = 0, running = false, last = 0, time = 0;
  const poke = (x, force) => {
    const c = x / W * N;
    for (let n = 0; n < N; n++) v[n] += force * Math.exp(-((n - c) ** 2) / 12);
  };
  function frame(ms) {
    const dt = Math.min(.03, (ms - last) / 1000) * speed;
    last = ms;
    time += dt;
    full = Math.max(0, full - dt);
    goal = full ? 1.2 : over ? .6 : 0;
    level += (goal - level) * (1 - Math.exp(-dt * (calm ? 60 : 3.4)));
    for (let k = 0; k < 3; k++) {
      for (let n = 0; n < N; n++) {
        const l = up[Math.max(0, n - 1)], r = up[Math.min(N - 1, n + 1)];
        v[n] += ((l + r - 2 * up[n]) * 950 - up[n] * 16 - v[n] * 1.6) * dt / 3;
      }
      for (let n = 0; n < N; n++) up[n] += v[n] * dt / 3;
    }
    const top = x => H * (1 - level) - up[Math.min(N - 1, Math.max(0, Math.round(x / W * N)))] - Math.sin(x * .035 + time * 4) * 2.4 * Math.min(1, level * 4);
    const water = shift => {
      ctx.beginPath();
      ctx.moveTo(0, H + 9);
      for (let x = 0; x <= W; x += 3) ctx.lineTo(x, top(x + shift) - (shift ? 5 : 0));
      ctx.lineTo(W, H + 9);
      ctx.closePath();
    };
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, W / 2, H / 2 + 1);
    if (level > .005) {
      ctx.globalAlpha = .35;
      ctx.fillStyle = color;
      water(38);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.save();
      water(0);
      ctx.clip();
      ctx.fillRect(0, -9, W, H + 18);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgb(255 255 255 / .28)');
      g.addColorStop(1, 'rgb(90 0 40 / .3)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#12062a';
      ctx.fillText(label, W / 2, H / 2 + 1);
      ctx.restore();
    }
    ctx.fillStyle = color;
    drops = drops.filter(d => {
      d.vy += 900 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, 7);
      ctx.fill();
      if (d.vy > 0 && d.y > top(d.x)) { poke(d.x, -d.r * 9); return false; }
      return d.y < H + 20;
    });
    running = over || full > 0 || level > .004 || drops.length > 0;
    if (running) requestAnimationFrame(frame);
  }
  const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  let px = 0;
  const at = e => (e.clientX - btn.getBoundingClientRect().left);
  btn.addEventListener('pointerover', e => { if (!over) { over = true; px = at(e); poke(px, 90); wake(); } });
  btn.addEventListener('pointermove', e => { const x = at(e); poke(x, Math.min(60, Math.abs(x - px)) * 4); px = x; });
  btn.addEventListener('pointerout', () => over = false);
  btn.addEventListener('click', e => {
    const x = e.detail ? at(e) : W / 2;
    full = 1.3;
    poke(x, -420);
    if (!calm) for (let n = 0; n < 16; n++) drops.push({ x, y: Math.min(H - 6, H * (1 - level)), vx: (Math.random() - .5) * 330, vy: -120 - Math.random() * 260, r: 1.5 + Math.random() * 3.5 });
    wake();
  });
  last = performance.now();
  frame(last);
});`},
{id:'confetti-cannon',name:'Confetti cannon',color:'#ff8a66',desc:'A proper blast of paper that spins, flutters and drifts down over the whole page.',look:'pressing squashes the button, then two cannons at its corners blast about 160 paper pieces across the page; each piece flips in 3D with a light and dark side, slows with air drag, sways and flutters down; ribbons curl among them',
play:'tap(.5,.5)',every:3600,html:BTN('confetti-cannon','We did it'),css:o=>btnCss('confetti-cannon',o,`  color: #12062a;
  background: var(--color);
  box-shadow: 0 calc(8px * var(--s)) 0 color-mix(in srgb, var(--color) 55%, #1a0030);
  transition: transform .35s cubic-bezier(.2, 2.4, .4, 1), box-shadow .2s;
`,`
.confetti-cannon.down {
  transform: translateY(calc(7px * var(--s))) scale(1.04, .93);
  box-shadow: 0 1px 0 color-mix(in srgb, var(--color) 55%, #1a0030);
  transition-duration: .06s;
}`),
js:`document.querySelectorAll('.confetti-cannon').forEach(btn => {
  const css = getComputedStyle(btn);
  const inks = [css.getPropertyValue('--color').trim(), '#ffffff', '#3d55ff', '#9db0ff', '#ffd166'];
  const speed = +css.getPropertyValue('--speed'), size = +css.getPropertyValue('--s');
  let canvas, ctx, bits = [], last = 0;

  function fire() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const sharp = Math.min(devicePixelRatio, 2);
    if (!canvas) {
      canvas = document.body.appendChild(document.createElement('canvas'));
      canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999';
      ctx = canvas.getContext('2d');
      canvas.width = innerWidth * sharp;
      canvas.height = innerHeight * sharp;
      ctx.scale(sharp, sharp);
      last = performance.now();
      requestAnimationFrame(frame);
    }
    const r = btn.getBoundingClientRect(), blast = Math.min(1.25, Math.max(.62, innerHeight / 760));
    for (let n = 0; n < 160; n++) {
      const side = n % 2 ? 1 : -1, a = -Math.PI / 2 + side * (.12 + Math.random() * .62), v = (520 + Math.random() * 1150) * blast;
      bits.push({
        x: r.left + r.width * (.5 + side * .42), y: r.top + 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        w: (6 + Math.random() * 7) * size, h: (9 + Math.random() * 9) * size, ink: inks[n % inks.length], ribbon: n % 9 === 0,
        a: Math.random() * 7, va: (Math.random() - .5) * 9, flip: Math.random() * 7, vf: 5 + Math.random() * 11, sway: Math.random() * 7
      });
    }
  }
  function frame(ms) {
    const dt = Math.min(.03, (ms - last) / 1000) * speed;
    last = ms;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    bits = bits.filter(b => {
      const drag = Math.exp(-dt * 2.3);
      b.vx *= drag;
      b.vy = b.vy * drag + 560 * dt;
      b.sway += dt * 3.4;
      b.x += (b.vx + Math.sin(b.sway) * 46) * dt;
      b.y += b.vy * dt;
      b.a += b.va * dt;
      b.flip += b.vf * dt;
      const turn = Math.cos(b.flip);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.a + Math.sin(b.sway) * .4);
      if (b.ribbon) {
        ctx.strokeStyle = b.ink;
        ctx.lineWidth = 3 * size;
        ctx.beginPath();
        for (let k = 0; k < 14; k++) ctx.lineTo(Math.sin(k * .9 + b.flip) * 5 * size, k * 3 * size);
        ctx.stroke();
      } else {
        ctx.scale(1, turn);
        ctx.fillStyle = b.ink;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.fillStyle = turn > 0 ? 'rgb(255 255 255 / ' + turn * .28 + ')' : 'rgb(0 0 30 / ' + -turn * .42 + ')';
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      }
      ctx.restore();
      return b.y < innerHeight + 60;
    });
    if (bits.length) requestAnimationFrame(frame);
    else { canvas.remove(); canvas = null; }
  }
  btn.addEventListener('pointerdown', () => btn.classList.add('down'));
  for (const t of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(t, () => btn.classList.remove('down'));
  btn.addEventListener('click', fire);
});`},
{id:'jelly-body',name:'Jelly body',color:'#ff8a66',level:'Advanced',desc:'It is made of jelly. Poke an edge and it dents, wobbles and springs back.',look:'a button with a soft body: its outline is 48 connected springs, so the edge dents inward where the pointer pushes, bulges elsewhere, and jiggles back with a decaying wobble; a press squashes the whole shape; it has a glossy highlight that follows the outline',
play:"const r=document.querySelector('button').getBoundingClientRect(),cx=(r.left+r.width/2)/innerWidth,cy=(r.top+r.height/2)/innerHeight,w=r.width/innerWidth,h=r.height/innerHeight;sweep(1500,p=>[cx+w*(-.75+1.5*p),cy+h*(.95-1.3*Math.sin(p*3.14))]);setTimeout(()=>tap(cx+w*.2,cy),1900)",every:3900,
html:BTN('jelly-body','Poke me'),css:o=>btnCss('jelly-body',o,`  color: #12062a;
  background: none;
`,`
.jelly-body svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.jelly-body span { position: relative; display: inline-block; pointer-events: none; }`),
js:`document.querySelectorAll('.jelly-body').forEach((btn, id) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { btn.style.background = 'var(--color)'; return; }
  const css = getComputedStyle(btn), speed = +css.getPropertyValue('--speed');
  const W = btn.offsetWidth, H = btn.offsetHeight, R = Math.min(H / 2, 30 * css.getPropertyValue('--s')), N = 48;
  btn.innerHTML = '<svg aria-hidden="true"><defs><linearGradient id="jelly-' + id + '" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#300030" stop-opacity=".28"/></linearGradient></defs>' +
    '<path fill="var(--color)"/><path fill="url(#jelly-' + id + ')"/><path fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-linecap="round"/></svg><span>' + btn.innerHTML + '</span>';
  const [body, gloss, shine] = btn.querySelectorAll('path'), label = btn.querySelector('span');

  // Points spread evenly around a rounded rectangle
  const points = [], sx = W - 2 * R, sy = H - 2 * R, arc = Math.PI / 2 * R, all = 2 * (sx + sy) + 4 * arc;
  for (let n = 0; n < N; n++) {
    let d = n / N * all, x, y;
    const corner = (cx, cy, a) => { x = cx + Math.cos(a) * R; y = cy + Math.sin(a) * R; };
    if (d < sx) { x = R + d; y = 0; }
    else if ((d -= sx) < arc) corner(W - R, R, d / R - Math.PI / 2);
    else if ((d -= arc) < sy) { x = W; y = R + d; }
    else if ((d -= sy) < arc) corner(W - R, H - R, d / R);
    else if ((d -= arc) < sx) { x = W - R - d; y = H; }
    else if ((d -= sx) < arc) corner(R, H - R, d / R + Math.PI / 2);
    else if ((d -= arc) < sy) { x = 0; y = H - R - d; }
    else corner(R, R, (d - sy) / R + Math.PI);
    points.push({ hx: x, hy: y, x, y, vx: 0, vy: 0 });
  }
  const outline = (from = 0, to = N, close = true) => {
    const p = n => points[(n + N) % N];
    let d = 'M' + p(from).x + ' ' + p(from).y;
    for (let n = from; n < to; n++) {   // a smooth curve through every point
      const a = p(n - 1), b = p(n), c = p(n + 1), e = p(n + 2);
      d += 'C' + [b.x + (c.x - a.x) / 6, b.y + (c.y - a.y) / 6, c.x - (e.x - b.x) / 6, c.y - (e.y - b.y) / 6, c.x, c.y].map(v => v.toFixed(1));
    }
    return close ? d + 'Z' : d;
  };
  let mx = -999, my = -999, running = false, last = 0, quiet = 0;
  const reach = H * .52;
  function frame(ms) {
    const dt = Math.min(.025, (ms - last) / 1000) * speed;
    last = ms;
    let moving = 0, ox = 0, oy = 0;
    for (let k = 0; k < 2; k++) points.forEach((p, n) => {
      const a = points[(n + N - 1) % N], b = points[(n + 1) % N], h = dt / 2;
      const px = (a.x - a.hx + b.x - b.hx) / 2 - (p.x - p.hx), py = (a.y - a.hy + b.y - b.hy) / 2 - (p.y - p.hy);
      p.vx += ((p.hx - p.x) * 210 + px * 900 - p.vx * 5.2) * h;
      p.vy += ((p.hy - p.y) * 210 + py * 900 - p.vy * 5.2) * h;
      const dx = p.hx - mx, dy = p.hy - my, d = Math.hypot(dx, dy);
      if (d < reach) {   // push the edge toward the middle, away from the finger
        const f = (1 - d / reach) * 5200;
        p.vx += (W / 2 - p.hx) / W * 2 * f * h;
        p.vy += (H / 2 - p.hy) / H * 2 * f * h;
      }
    });
    for (const p of points) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      moving += Math.abs(p.vx) + Math.abs(p.vy);
      ox += (p.x - p.hx) / N;
      oy += (p.y - p.hy) / N;
    }
    const path = outline();
    body.setAttribute('d', path);
    gloss.setAttribute('d', path);
    shine.setAttribute('d', outline(1, Math.round(sx / all * N * .42), false));
    shine.style.transform = 'translate(4px, 9px)';
    label.style.transform = 'translate(' + ox * 1.6 + 'px,' + oy * 1.6 + 'px)';
    quiet = moving < 8 ? quiet + 1 : 0;
    running = quiet < 20;
    if (running) requestAnimationFrame(frame);
  }
  const wake = () => { quiet = 0; if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  addEventListener('pointermove', e => {
    const r = btn.getBoundingClientRect();
    mx = e.clientX - r.left;
    my = e.clientY - r.top;
    if (mx > -reach && my > -reach && mx < W + reach && my < H + reach) wake();
  });
  btn.addEventListener('click', () => {   // squash the whole body
    for (const p of points) {
      p.vx += (p.hx - W / 2) * 5.5;
      p.vy -= (p.hy - H / 2) * 15;
    }
    wake();
  });
  addEventListener('pointerup', e => { if (e.pointerType === 'touch') mx = my = -999; });
  last = performance.now();
  frame(last);
});`},
{id:'break-and-mend',name:'Break and mend',color:'#ff8a66',desc:'Press and it smashes into shards, hangs in the air, then time runs backwards.',look:'pressing smashes the button into about 28 sharp triangular shards from the press point; they fly outward spinning in 3D, slow almost to a stop as if in slow motion, then rush back in reverse and lock together with a white flash along the cracks',
play:"const r=document.querySelector('button').getBoundingClientRect();tap((r.left+r.width*(.25+.5*Math.random()))/innerWidth,.5)",every:3300,
html:BTN('break-and-mend','Handle with care'),css:o=>btnCss('break-and-mend',o,`  color: #12062a;
  background: linear-gradient(170deg, color-mix(in srgb, var(--color) 70%, #fff), var(--color) 55%);
`,`
.break-and-mend.broken { color: transparent; background: none; }
.break-and-mend i {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border-radius: inherit;
  font-style: normal;
  white-space: nowrap;
  color: #12062a;
  background: linear-gradient(170deg, color-mix(in srgb, var(--color) 70%, #fff), var(--color) 55%);
  pointer-events: none;
  will-change: transform;
}`),
js:`document.querySelectorAll('.break-and-mend').forEach(btn => {
  const css = getComputedStyle(btn);
  btn.addEventListener('click', async e => {
    if (btn.classList.contains('broken') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const W = btn.offsetWidth, H = btn.offsetHeight, b = btn.getBoundingClientRect();
    const cx = e.detail ? e.clientX - b.left : W / 2, cy = e.detail ? e.clientY - b.top : H / 2;
    const time = 2100 / css.getPropertyValue('--speed'), text = btn.textContent;

    // Points along the border, joined to a crooked ring around the press
    const edge = [], wobble = () => (Math.random() - .5) * .6, SIDES = 14;
    for (let n = 0; n < SIDES; n++) {
      let d = (n + wobble() * .7 + SIDES) % SIDES / SIDES * 2 * (W + H);
      if (d < W) edge.push([d, 0]);
      else if ((d -= W) < H) edge.push([W, d]);
      else if ((d -= H) < W) edge.push([W - d, H]);
      else edge.push([0, H - (d - W)]);
    }
    const ring = edge.map(([x, y]) => { const k = .32 + Math.random() * .3; return [cx + (x - cx) * k, cy + (y - cy) * k]; });
    const shards = [];
    edge.forEach((p, n) => {
      const m = (n + 1) % SIDES, q = edge[m], corner = [[0, 0], [W, 0], [W, H], [0, H]].find(([x, y]) => (p[0] === x && q[1] === y || p[1] === y && q[0] === x) && p[0] !== q[0] && p[1] !== q[1]);
      shards.push([[cx, cy], ring[n], ring[m]], corner ? [ring[n], p, corner, q, ring[m]] : [ring[n], p, q, ring[m]]);
    });
    const parts = shards.map(pts => {
      const el = btn.appendChild(document.createElement('i'));
      el.textContent = text;
      el.style.clipPath = 'polygon(' + pts.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px') + ')';
      const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      el.style.transformOrigin = mx + 'px ' + my + 'px';
      return { el, dx: mx - cx, dy: my - cy };
    });
    btn.classList.add('broken');
    await Promise.all(parts.map(({ el, dx, dy }) => {
      const r = () => Math.random() - .5, far = .42 + Math.random() * .4;
      const spin = 'rotate3d(' + r() + ',' + r() + ',' + r() + ',', a = 130 + Math.random() * 260;
      const at = (k, t) => 'perspective(700px) translate3d(' + dx * k * far + 'px,' + (dy * k * far * 4.2) + 'px,' + k * 160 * far + 'px) ' + spin + a * t + 'deg)';
      return el.animate([
        { transform: at(0, 0), easing: 'cubic-bezier(.05, .9, .3, 1)' },
        { transform: at(1, .85), offset: .4, easing: 'linear' },
        { transform: at(1.08, 1), offset: .62, easing: 'cubic-bezier(.75, 0, .9, .4)' },
        { transform: at(0, 0) }
      ], { duration: time, fill: 'both' }).finished;
    }));
    parts.forEach(p => p.el.remove());
    btn.classList.remove('broken');
    btn.animate([{ filter: 'brightness(2.4)', transform: 'scale(1.07)' }, { filter: 'none', transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, 1.8, .4, 1)' });
  });
});`},
{id:'neon-sign',name:'Neon sign',color:'#ff5d5d',desc:'A dead neon tube that stutters to life when you hover, and shorts out when you press.',look:'an unlit neon sign: dark glass tubes form the border and the outlined label; on hover it flickers irregularly then glows steadily in the main color with a white-hot core, light spilling on the wall and a faint hum flicker; pressing makes it short out with sparks before it restarts',
play:"const r=document.querySelector('button').getBoundingClientRect();sweep(3300,p=>p>.06&&p<.88?[.5+.03*Math.sin(p*20),.5]:[.04,.06]);setTimeout(()=>tap(.5,.5),2100)",every:4300,
html:BTN('neon-sign','Open late'),css:o=>btnCss('neon-sign',o,`  color: #2a2f52;
  background: none;
  font-size: calc(38px * var(--s));
  font-weight: 600;
  letter-spacing: .01em;
  border: calc(4px * var(--s)) solid #23284a;
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px #3a4170;
  text-shadow: 0 1px 0 #4a5288;
`,`
.neon-sign::before {   /* light on the wall behind */
  content: "";
  position: absolute;
  inset: -120% -45%;
  background: radial-gradient(closest-side, var(--color), transparent);
  opacity: 0;
  z-index: -1;
  pointer-events: none;
}
.neon-sign.lit {
  color: #fff3ee;
  border-color: #fff3ee;
  text-shadow: 0 0 3px #fff, 0 0 9px var(--color), 0 0 20px var(--color), 0 0 46px var(--color);
  box-shadow: 0 0 5px #fff, 0 0 13px var(--color), 0 0 34px var(--color), inset 0 0 5px #fff, inset 0 0 13px var(--color), inset 0 0 30px color-mix(in srgb, var(--color) 60%, transparent);
}
.neon-sign.lit::before { opacity: .34; }
.neon-sign i {
  position: absolute;
  width: 3px;
  height: 3px;
  border-radius: 9px;
  background: #fff;
  box-shadow: 0 0 8px 2px var(--color);
  pointer-events: none;
}`),
js:`document.querySelectorAll('.neon-sign').forEach(btn => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const speed = +getComputedStyle(btn).getPropertyValue('--speed');
  let run = 0, over = false;
  const wait = ms => new Promise(r => setTimeout(r, ms / speed));
  const lit = on => btn.classList.toggle('lit', on);

  async function start() {
    const me = ++run;
    if (calm) { lit(true); return; }
    // Short uneven flashes, then it catches
    for (const [on, off] of [[40, 190], [30, 70], [90, 240], [40, 40], [60, 90], [180, 50]]) {
      lit(true);
      await wait(on + Math.random() * 40);
      if (me !== run) return;
      lit(false);
      await wait(off + Math.random() * 60);
      if (me !== run) return;
    }
    lit(true);
    while (me === run) {   // an old tube never stays perfectly steady
      await wait(900 + Math.random() * 2600);
      if (me !== run) return;
      lit(false);
      await wait(45);
      if (me === run) lit(true);
    }
  }
  const stop = () => { run++; lit(false); };
  btn.addEventListener('pointerover', () => { if (!over) { over = true; start(); } });
  btn.addEventListener('pointerout', () => { over = false; stop(); });
  btn.addEventListener('focus', () => { if (!over && btn.matches(':focus-visible')) start(); });
  btn.addEventListener('blur', stop);
  btn.addEventListener('click', async e => {
    if (calm) return;
    const b = btn.getBoundingClientRect(), x = e.detail ? e.clientX - b.left : b.width / 2, y = e.detail ? e.clientY - b.top : b.height / 2;
    const me = ++run;
    lit(true);
    for (let n = 0; n < 22; n++) {
      const s = btn.appendChild(document.createElement('i')), a = Math.random() * 6.283, d = 30 + Math.random() * 130;
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.animate([
        { transform: 'none', opacity: 1 },
        { transform: 'translate(' + Math.cos(a) * d + 'px,' + (Math.sin(a) * d - 20) + 'px)', opacity: 1, offset: .5, easing: 'ease-in' },
        { transform: 'translate(' + Math.cos(a) * d * 1.4 + 'px,' + (Math.sin(a) * d + 110) + 'px) scale(.2)', opacity: 0 }
      ], { duration: 500 + Math.random() * 500, easing: 'ease-out' }).onfinish = () => s.remove();
    }
    await wait(60);
    lit(false);
    await wait(650);
    if (me === run) over ? start() : stop();
  });
});`},
{id:'hold-to-launch',name:'Hold to launch',color:'#ff8a66',desc:'Hold it down. Energy runs round the edge, it shakes harder, then it goes off.',look:'the visitor must hold the button: a bright line in the main color runs around the border while the button shrinks and shakes harder and particles are pulled in; when the line closes it explodes in a flash with two shock rings and the label changes to a success word; letting go early drains the line back',
play:'send("pointermove",.5,.5);send("pointerdown",.5,.5);setTimeout(()=>send("pointerup",.5,.5),1700)',every:4400,
html:'<button class="hold-to-launch" data-done="Launched">Hold to launch</button>',css:o=>btnCss('hold-to-launch',o,`  color: #fff;
  background: #121e80;
  touch-action: none;
`,`
.hold-to-launch svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.hold-to-launch rect { fill: none; stroke-linecap: round; }
.hold-to-launch .track { stroke: #3a4be0; stroke-width: 3; }
.hold-to-launch .line { stroke: var(--color); stroke-width: 5; filter: drop-shadow(0 0 6px var(--color)); }
.hold-to-launch i { position: absolute; pointer-events: none; border-radius: 99px; }
.hold-to-launch .bit { left: 50%; top: 50%; width: 5px; height: 5px; background: var(--color); }
.hold-to-launch .wave { inset: 0; border-radius: inherit; border: 4px solid var(--color); }
.hold-to-launch.done { color: #12062a; background: var(--color); }`),
js:`document.querySelectorAll('.hold-to-launch').forEach(btn => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(btn);
  const speed = +css.getPropertyValue('--speed'), radius = parseFloat(css.borderRadius);
  const label = btn.firstChild, text = label.textContent;
  btn.insertAdjacentHTML('beforeend', '<svg aria-hidden="true"><rect class="track" width="100%" height="100%" rx="' + radius + '"/><rect class="line" pathLength="100" stroke-dasharray="0 200" width="100%" height="100%" rx="' + radius + '"/></svg>');
  const line = btn.querySelector('.line');
  let charge = 0, held = false, done = false, running = false, last = 0;
  btn.style.minWidth = btn.offsetWidth + 'px';

  const bit = (from, to, time) => {
    const s = btn.appendChild(document.createElement('i')), a = Math.random() * 6.283;
    const at = d => 'translate(' + Math.cos(a) * d * 1.5 + 'px,' + Math.sin(a) * d + 'px)';
    s.className = 'bit';
    s.animate([{ transform: at(from) + ' scale(' + (from > to ? .2 : 1.8) + ')', opacity: from > to ? 0 : 1 }, { transform: at(to) + ' scale(' + (from > to ? 1.3 : 0) + ')', opacity: 1 }],
      { duration: time, easing: from > to ? 'ease-in' : 'cubic-bezier(.1, .8, .3, 1)' }).onfinish = () => s.remove();
  };
  function launch() {
    done = true;
    btn.classList.add('done');
    label.textContent = btn.dataset.done;
    btn.dispatchEvent(new CustomEvent('launch', { bubbles: true }));   // listen for this to run your own code
    if (!calm) {
      btn.animate([{ transform: 'scale(.86)', filter: 'brightness(3)' }, { transform: 'scale(1.16)', filter: 'brightness(1.5)', offset: .25 }, { transform: 'none', filter: 'none' }], { duration: 650, easing: 'cubic-bezier(.2, 1.5, .4, 1)' });
      for (const delay of [0, 130]) {
        const w = btn.appendChild(document.createElement('i'));
        w.className = 'wave';
        w.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(1.9, 3.1)', opacity: 0 }], { duration: 750, delay, easing: 'cubic-bezier(.1, .7, .3, 1)', fill: 'both' }).onfinish = () => w.remove();
      }
      for (let n = 0; n < 34; n++) bit(20, 110 + Math.random() * 150, 500 + Math.random() * 500);
    }
    setTimeout(() => { done = false; charge = 0; draw(); btn.classList.remove('done'); label.textContent = text; }, 1900);
  }
  const draw = () => line.setAttribute('stroke-dasharray', charge ? charge * 100 + ' 200' : '0 200');
  function frame(ms) {
    const dt = Math.min(.04, (ms - last) / 1000) * speed;
    last = ms;
    charge = Math.max(0, Math.min(1, charge + (held ? dt / 1.25 : -dt * 1.8)));
    draw();
    line.style.opacity = charge ? 1 : 0;
    if (charge === 1) { held = running = false; btn.style.transform = ''; launch(); return; }
    if (!calm) {
      const j = charge * charge * 7;
      btn.style.transform = 'translate(' + (Math.random() - .5) * j + 'px,' + (Math.random() - .5) * j + 'px) scale(' + (1 - charge * .09) + ')';
      if (held && Math.random() < .25 + charge * .6) bit(130 + Math.random() * 90, 34, 420);
    }
    running = held || charge > 0;
    if (running) requestAnimationFrame(frame);
    else btn.style.transform = '';
  }
  const press = () => { if (done || held) return; held = true; if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  const release = () => held = false;
  btn.addEventListener('pointerdown', press);
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, release);
  btn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(); } });
  btn.addEventListener('keyup', release);
  btn.addEventListener('blur', release);
  btn.addEventListener('contextmenu', e => e.preventDefault());
});`},
{id:'send-and-check',name:'Send and check',color:'#ff8a66',desc:'The button folds into a loading ring, then the ring draws a tick. Ready for real forms.',look:'on click the label slides up and away while the button shrinks into a circle; a loading arc spins around it, then snaps closed, the circle fills with green and a check mark draws itself with a small bounce, then it widens back into a button; includes a simple way to connect real loading',
play:'tap(.5,.5)',every:4600,html:BTN('send-and-check','Send message'),css:o=>btnCss('send-and-check',o,`  color: #12062a;
  background: var(--color);
  overflow: hidden;
  height: calc(80px * var(--s));
  padding-block: 0;
  border-radius: calc(40px * var(--s));
  transition: width calc(.55s / var(--speed)) cubic-bezier(.7, -.2, .2, 1.15), background .3s;
`,`
.send-and-check span { display: block; white-space: nowrap; transition: transform .35s cubic-bezier(.6, 0, .3, 1), opacity .25s; }
.send-and-check svg { position: absolute; left: 50%; top: 50%; width: calc(80px * var(--s)); height: calc(80px * var(--s)); margin: calc(-40px * var(--s)); opacity: 0; }
.send-and-check circle, .send-and-check path { fill: none; stroke: #12062a; stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
.send-and-check circle { stroke-dasharray: 26 100; transform-origin: 40px 40px; animation: send-spin calc(.8s / var(--speed)) linear infinite; transition: stroke-dasharray .35s; }
.send-and-check path { stroke-dasharray: 100; stroke-dashoffset: 100; stroke-width: 7; }
@keyframes send-spin { to { transform: rotate(1turn); } }
.send-and-check.busy, .send-and-check.done { padding-inline: 0; cursor: default; }
.send-and-check.busy span, .send-and-check.done span { transform: translateY(-160%); opacity: 0; }
.send-and-check.busy svg, .send-and-check.done svg { opacity: 1; transition: opacity .2s .3s; }
.send-and-check.done { background: #5dffb0; }
.send-and-check.done circle { stroke-dasharray: 100 0; opacity: 0; transition: stroke-dasharray .3s, opacity .2s .3s; }
.send-and-check.done path { stroke-dashoffset: 0; transition: stroke-dashoffset .45s .25s cubic-bezier(.6, 0, .2, 1); }`),
js:`document.querySelectorAll('.send-and-check').forEach(btn => {
  const css = getComputedStyle(btn), speed = +css.getPropertyValue('--speed');
  const wait = ms => new Promise(r => setTimeout(r, ms / speed));
  btn.innerHTML = '<span>' + btn.innerHTML + '</span><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="26" pathLength="100"/><path pathLength="100" d="M25 41.5 36 52 56 30"/></svg>';
  const wide = btn.offsetWidth, tall = btn.offsetHeight;
  btn.style.width = wide + 'px';

  // Put your real work here, for example: await fetch('/send', { method: 'POST', body: ... })
  const work = () => wait(1500);

  btn.addEventListener('click', async () => {
    if (btn.classList.contains('busy') || btn.classList.contains('done')) return;
    btn.classList.add('busy');
    btn.setAttribute('aria-busy', 'true');
    btn.style.width = tall + 'px';
    await Promise.all([work(), wait(900)]);
    btn.classList.replace('busy', 'done');
    btn.removeAttribute('aria-busy');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: .35 }, { transform: 'scale(1)' }], { duration: 480, delay: 260, easing: 'cubic-bezier(.3, 1.6, .5, 1)' });
    }
    await wait(1500);
    btn.classList.remove('done');
    btn.style.width = wide + 'px';
  });
});`},
{id:'paper-plane',name:'Paper plane',color:'#ff8a66',level:'Advanced',desc:'The button folds itself into a paper plane, loops the loop and flies off.',look:'on click the label fades, the flat button folds along creases into a shaded paper plane, crouches back, then flies a loop across the page leaving a dotted trail and exits at the top right; a fresh button then unfolds in place',
play:'tap(.5,.5)',every:4900,html:BTN('paper-plane','Send it'),css:o=>btnCss('paper-plane',o,`  color: #12062a;
  background: var(--color);
  border-radius: 4px;
`,`
.paper-plane.gone { color: transparent; background: none; }`),
js:`document.querySelectorAll('.paper-plane').forEach(btn => {
  const css = getComputedStyle(btn);
  const color = css.getPropertyValue('--color').trim(), speed = +css.getPropertyValue('--speed'), size = +css.getPropertyValue('--s');
  let busy = false;
  btn.addEventListener('click', () => {
    if (busy || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    busy = true;
    const b = btn.getBoundingClientRect(), W = b.width / 2, H = b.height / 2, k = size * 1.15;
    const sharp = Math.min(devicePixelRatio, 2), canvas = document.body.appendChild(document.createElement('canvas')), ctx = canvas.getContext('2d');
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999';
    canvas.width = innerWidth * sharp;
    canvas.height = innerHeight * sharp;
    btn.classList.add('gone');

    // Each sheet: where its corners are on the flat button, halfway folded, on the finished plane, and its shade
    const sheets = [
      [[[-W, -H], [W, -H], [W, 0], [-W, 0]], [[-W, -H], [W * .3, -H], [W, 0], [-W, 0]], [[-62, -40], [-62, -40], [78, 0], [-30, 2]], 1.12],
      [[[-W, 0], [W, 0], [W, H], [-W, H]], [[-W, 0], [W, 0], [W * .3, H], [-W, H]], [[-30, 2], [78, 0], [-44, 34], [-44, 34]], .82],
      [[[-W, 0], [W, 0], [W, 0], [-W, 0]], [[-W, 0], [W, 0], [W * .2, H * .5], [-W * .8, H * .4]], [[-30, 2], [78, 0], [-22, 22], [-34, 14]], .55]
    ];
    const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
    const mix = (a, c, t) => a.map((p, i) => [p[0] + (c[i][0] - p[0]) * t, p[1] + (c[i][1] - p[1]) * t]);
    const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, clamp = t => Math.max(0, Math.min(1, t));
    const x0 = b.left + W, y0 = b.top + H, far = innerWidth - x0, loop = Math.min(innerHeight * .13, far * .4, 120);

    // The flight: run up, one loop, then away to the top right
    const where = t => {
      if (t < .12) { const q = Math.sin(t / .12 * Math.PI) * 26; return [x0 - q, y0 + q * .3]; }
      const u = (t - .12) / .88;
      const path = [x0 + u * u * (far + 160), y0 - u * u * (y0 + 140) * (.12 + .88 * u * u)];
      const a = clamp((u - .16) / .5), turn = a * Math.PI * 2;
      return [path[0] + Math.sin(turn) * loop, path[1] - (1 - Math.cos(turn)) * loop * .8];
    };
    const trail = [];
    let start = 0, angle = 0;
    requestAnimationFrame(function frame(ms) {
      start = start || ms;
      const s = (ms - start) / 1000 * speed, fold = clamp(s / .75), fly = clamp((s - .8) / 1.9);
      ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      const [x, y] = where(fly);
      if (fly > .13 && fly < 1) trail.push([x, y, s]);
      trail.forEach((p, n) => {
        if (n % 3) return;
        ctx.globalAlpha = clamp(1 - (s - p[2]) / .8) * .8;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(p[0], p[1], 2.2 * size, 0, 7);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (fly < 1) {
        if (fly > .12) { const [nx, ny] = where(Math.min(1, fly + .004)); angle = Math.atan2(ny - y, nx - x); }
        else angle = fly / .12 * -.35;
        ctx.translate(x, y);
        ctx.rotate(angle);
        const one = ease(clamp(fold * 2)), two = ease(clamp(fold * 2 - 1));
        for (const n of [1, 2, 0]) {
          const [flat, half, plane, shade] = sheets[n];
          const pts = mix(mix(flat, half, one), plane.map(p => [p[0] * k, p[1] * k]), two), light = 1 + (shade - 1) * Math.max(one * .6, two);
          ctx.fillStyle = 'rgb(' + rgb.map(v => Math.min(255, Math.round(v * light))) + ')';
          ctx.beginPath();
          pts.forEach(p => ctx.lineTo(p[0], p[1]));
          ctx.closePath();
          ctx.fill();
        }
      }
      if (s < 3.1) requestAnimationFrame(frame);
      else {
        canvas.remove();
        btn.classList.remove('gone');
        btn.animate([{ transform: 'perspective(600px) rotateX(-95deg)', opacity: 0 }, { transform: 'perspective(600px) rotateX(18deg)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 480 / speed, easing: 'ease-out' });
        busy = false;
      }
    });
  });
});`},
{id:'chunky-key',name:'Chunky key',color:'#ff8a66',desc:'A big 3D keyboard key with real travel, light underneath and a satisfying click sound.',look:'a huge keyboard key seen in isometric 3D with a sculpted top in the main color, thick darker sides and a dark base; pressing makes it travel down fast and return with a tiny bounce, light flashes out from underneath and a short synthetic click sound plays; the matching keyboard key presses it too',
play:'send("pointerdown",.5,.5);setTimeout(()=>send("pointerup",.5,.5),190);setTimeout(()=>{send("pointerdown",.5,.5);setTimeout(()=>send("pointerup",.5,.5),120)},420)',every:2600,
html:BTN('chunky-key','Enter'),css:o=>`.chunky-key {
  --color: ${o.color};
  --speed: ${o.speed};
  --s: ${o.size};
  position: relative;
  width: calc(210px * var(--s));
  height: calc(150px * var(--s));
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  touch-action: manipulation;
  transform-style: preserve-3d;
  transform: rotateX(54deg) rotateZ(-34deg);
  -webkit-tap-highlight-color: transparent;
  user-select: none;
  -webkit-user-select: none;
}
.chunky-key i { position: absolute; inset: 0; border-radius: calc(20px * var(--s)); pointer-events: none; }
.chunky-key .base {
  inset: calc(-20px * var(--s));
  border-radius: calc(30px * var(--s));
  background: #0a1040;
  box-shadow: ${Array.from({length:14},(_,n)=>`calc(${-(n+1)}px * var(--s)) calc(${n+1}px * var(--s)) 0 #060a2c`).join(', ')}, calc(-60px * var(--s)) calc(60px * var(--s)) calc(60px * var(--s)) rgb(0 0 0 / .6);
}
.chunky-key .light {
  inset: calc(-12px * var(--s));
  background: var(--color);
  filter: blur(calc(13px * var(--s)));
  opacity: .28;
  transition: opacity .5s;
}
.chunky-key .cap {
  --up: 34;
  display: grid;
  place-items: center;
  color: #12062a;
  font: 700 calc(34px * var(--s))/1 system-ui, sans-serif;
  letter-spacing: -.02em;
  background: linear-gradient(135deg, color-mix(in srgb, var(--color) 72%, #fff), var(--color) 60%);
  transform: translate(calc(var(--up) * 1px * var(--s)), calc(var(--up) * -1px * var(--s)));
  box-shadow:
    inset 0 0 0 calc(7px * var(--s)) rgb(255 255 255 / .16),
    ${Array.from({length:34},(_,n)=>`calc(${-(n+1)}px * var(--s)) calc(${n+1}px * var(--s)) 0 color-mix(in srgb, var(--color) ${Math.round(66-n*.7)}%, #1a0030)`).join(',\n    ')};
  clip-path: polygon(-60% -60%, 160% -60%, 160% 160%, -60% 160%);
  transition: transform calc(.28s / var(--speed)) cubic-bezier(.2, 2.1, .4, 1);
}
.chunky-key.down .cap { --up: 7; transition: transform .05s ease-in; }
.chunky-key.down .light { opacity: 1; transition: opacity .03s; }
.chunky-key .hide {   /* covers the part of the key that sinks into the base */
  inset: calc(-20px * var(--s));
  border-radius: calc(30px * var(--s));
}
.chunky-key:focus-visible { outline: none; }
.chunky-key:focus-visible .base { outline: 3px solid #fff; outline-offset: 5px; }`,
js:`document.querySelectorAll('.chunky-key').forEach(key => {
  const text = key.textContent;
  key.setAttribute('aria-label', text);
  key.innerHTML = '<i class="base"></i><i class="light"></i><i class="cap">' + text + '</i>';
  const cap = key.querySelector('.cap');
  let sound, down = false;

  // The sides of the key are shadows, so they get shorter as the key goes down
  const sides = getComputedStyle(cap).boxShadow.split(/,(?![^(]*\\))/), trim = n => cap.style.boxShadow = sides.slice(0, n + 1).join(',');

  function click(pitch, loud) {   // a tiny burst of filtered noise plus a low knock
    try {
      sound ??= new AudioContext();
      const t = sound.currentTime, noise = sound.createBufferSource(), buffer = sound.createBuffer(1, 1800, sound.sampleRate), d = buffer.getChannelData(0);
      for (let n = 0; n < d.length; n++) d[n] = (Math.random() * 2 - 1) * (1 - n / d.length) ** 6;
      const band = sound.createBiquadFilter(), vol = sound.createGain(), knock = sound.createOscillator(), kv = sound.createGain();
      noise.buffer = buffer;
      band.type = 'bandpass';
      band.frequency.value = pitch;
      vol.gain.value = loud;
      knock.frequency.setValueAtTime(pitch / 11, t);
      kv.gain.setValueAtTime(loud * .5, t);
      kv.gain.exponentialRampToValueAtTime(.001, t + .06);
      noise.connect(band).connect(vol).connect(sound.destination);
      knock.connect(kv).connect(sound.destination);
      noise.start(t);
      knock.start(t);
      knock.stop(t + .07);
    } catch {}
  }
  const press = real => {
    if (down) return;
    down = true;
    key.classList.add('down');
    trim(7);
    if (real) click(2300, .5);
  };
  const release = real => {
    if (!down) return;
    down = false;
    key.classList.remove('down');
    trim(34);
    if (real) click(3300, .28);
  };
  key.addEventListener('pointerdown', e => press(e.isTrusted));
  for (const t of ['pointerup', 'pointerleave', 'pointercancel']) key.addEventListener(t, e => release(e.isTrusted));
  // The real key on the keyboard works too
  addEventListener('keydown', e => { if (e.key === text || (document.activeElement === key && e.key === ' ')) press(true); });
  addEventListener('keyup', e => { if (e.key === text || e.key === ' ') release(true); });
});`},
{id:'black-hole',name:'Black hole',color:'#ff8a66',level:'Advanced',desc:'Press and a black hole opens where you clicked, eats the whole button, then spits it back out.',look:'pressing opens a small black hole at the press point with a glowing accretion ring; the button breaks into thousands of its own pixels that stretch and spiral in, nearest first, the ring flares and collapses, then a burst throws the pixels back out and they settle into the button again',
play:"const r=document.querySelector('button').getBoundingClientRect();tap((r.left+r.width*(.2+.6*Math.random()))/innerWidth,.5)",every:4600,
html:BTN('black-hole','Do not press'),css:o=>btnCss('black-hole',o,`  color: #12062a;
  background: var(--color);
`,`
.black-hole.gone { color: transparent; background: none; }`),
js:`document.querySelectorAll('.black-hole').forEach(btn => {
  const css = getComputedStyle(btn);
  const color = css.getPropertyValue('--color').trim(), speed = +css.getPropertyValue('--speed'), size = +css.getPropertyValue('--s');
  let busy = false;
  btn.addEventListener('click', e => {
    if (busy || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    busy = true;
    const b = btn.getBoundingClientRect(), W = Math.round(b.width), H = Math.round(b.height);
    const hx = e.detail ? e.clientX - b.left : W / 2, hy = e.detail ? e.clientY - b.top : H / 2;

    // Draw the button once, then turn it into loose pixels
    const copy = document.createElement('canvas'), c = copy.getContext('2d');
    copy.width = W;
    copy.height = H;
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(0, 0, W, H, parseFloat(css.borderRadius));
    c.fill();
    c.fillStyle = css.color;
    c.font = css.font;
    c.letterSpacing = css.letterSpacing;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(btn.textContent, W / 2, H / 2 + 1);
    const data = c.getImageData(0, 0, W, H).data, step = Math.max(2, Math.round(Math.sqrt(W * H / 7000))), bits = [];
    const far = Math.hypot(Math.max(hx, W - hx), Math.max(hy, H - hy));
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
      const i = (y * W + x) * 4;
      if (data[i + 3] < 128) continue;
      const dx = x - hx, dy = y - hy, d = Math.hypot(dx, dy);
      bits.push({ d, a: Math.atan2(dy, dx), ink: 'rgb(' + data[i] + ',' + data[i + 1] + ',' + data[i + 2] + ')', wait: d / far * .75 + Math.random() * .12, out: Math.random() });
    }
    bits.sort((p, q) => p.ink < q.ink ? -1 : 1);

    const PAD = 170, sharp = Math.min(devicePixelRatio, 2), canvas = document.body.appendChild(document.createElement('canvas')), ctx = canvas.getContext('2d');
    canvas.style.cssText = 'position:fixed;pointer-events:none;z-index:9999;left:' + (b.left - PAD) + 'px;top:' + (b.top - PAD) + 'px;width:' + (W + PAD * 2) + 'px;height:' + (H + PAD * 2) + 'px';
    canvas.width = (W + PAD * 2) * sharp;
    canvas.height = (H + PAD * 2) * sharp;
    ctx.scale(sharp, sharp);
    ctx.translate(PAD + hx, PAD + hy);
    btn.classList.add('gone');
    const clamp = t => Math.max(0, Math.min(1, t));
    let start = 0;
    requestAnimationFrame(function frame(ms) {
      start = start || ms;
      const s = (ms - start) / 1000 * speed, back = s - 2.05;
      ctx.clearRect(-W - PAD, -H - PAD, (W + PAD) * 2, (H + PAD) * 2);
      const open = Math.min(clamp(s / .35), clamp((2.1 - s) / .16)), R = 19 * size * open * (1 + clamp((s - .8) / 1) * .5);
      const disc = front => {   // the glowing ring, half behind the hole and half in front
        ctx.save();
        ctx.rotate(-.35);
        ctx.scale(1, .34);
        ctx.globalCompositeOperation = 'lighter';
        for (let n = 0; n < 5; n++) {
          ctx.strokeStyle = n < 2 ? '#fff' : color;
          ctx.globalAlpha = (n < 2 ? .85 : .5 - n * .06) * open;
          ctx.lineWidth = R * (.16 + n * .16);
          ctx.beginPath();
          ctx.arc(0, 0, R * (1.55 + n * .28), front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      };
      if (open) {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 6);
        g.addColorStop(0, color + 'aa');
        g.addColorStop(1, color + '00');
        ctx.fillStyle = g;
        ctx.fillRect(-R * 6, -R * 6, R * 12, R * 12);
        disc(false);
      }
      let ink = '';
      for (const p of bits) {
        let d, a, w = step + .4, h = step + .4;
        if (back < 0) {
          const t = clamp((s - .12 - p.wait) / .85), k = t * t * t;
          if (t >= 1) continue;
          d = p.d * (1 - k);
          a = p.a + k * 3.4 * (1 + 20 / (p.d + 20)) + k * k * 2;
          w += k * 11 * (1 - k) * 3;                       // stretched thin near the edge
          h *= 1 - k * .75;
        } else {
          const t = clamp(back / (.62 + p.out * .32)), k = 1 - (1 - t) ** 4, over = Math.sin(t * Math.PI) * (40 + p.out * 70) * (1 - t);
          d = p.d * k + over;
          a = p.a - (1 - k) * 2.4;
        }
        if (p.ink !== ink) ctx.fillStyle = ink = p.ink;
        const x = Math.cos(a) * d, y = Math.sin(a) * d;
        if (w - step > 1.4) {
          const u = Math.cos(a + .5), v = Math.sin(a + .5);
          ctx.beginPath();
          ctx.moveTo(x - v * h, y + u * h);
          ctx.lineTo(x + u * w, y + v * w);
          ctx.lineTo(x + v * h, y - u * h);
          ctx.fill();
        } else ctx.fillRect(x, y, w, h);
      }
      if (open) {
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(0, 0, R, 0, 7);
        ctx.fill();
        disc(true);
      }
      if (back > 0 && back < .5) {
        ctx.globalAlpha = (1 - back * 2) ** 2;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 5 * (1 - back * 2);
        ctx.beginPath();
        ctx.arc(0, 0, back * 330, 0, 7);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (back < 1) requestAnimationFrame(frame);
      else { canvas.remove(); btn.classList.remove('gone'); busy = false; }
    });
  });
});`},
]);
