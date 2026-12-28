const dark=c=>{const n=parseInt(c.slice(1),16);return(.3*(n>>16)+.59*(n>>8&255)+.11*(n&255))<140};
const CATS=['Button clicks','Transitions','Intro and loading','Scroll','Text','Cards and images','Backgrounds','Cursor','Glass and liquid','Pixel and retro'];

/* EFFECTS: add a new entry here and it appears in the library.
   css(o) gets o.color, o.speed (1 = normal) and o.size (1 = normal). */
const EFFECTS=[
{id:'liquid-glass',name:'Liquid glass',cat:'Glass and liquid',level:'Advanced',color:'#ffffff',fill:true,
desc:'A drop of thick glass follows you and bends whatever is behind it, with a hint of color at the edges.',
html:`<div class="liquid-glass">
  <div class="scene">
    <p>Slow light</p>
    <p>bends here</p>
  </div>
</div>`,
css:o=>`.liquid-glass {
  --tint: ${o.color};
  --bend: ${Math.round(46*o.size)};    /* how strongly the edge bends, in pixels */
  --follow: ${+(.12*o.speed).toFixed(2)};  /* how fast the glass follows, 0 to 1 */
  position: relative;
  height: 420px;
  overflow: hidden;
  touch-action: pan-y;
}
.liquid-glass .scene {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  color: #fff;
  background:
    radial-gradient(circle at 74% 34%, #ff9478 0 13%, transparent 13.4%),
    repeating-linear-gradient(90deg, transparent 0 46px, #3a49e6 46px 48px),
    #0b1590;
}
.liquid-glass .scene p {
  margin: 0;
  padding-left: 5%;
  font: 800 clamp(48px, 13vw, 150px)/.95 system-ui, sans-serif;
  letter-spacing: -.05em;
  white-space: nowrap;
}
.liquid-glass .lens {
  position: absolute;
  left: 0;
  top: 0;
  width: min(${Math.round(270*o.size)}px, 66vw);
  aspect-ratio: 5 / 3;
  border-radius: 999px;
  cursor: grab;
  box-shadow: 0 20px 34px rgb(0 0 0 / .45);
}
.liquid-glass .clip,
.liquid-glass .view { position: absolute; inset: 0; overflow: hidden; }
.liquid-glass .clip { border-radius: inherit; }
.liquid-glass .view .scene { inset: auto; left: 0; top: 0; transform-origin: 0 0; }
.liquid-glass .lens::after {   /* tint and light along the rim */
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: color-mix(in srgb, var(--tint) 12%, transparent);
  box-shadow:
    inset 2px 3px 3px -1px rgb(255 255 255 / .9),
    inset -2px -3px 4px -1px rgb(255 255 255 / .55),
    inset 0 0 26px rgb(255 255 255 / .16);
}`,
js:`function liquidGlass(box, id) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const bend = +css.getPropertyValue('--bend');
  const follow = calm ? 1 : +css.getPropertyValue('--follow');
  const ZOOM = 1.1;

  // The lens holds a second copy of the scene, lined up with the real one
  const scene = box.querySelector('.scene');
  const lens = document.createElement('div');
  const clip = document.createElement('div');
  const view = document.createElement('div');
  const copy = scene.cloneNode(true);
  lens.className = 'lens';
  clip.className = 'clip';
  view.className = 'view';
  copy.setAttribute('aria-hidden', 'true');
  view.append(copy);
  clip.append(view);
  lens.append(clip);
  box.append(lens);
  const w = lens.offsetWidth, h = lens.offsetHeight;

  // Draw a map of the glass: red bends sideways, green bends up and down
  const map = document.createElement('canvas');
  map.width = w;
  map.height = h;
  const ctx = map.getContext('2d');
  const img = ctx.createImageData(w, h);
  const radius = h / 2, rim = h * .4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const cx = Math.min(Math.max(x, radius), w - radius);
    const dx = x - cx, dy = y - radius;
    const dist = Math.hypot(dx, dy) || 1;
    const edge = Math.min(1, Math.max(0, 1 - (radius - dist) / rim));   // 0 inside, 1 at the rim
    const push = edge ** 2.2 * 127;
    const i = (y * w + x) * 4;
    img.data[i] = 128 - dx / dist * push;
    img.data[i + 1] = 128 - dy / dist * push;
    img.data[i + 2] = 128;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  // Bend red, green and blue by slightly different amounts, like real glass
  const layer = (name, scale, keep) => \`
    <feDisplacementMap in="SourceGraphic" in2="map" scale="\${scale}" xChannelSelector="R" yChannelSelector="G"/>
    <feColorMatrix values="\${keep} 0 0 0 1 0" result="\${name}"/>\`;
  box.insertAdjacentHTML('beforeend', \`
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
      <filter id="glass-\${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="\${w}" height="\${h}" color-interpolation-filters="sRGB">
        <feImage href="\${map.toDataURL()}" x="0" y="0" width="\${w}" height="\${h}" preserveAspectRatio="none" result="map"/>
        \${layer('r', bend * 2.2, '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0')}
        \${layer('g', bend * 2.1, '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0')}
        \${layer('b', bend * 2, '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0')}
        <feBlend in="r" in2="g" mode="screen" result="rg"/>
        <feBlend in="rg" in2="b" mode="screen"/>
      </filter>
    </svg>\`);
  view.style.filter = \`url(#glass-\${id})\`;

  let x = box.clientWidth * .5, y = box.clientHeight * .5, tx = x, ty = y, running = false;
  function draw() {
    const vx = (tx - x) * follow, vy = (ty - y) * follow;
    x += vx;
    y += vy;
    const stretch = calm ? 0 : Math.min(.16, Math.hypot(vx, vy) / 130);
    const wide = Math.abs(vx) >= Math.abs(vy) ? 1 : -1;
    lens.style.transform = \`translate(\${x - w / 2}px, \${y - h / 2}px) scale(\${1 + stretch * wide}, \${1 - stretch * wide})\`;
    copy.style.transform = \`translate(\${w / 2 - x * ZOOM}px, \${h / 2 - y * ZOOM}px) scale(\${ZOOM})\`;
    running = Math.hypot(tx - x, ty - y) > .2;
    if (running) requestAnimationFrame(draw);
  }
  function go(px, py) {
    tx = px;
    ty = py;
    if (!running) { running = true; requestAnimationFrame(draw); }
  }
  const point = e => {
    const r = box.getBoundingClientRect();
    go(e.clientX - r.left, e.clientY - r.top);
  };
  box.addEventListener('pointermove', point);
  box.addEventListener('pointerdown', point);
  new ResizeObserver(() => {
    copy.style.width = box.clientWidth + 'px';
    copy.style.height = box.clientHeight + 'px';
    go(Math.min(tx, box.clientWidth), Math.min(ty, box.clientHeight));
  }).observe(box);
}

// Start each one as soon as it has a size, even if it was hidden at first
document.querySelectorAll('.liquid-glass').forEach((box, id) => {
  const wait = new ResizeObserver(() => {
    if (!box.clientWidth) return;
    wait.disconnect();
    liquidGlass(box, id);
  });
  wait.observe(box);
});`,
play:`const S=(f,ms)=>{const t0=performance.now();const g=t=>{const p=Math.min(1,(t-t0)/ms);f(p);p<1&&requestAnimationFrame(g)};requestAnimationFrame(g)},M=(e,x,y)=>e.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y}));const b=document.querySelector('.liquid-glass');S(p=>{const a=p*Math.PI*2;M(b,innerWidth*(.5+.32*Math.sin(a)),innerHeight*(.5+.2*Math.sin(a*2)))},3800)`,every:4000,
prompt:o=>`Create a "Liquid glass" effect in plain HTML, CSS and JavaScript with no libraries. A pill-shaped glass lens about ${Math.round(270*o.size)}px wide floats over a section and follows the pointer or finger with a soft delay, stretching slightly when it moves fast. Inside the lens, show an aligned copy of the section behind it, enlarged by 10%. Generate a displacement map on a canvas so the outer 40% of the lens bends the content inward by up to ${Math.round(46*o.size)}px, and apply it with an SVG feDisplacementMap filter. Bend red, green and blue by slightly different amounts for a subtle color fringe. Add a bright rim light, a faint ${o.color} tint and a soft shadow. Do not rely on backdrop-filter, so it also has a chance to work in Safari and Firefox. Remove the delay and stretch when the device asks for reduced motion.`},

{id:'holographic-card',thumb:.75,name:'Holographic card',cat:'Cards and images',level:'Easy',color:'#0b1590',center:true,
desc:'A trading card with rainbow foil that shifts as you tilt it toward the light.',
html:`<div class="holo-card">
  <div class="art"></div>
  <strong>Moon pass</strong>
  <span>Tilt me to the light</span>
</div>`,
css:o=>`.holo-card {
  --mx: .5;   /* where the light is, 0 to 1 */
  --my: .5;
  position: relative;
  width: ${Math.round(230*o.size)}px;
  aspect-ratio: 5 / 7;
  box-sizing: border-box;
  padding: ${Math.round(16*o.size)}px;
  display: flex;
  flex-direction: column;
  border-radius: ${Math.round(16*o.size)}px;
  overflow: hidden;
  background: ${o.color};
  color: ${dark(o.color)?'#ffffff':'#000000'};
  font: 500 ${Math.round(14*o.size)}px/1.35 system-ui, sans-serif;
  touch-action: pan-y;
  box-shadow: 0 24px 40px rgb(0 0 0 / .55);
  transform:
    perspective(800px)
    rotateX(calc((.5 - var(--my)) * 34deg))
    rotateY(calc((var(--mx) - .5) * 34deg));
  transition: transform ${Math.round(180/o.speed)}ms ease-out;
}
.holo-card.rest { transition-duration: ${Math.round(900/o.speed)}ms; transition-timing-function: cubic-bezier(.2, 1.8, .4, 1); }
.holo-card strong { font-size: 1.6em; line-height: 1.2; letter-spacing: -.02em; }
.holo-card .art {
  flex: 1;
  margin-bottom: 12px;
  border-radius: 8px;
  background:   /* swap for your own picture */
    radial-gradient(circle at 50% 44%, #ff9478 0 27%, transparent 27.6%),
    repeating-radial-gradient(circle at 50% 44%, #000 0 9px, #101a86 9px 11px);
}
.holo-card::before,
.holo-card::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.holo-card::before {   /* rainbow foil that slides as the card tilts */
  background:
    repeating-linear-gradient(115deg, #ff3d81 0%, #ffd23d 8%, #4dff9b 16%, #3dd8ff 24%, #7a5cff 32%, #ff3d81 40%);
  background-size: 260% 260%;
  background-position: calc(var(--mx) * 100%) calc(var(--my) * 100%);
  mix-blend-mode: screen;
  opacity: .55;
  -webkit-mask: repeating-linear-gradient(-25deg, #000 0 3px, rgb(0 0 0 / .25) 3px 7px);
  mask: repeating-linear-gradient(-25deg, #000 0 3px, rgb(0 0 0 / .25) 3px 7px);
}
.holo-card::after {   /* white glare under the light */
  background: radial-gradient(circle at calc(var(--mx) * 100%) calc(var(--my) * 100%), rgb(255 255 255 / .6), transparent 48%);
  mix-blend-mode: overlay;
}
@media (prefers-reduced-motion: reduce) {
  .holo-card { transform: none; transition: none; }
}`,
js:`document.querySelectorAll('.holo-card').forEach(card => {
  const light = (x, y) => {
    card.style.setProperty('--mx', x);
    card.style.setProperty('--my', y);
  };
  const move = e => {
    // Measure the flat card, not the tilted one
    const r = card.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) / card.offsetWidth + .5;
    const y = (e.clientY - (r.top + r.height / 2)) / card.offsetHeight + .5;
    card.classList.remove('rest');
    light(Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y)));
  };
  const rest = () => {
    card.classList.add('rest');
    light(.5, .5);
  };
  card.addEventListener('pointermove', move);
  card.addEventListener('pointerdown', move);
  card.addEventListener('pointerleave', rest);
  card.addEventListener('pointercancel', rest);
});`,
play:`const S=(f,ms)=>{const t0=performance.now();const g=t=>{const p=Math.min(1,(t-t0)/ms);f(p);p<1&&requestAnimationFrame(g)};requestAnimationFrame(g)},M=(e,x,y)=>e.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y}));const b=document.querySelector('.holo-card');S(p=>{if(p===1)return b.dispatchEvent(new PointerEvent('pointerleave'));const a=p*Math.PI*2,r=b.getBoundingClientRect();M(b,r.left+r.width*(.5+.45*Math.sin(a)),r.top+r.height*(.5-.42*Math.sin(a*2)))},3200)`,every:4300,
prompt:o=>`Create a "Holographic card" in plain HTML, CSS and JavaScript with no libraries. It is a ${o.color} trading card, ${Math.round(230*o.size)}px wide with a 5:7 shape, holding a picture, a title and one line of text. It tilts in 3D up to 17 degrees toward the pointer or finger and springs back when released. On top, add a diagonal rainbow foil layer with mix-blend-mode screen and a fine line mask, whose position slides as the card tilts, plus a white glare that sits under the pointer. Set the light position with two CSS variables. Keep the card flat when the device asks for reduced motion.`},

{id:'live-ascii',name:'Live ASCII art',cat:'Pixel and retro',level:'Advanced',color:'#ff9478',fill:true,
desc:'A moving moon and sea drawn only with keyboard characters. Your pointer sends ripples through them.',
html:`<div class="ascii-art" role="img" aria-label="Moon over the sea, drawn with letters"></div>`,
css:o=>`.ascii-art {
  --cell: ${Math.round(12*o.size)};    /* letter size in pixels */
  --speed: ${o.speed};
  position: relative;
  height: 420px;
  overflow: hidden;
  background: #000;
  color: ${o.color};
  touch-action: pan-y;
}
.ascii-art pre {
  margin: 0;
  font: 700 calc(var(--cell) * 1px)/1 ui-monospace, Menlo, Consolas, monospace;
  cursor: crosshair;
}`,
js:`// To use your own picture: <div class="ascii-art" data-image="photo.jpg"></div>
// The picture must be on the same website as the page.
document.querySelectorAll('.ascii-art').forEach(box => {
  const SHADES = ' .:-=+*#%@';   // dark to bright
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const speed = +css.getPropertyValue('--speed');
  const pre = box.appendChild(document.createElement('pre'));
  let cols, rows, cw, ch, photo, pixels, visible = true;
  const mouse = { x: -99, y: -99, power: 0 };

  function measure() {
    pre.textContent = 'M'.repeat(50);
    const probe = document.createRange();
    probe.selectNodeContents(pre);
    cw = probe.getBoundingClientRect().width / 50;
    ch = +css.getPropertyValue('--cell');
    cols = Math.ceil(box.clientWidth / cw);
    rows = Math.ceil(box.clientHeight / ch);
    if (photo) {
      const c = document.createElement('canvas');
      c.width = cols;
      c.height = rows;
      const ctx = c.getContext('2d');
      const zoom = Math.max(cols * cw / photo.width, rows * ch / photo.height);
      const w = photo.width * zoom / cw, h = photo.height * zoom / ch;
      ctx.drawImage(photo, (cols - w) / 2, (rows - h) / 2, w, h);
      pixels = ctx.getImageData(0, 0, cols, rows).data;
    }
  }

  // Brightness of one spot, 0 to 1
  function bright(c, r, t) {
    if (pixels) {
      const i = (r * cols + c) * 4;
      return (pixels[i] * .3 + pixels[i + 1] * .59 + pixels[i + 2] * .11) / 255;
    }
    const w = cols * cw, h = rows * ch, size = Math.min(w, h) * .33;
    const x = (c * cw - w / 2) / size, y = (r * ch - h * .4) / size;
    const sea = h * .74;
    if (r * ch > sea) {
      const deep = (r * ch - sea) / (h - sea);
      const wave = Math.sin(x * 5 + t * 1.6 + r) * Math.sin(r * 1.7 - t * 2.4);
      return Math.max(.08, .75 - Math.abs(x) / (.5 + deep * 1.1)) + wave * .16;
    }
    const d = x * x + y * y;
    if (d > 1) return Math.sin(c * 91.7 + r * 47.3) > .985 ? .3 + .3 * Math.sin(t * 2 + c) : 0;
    const z = Math.sqrt(1 - d), a = t * .5;
    const lit = x * Math.cos(a) * .8 - y * .35 + z * (.55 + .35 * Math.sin(a));
    const craters = Math.sin(x * 7 + a * 2) * Math.cos(y * 8) * .12;
    return .12 + Math.max(0, lit) * .85 + craters;
  }

  function draw(ms) {
    const t = ms / 1000 * speed;
    let text = '';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let b = bright(c, r, t);
        const d = Math.hypot(c * cw - mouse.x, r * ch - mouse.y);
        if (d < 150) b += Math.cos(d / 11 - t * 9) * (1 - d / 150) * mouse.power;
        text += SHADES[Math.min(9, Math.max(0, Math.round(b * 9)))];
      }
      text += '\\n';
    }
    pre.textContent = text;
    mouse.power *= .97;
  }

  let last = 0;
  function loop(ms) {
    if (!visible) return;
    if (ms - last > 40) { last = ms; draw(ms); }
    requestAnimationFrame(loop);
  }
  const poke = e => {
    const r = box.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.power = .8;
  };
  box.addEventListener('pointermove', poke);
  box.addEventListener('pointerdown', poke);

  const refresh = () => { measure(); draw(1000); };
  new ResizeObserver(refresh).observe(box);
  if (box.dataset.image) {
    const img = new Image();
    img.onload = () => { photo = img; refresh(); };
    img.src = box.dataset.image;
  }
  refresh();
  if (!calm) new IntersectionObserver(([e]) => {   // rest while off screen
    visible = e.isIntersecting;
    if (visible) requestAnimationFrame(loop);
  }).observe(box);
});`,
play:`const S=(f,ms)=>{const t0=performance.now();const g=t=>{const p=Math.min(1,(t-t0)/ms);f(p);p<1&&requestAnimationFrame(g)};requestAnimationFrame(g)},M=(e,x,y)=>e.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y}));const b=document.querySelector('.ascii-art');S(p=>M(b,innerWidth*(.15+.7*p),innerHeight*(.5+.25*Math.sin(p*6))),2200)`,every:4200,
prompt:o=>`Create a "Live ASCII art" effect in plain HTML, CSS and JavaScript with no libraries. Fill a box with a grid of monospace characters about ${Math.round(12*o.size)}px tall, ${o.color} on black. Choose each character from " .:-=+*#%@" by the brightness of that spot. By default draw an animated scene in code: a slowly turning lit moon with craters, a few twinkling stars, and a rippling reflection on the sea. If the element has a data-image attribute, use that same-site picture instead. Moving the pointer sends circular ripples through the characters that fade out. Update about 25 times a second at ${o.speed}x speed, pause while off screen, refit on resize, and show one still frame when the device asks for reduced motion.`},

{id:'falling-letters',name:'Falling letters',cat:'Text',level:'Advanced',color:'#ff9478',fill:true,
desc:'Tap and the headline collapses into a pile you can sweep around. Tap again and it puts itself back.',
html:`<div class="falling-letters">Nothing stays up forever</div>`,
css:o=>`.falling-letters {
  --gravity: ${Math.round(2400*o.speed)};
  position: relative;
  height: 420px;
  box-sizing: border-box;
  padding: 7% 6%;
  overflow: hidden;
  background: #0b1590;
  color: ${o.color};
  font: 800 calc(clamp(54px, 10.5vw, 104px) * ${+(o.size).toFixed(2)})/1 system-ui, sans-serif;
  letter-spacing: -.03em;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  touch-action: pan-y;
}
.falling-letters .word { display: inline-block; white-space: nowrap; }
.falling-letters .word span { display: inline-block; transform-origin: 50% 56%; will-change: transform; }`,
js:`document.querySelectorAll('.falling-letters').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gravity = +getComputedStyle(box).getPropertyValue('--gravity');

  // Split the text into letters, keeping words together
  const text = box.textContent.trim();
  box.textContent = '';
  box.tabIndex = 0;
  box.setAttribute('role', 'button');
  box.setAttribute('aria-label', text + '. Press to drop or restore the letters');
  const letters = [];
  text.split(/\\s+/).forEach((word, n) => {
    if (n) box.append(' ');
    const wrap = box.appendChild(document.createElement('span'));
    wrap.className = 'word';
    wrap.setAttribute('aria-hidden', 'true');
    for (const ch of word) {
      const el = wrap.appendChild(document.createElement('span'));
      el.textContent = ch;
      letters.push({ el, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, wait: 0 });
    }
  });

  let W, H, down = false, running = false, last = 0, quiet = 0;
  function measure() {
    W = box.clientWidth;
    H = box.clientHeight;
    for (const l of letters) {
      l.r = Math.max(l.el.offsetWidth * .5, l.el.offsetHeight * .31) * 1.06;
      l.hx = l.el.offsetLeft + l.el.offsetWidth / 2;
      l.hy = l.el.offsetTop + l.el.offsetHeight * .56;
      if (!down) { l.x = l.hx; l.y = l.hy; }
    }
  }

  function fall(dt) {
    for (const l of letters) {
      if ((l.wait -= dt) > 0) continue;
      l.vy += gravity * dt;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.a += l.va * dt;
      if (l.x < l.r) { l.x = l.r; l.vx = Math.abs(l.vx) * .5; }
      if (l.x > W - l.r) { l.x = W - l.r; l.vx = -Math.abs(l.vx) * .5; }
      if (l.y > H - l.r * 1.25) {
        l.y = H - l.r * 1.25;
        l.vy = l.vy > 90 ? -l.vy * .36 : 0;
        l.vx *= .96;
        l.va = l.vx / l.r;
      }
    }
    // Push overlapping letters apart and pass on their speed
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < letters.length; i++) for (let j = i + 1; j < letters.length; j++) {
      const p = letters[i], q = letters[j];
      if (p.wait > 0 || q.wait > 0) continue;
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
      const over = p.r + q.r - d;
      if (over <= 0) continue;
      const nx = dx / d, ny = dy / d;
      p.x -= nx * over * .5; p.y -= ny * over * .5;
      q.x += nx * over * .5; q.y += ny * over * .5;
      const hit = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
      if (hit < 0) {
        const k = hit * .6;
        p.vx += k * nx; p.vy += k * ny;
        q.vx -= k * nx; q.vy -= k * ny;
        p.va = p.va * .9 + p.vx / p.r * .1;
        q.va = q.va * .9 + q.vx / q.r * .1;
      }
    }
  }

  function rise(dt) {
    const k = 1 - Math.exp(-dt * 9);
    for (const l of letters) {
      l.x += (l.hx - l.x) * k;
      l.y += (l.hy - l.y) * k;
      l.a -= l.a * k;
    }
  }

  function frame(ms) {
    const dt = Math.min(.032, (ms - last) / 1000 || .016);
    last = ms;
    for (let n = 0; n < 4; n++) down ? fall(dt / 4) : rise(dt / 4);
    let moving = 0;
    for (const l of letters) {
      l.el.style.transform = \`translate(\${l.x - l.hx}px, \${l.y - l.hy}px) rotate(\${l.a}rad)\`;
      moving += down ? (l.wait > 0 ? 99 : Math.hypot(l.vx, l.vy)) : Math.hypot(l.x - l.hx, l.y - l.hy);
    }
    quiet = moving < letters.length * (down ? 14 : .1) ? quiet + 1 : 0;
    running = quiet < 30;
    if (running) requestAnimationFrame(frame);
  }
  function wake() {
    quiet = 0;
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  }

  function toggle() {
    if (calm) return;
    if (!down) measure();
    down = !down;
    for (const l of letters) {
      l.a = Math.atan2(Math.sin(l.a), Math.cos(l.a));
      l.vx = (Math.random() - .5) * 260;
      l.vy = -Math.random() * 160;
      l.va = (Math.random() - .5) * 7;
      l.wait = Math.random() * .45;
    }
    wake();
  }
  box.addEventListener('click', toggle);
  box.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
  });
  box.addEventListener('pointermove', e => {   // sweep the pile
    if (!down) return;
    const b = box.getBoundingClientRect();
    for (const l of letters) {
      const dx = l.x - (e.clientX - b.left), dy = l.y - (e.clientY - b.top), d = Math.hypot(dx, dy) || 1;
      if (d < l.r + 34) {
        l.vx += dx / d * 220;
        l.vy += dy / d * 220 - 60;
        wake();
      }
    }
  });
  addEventListener('resize', () => {
    letters.forEach(l => l.el.style.transform = '');
    down = false;
    measure();
  });
  measure();
});`,
play:`document.querySelector('.falling-letters').dispatchEvent(new MouseEvent('click',{clientX:innerWidth*(.2+Math.random()*.6),clientY:innerHeight*(.25+Math.random()*.5)}))`,every:3400,
prompt:o=>`Create a "Falling letters" text effect in plain HTML, CSS and JavaScript with no libraries. Split a large ${o.color} headline into letters without breaking words across lines. On click or tap, each letter drops after a short random delay with gravity of ${Math.round(2400*o.speed)} pixels per second squared, bounces a little on the floor, bumps into other letters as circles, rolls, and settles in a pile. Moving the pointer through the pile sweeps letters aside. A second click sends every letter smoothly back to its place. Stop the animation loop once everything is still, support Enter and Space, keep the full sentence readable for screen readers, and leave the headline still when the device asks for reduced motion.`},

{id:'press-burst',name:'Press burst',cat:'Button clicks',level:'Easy',center:true,color:'#ff9478',
desc:'The button tips toward your finger, springs back, and throws lines from the spot you pressed.',
html:`<button class="press-burst">Add to cart</button>`,
css:o=>`.press-burst {
  --color: ${o.color};
  --time: ${Math.round(620/o.speed)}ms;
  --size: ${+(o.size).toFixed(1)};
  position: relative;
  border: 0;
  border-radius: calc(12px * var(--size));
  padding: calc(20px * var(--size)) calc(38px * var(--size));
  background: var(--color);
  color: ${dark(o.color)?'#ffffff':'#000000'};
  font: 700 calc(21px * var(--size))/1.2 system-ui, sans-serif;
  cursor: pointer;
  touch-action: manipulation;
  transform: perspective(500px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) scale(var(--press, 1));
  transition: transform var(--time) cubic-bezier(.25, 2.6, .45, 1);
}
.press-burst.down { --press: .93; transition-duration: 90ms; transition-timing-function: ease-out; }
.press-burst i {
  position: absolute;
  left: var(--x);
  top: var(--y);
  width: calc(26px * var(--size));
  height: calc(6px * var(--size));
  margin-top: calc(-3px * var(--size));
  border-radius: 9px;
  background: var(--color);
  pointer-events: none;
  z-index: -1;
  transform-origin: 0 50%;
  animation: press-burst var(--time) linear both;
}
@keyframes press-burst {
  from { transform: rotate(var(--a)) translateX(calc(30px * var(--size))) scaleX(.2); }
  45%  { transform: rotate(var(--a)) translateX(calc(var(--d) * var(--size) * .7)) scaleX(1.4); opacity: 1; }
  to   { transform: rotate(var(--a)) translateX(calc(var(--d) * var(--size))) scaleX(0); opacity: 0; }
}
.press-burst:focus-visible { outline: 3px solid var(--color); outline-offset: 5px; }
@media (prefers-reduced-motion: reduce) {
  .press-burst { transform: none; transition: none; }
  .press-burst i { display: none; }
}`,
js:`document.querySelectorAll('.press-burst').forEach(btn => {
  const LINES = 14;

  function burst(x, y) {
    for (let n = 0; n < LINES; n++) {
      const line = document.createElement('i');
      line.style.setProperty('--x', x + 'px');
      line.style.setProperty('--y', y + 'px');
      line.style.setProperty('--a', (360 / LINES) * n + Math.random() * 14 + 'deg');
      line.style.setProperty('--d', 110 + Math.random() * 70 + 'px');
      line.addEventListener('animationend', () => line.remove());
      btn.append(line);
    }
  }

  btn.addEventListener('pointerdown', e => {
    const r = btn.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    btn.style.setProperty('--ry', (x / r.width - .5) * 34 + 'deg');
    btn.style.setProperty('--rx', (.5 - y / r.height) * 34 + 'deg');
    btn.classList.add('down');
    burst(x, y);
  });

  const release = () => {
    btn.classList.remove('down');
    btn.style.setProperty('--rx', '0deg');
    btn.style.setProperty('--ry', '0deg');
  };
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => btn.addEventListener(t, release));

  // Keyboard presses have no position, so burst from the middle
  btn.addEventListener('click', e => {
    if (e.detail === 0) burst(btn.offsetWidth / 2, btn.offsetHeight / 2);
  });
});`,
play:`const b=document.querySelector('.press-burst'),r=b.getBoundingClientRect();b.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.left+r.width*(.15+Math.random()*.7),clientY:r.top+r.height*.6}));setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup')),150)`,every:1700,
prompt:o=>`Create a button click effect called "Press burst" in plain HTML, CSS and JavaScript with no libraries. When pressed, the button tilts in 3D toward the exact point that was pressed and shrinks slightly, then springs back past its resting position over ${Math.round(620/o.speed)}ms when released. At the same moment, 14 short rounded lines shoot outward in all directions from the press point, getting shorter and fading as they go. The button and lines are ${o.color} with ${dark(o.color)?'white':'dark'} text, at ${Math.round(o.size*100)}% of a normal large button size. It must work with mouse, touch and keyboard, and skip the motion when the device asks for reduced motion.`},

{id:'ripple-swap',name:'Ripple swap',cat:'Transitions',level:'Easy',color:'#ff9478',
desc:'Tap anywhere and the next section opens from that exact point, behind a ring of color.',
html:`<div class="ripple-swap" tabindex="0" role="button" aria-label="Show next section">
  <section><h2>Morning</h2></section>
  <section><h2>Midday</h2></section>
  <section><h2>Midnight</h2></section>
</div>`,
css:o=>`.ripple-swap {
  --ring: ${o.color};
  --time: ${Math.round(1100/o.speed)};   /* milliseconds */
  --gap: ${Math.round(170*o.size)};     /* thickness of the ring */
  position: relative;
  height: 100vh;
  overflow: hidden;
  cursor: pointer;
}
.ripple-swap > * {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}
.ripple-swap > .ring { background: var(--ring); }
.ripple-swap h2 {
  margin: 0;
  font: 800 clamp(44px, 13vw, 130px)/1 system-ui, sans-serif;
  letter-spacing: -0.05em;
}
.ripple-swap section:nth-of-type(1) { background: #0b1590; color: #ffffff; z-index: 1; }
.ripple-swap section:nth-of-type(2) { background: #000000; color: #ffffff; }
.ripple-swap section:nth-of-type(3) { background: #1f2ed1; color: #ffffff; }`,
js:`document.querySelectorAll('.ripple-swap').forEach(box => {
  const pages = [...box.querySelectorAll('section')];
  const ring = box.appendChild(document.createElement('div'));
  ring.className = 'ring';
  let now = 0, busy = false;

  async function swap(x, y) {
    if (busy) return;
    busy = true;
    const css = getComputedStyle(box);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const time = calm ? 1 : +css.getPropertyValue('--time');
    const gap = +css.getPropertyValue('--gap');
    const w = box.clientWidth, h = box.clientHeight;
    const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
    const next = pages[(now + 1) % pages.length];
    const circle = r => \`circle(\${r}px at \${x}px \${y}px)\`;
    const grow = (el, radii, offset) => el.animate(
      { clipPath: radii.map(circle), offset },
      { duration: time, easing: 'cubic-bezier(.6, 0, .2, 1)', fill: 'both' }
    );
    ring.style.zIndex = 2;
    next.style.zIndex = 3;
    const a = grow(ring, [0, far + gap], [0, 1]);
    const b = grow(next, [0, 0, far], [0, gap / (far + gap), 1]);
    await b.finished;
    pages[now].style.zIndex = 0;
    next.style.zIndex = 1;
    ring.style.zIndex = -1;
    a.cancel();
    b.cancel();
    now = (now + 1) % pages.length;
    busy = false;
  }

  box.addEventListener('click', e => {
    const r = box.getBoundingClientRect();
    swap(e.clientX - r.left, e.clientY - r.top);
  });
  box.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    swap(box.clientWidth / 2, box.clientHeight / 2);
  });
});`,
play:`const b=document.querySelector('.ripple-swap');b.dispatchEvent(new MouseEvent('click',{clientX:innerWidth*(.2+Math.random()*.6),clientY:innerHeight*(.25+Math.random()*.5)}))`,every:2600,
prompt:o=>`Create a section transition called "Ripple swap" in plain HTML, CSS and JavaScript with no libraries. A full-height box holds several full-size sections stacked on top of each other. When the visitor clicks or taps, the next section is revealed by a circular clip-path growing from the exact click point until it covers the box. A ring of ${o.color}, about ${Math.round(170*o.size)}px thick, grows just ahead of it. The reveal takes ${Math.round(1100/o.speed)}ms and eases in and out. Ignore clicks while it is running, loop back to the first section, support Enter and Space, and switch instantly when the device asks for reduced motion.`},

{id:'pixel-dissolve',name:'Pixel dissolve',cat:'Pixel and retro',level:'Easy',color:'#ffffff',fill:true,
desc:'The picture breaks into big square pixels from where you tap, and the next one shows through.',
html:`<div class="pixel-dissolve" role="button" tabindex="0" aria-label="Show next picture"></div>`,
css:o=>`.pixel-dissolve {
  /* Swap these for your own: url("one.jpg"), in the same shape as the box */
  --picture-1:
    radial-gradient(circle at 30% 40%, #ff9478 0 15%, transparent 15.4%),
    radial-gradient(ellipse 80% 50% at 80% 108%, #000 0 99%, transparent),
    linear-gradient(#0b1590, #2a3be0);
  --picture-2:
    radial-gradient(circle at 72% 100%, #000 0 26%, #0b1590 26.4% 44%, #2a3be0 44.4% 62%, transparent 62.4%),
    linear-gradient(#ff9478, #ffb8a4);
  --picture-3:
    radial-gradient(circle at 57% 42%, #000 0 20%, transparent 20.4%),
    radial-gradient(circle at 50% 48%, #ffffff 0 24%, transparent 24.4%),
    linear-gradient(#000, #0b1590);
  --flash: ${o.color};
  --pixel: ${Math.round(38*o.size)};    /* pixel size */
  --time: ${Math.round(1000/o.speed)};  /* milliseconds */
  position: relative;
  height: 420px;
  overflow: hidden;
  cursor: pointer;
  background: var(--picture-1);
}
.pixel-dissolve i { position: absolute; pointer-events: none; }`,
js:`document.querySelectorAll('.pixel-dissolve').forEach(box => {
  const PICTURES = 3;
  let now = 1, busy = false;

  async function swap(x, y) {
    if (busy) return;
    const css = getComputedStyle(box);
    const next = now % PICTURES + 1;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      busy = true;
      const w = box.clientWidth, h = box.clientHeight;
      const time = +css.getPropertyValue('--time');
      const flash = css.getPropertyValue('--flash');
      const cols = Math.ceil(w / css.getPropertyValue('--pixel'));
      const rows = Math.ceil(h / css.getPropertyValue('--pixel'));
      const cw = w / cols, ch = h / rows;
      const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
      const cover = document.createDocumentFragment();
      const done = [];

      // Cover the box with squares that each show their part of the old picture
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const bit = cover.appendChild(document.createElement('i'));
        bit.style.cssText = \`left:\${c * cw}px; top:\${r * ch}px; width:\${cw + .6}px; height:\${ch + .6}px;
          background:var(--picture-\${now}); background-size:\${w}px \${h}px; background-position:\${-c * cw}px \${-r * ch}px\`;
        const away = Math.hypot((c + .5) * cw - x, (r + .5) * ch - y) / far;
        done.push([bit, (away * .6 + Math.random() * .4) * time]);
      }
      box.append(cover);
      box.style.background = \`var(--picture-\${next})\`;

      await Promise.all(done.map(([bit, delay]) => {
        const colored = \`inset 0 0 0 99px \${flash}\`;
        return bit.animate(
          [{ boxShadow: colored, opacity: 1 }, { boxShadow: colored, opacity: 0 }],
          { duration: 130, delay, easing: 'steps(1, end)', fill: 'forwards' }
        ).finished;
      }));
      done.forEach(([bit]) => bit.remove());
      busy = false;
    }
    box.style.background = \`var(--picture-\${next})\`;
    now = next;
  }

  box.addEventListener('click', e => {
    const r = box.getBoundingClientRect();
    swap(e.clientX - r.left, e.clientY - r.top);
  });
  box.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    swap(box.clientWidth / 2, box.clientHeight / 2);
  });
});`,
play:`document.querySelector('.pixel-dissolve').dispatchEvent(new MouseEvent('click',{clientX:innerWidth*(.2+Math.random()*.6),clientY:innerHeight*(.25+Math.random()*.5)}))`,every:2600,
prompt:o=>`Create a "Pixel dissolve" picture transition in plain HTML, CSS and JavaScript with no libraries. Clicking or tapping the picture covers it with a grid of squares about ${Math.round(38*o.size)}px wide that each show their own part of the old picture, and puts the next picture underneath. The squares then flash ${o.color} for 130ms and vanish one by one, starting near the click and spreading outward with some randomness, over about ${Math.round(1000/o.speed)}ms. Loop through three pictures, ignore clicks while it is running, support Enter and Space, and switch instantly when the device asks for reduced motion.`},

{id:'blind-reveal',name:'Blind reveal',cat:'Scroll',level:'Easy',color:'#080e52',scroll:true,
desc:'A picture turns open slat by slat as you scroll, like window blinds.',
html:`<div class="blind-reveal" role="img" aria-label="Moon over hills"></div>`,
css:o=>`.blind-reveal {
  /* Swap this for your own picture: url("photo.jpg") */
  --image:
    radial-gradient(circle at 68% 42%, #ff9478 0 12%, transparent 12.4%),
    radial-gradient(ellipse 75% 46% at 12% 106%, #000000 0 99%, transparent),
    radial-gradient(ellipse 80% 48% at 92% 108%, #080e52 0 99%, transparent),
    linear-gradient(#0b1590, #1f2ed1);
  --back: ${o.color};
  --slat: ${Math.round(44*o.size)};     /* slat height in pixels */
  --speed: ${o.speed};   /* higher opens sooner */
  height: 380px;
  background: var(--back);
  overflow: hidden;
}
.blind-reveal i {
  display: block;
  background-image: var(--image);
  will-change: transform;
}`,
js:`document.querySelectorAll('.blind-reveal').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const speed = +css.getPropertyValue('--speed');
  const count = Math.max(3, Math.round(box.clientHeight / css.getPropertyValue('--slat')));
  const slats = Array.from({ length: count }, (_, n) => {
    const slat = box.appendChild(document.createElement('i'));
    slat.style.height = 100 / count + '%';
    slat.style.backgroundSize = \`100% \${count * 100}%\`;
    slat.style.backgroundPosition = \`0 \${n / (count - 1) * 100}%\`;
    return slat;
  });

  let waiting = false;
  function draw() {
    waiting = false;
    const r = box.getBoundingClientRect();
    // 0 when the picture enters the screen, 1 when it is centered
    const travel = (innerHeight + r.height) / 2;
    const seen = calm ? 9 : (innerHeight - r.top) / travel * speed;
    slats.forEach((slat, n) => {
      const open = Math.min(1, Math.max(0, (seen - .35 - n / count * .35) / .3));
      const ease = 1 - (1 - open) ** 3;
      slat.style.transform = \`perspective(700px) rotateX(\${(1 - ease) * -90}deg)\`;
    });
  }
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  draw();
});`,
play:`const m=document.documentElement.scrollHeight-innerHeight,t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/2600);scrollTo(0,m*(.5-.5*Math.cos(p*Math.PI*(LOOP?2:1))));p<1&&requestAnimationFrame(f)};requestAnimationFrame(f)`,every:3400,
prompt:o=>`Create a scroll animation called "Blind reveal" in plain HTML, CSS and JavaScript with no libraries. Cut a picture into horizontal slats about ${Math.round(44*o.size)}px tall, using one element per slat with a shifted background position. Every slat starts turned edge-on (rotateX 90 degrees with perspective) so only the ${o.color} backing shows. As the visitor scrolls the picture from the bottom of the screen to the center, the slats rotate flat one after another from top to bottom until the full picture is visible, and close again when scrolling back. Opening speed is ${o.speed}x. Tie it directly to scroll position, update it with requestAnimationFrame, and show the finished picture when the device asks for reduced motion.`},

{id:'curtain-opening',name:'Curtain opening',cat:'Intro and loading',level:'Advanced',color:'#1f2ed1',fill:true,
desc:'Heavy theater curtains sway, then sweep apart to show your page. The bottom trails behind the top, like real cloth.',
html:`<div class="curtain-intro">
  <section>
    <h2>Good evening</h2>
    <p>Your page takes the stage.</p>
  </section>
</div>`,
css:o=>`.curtain-intro {
  --cloth: ${o.color};
  --hem: #ff9478;
  --time: ${Math.round(3200/o.speed)};   /* milliseconds */
  --fold: ${Math.round(58*o.size)};     /* width of one fold, in pixels */
  position: relative;
  height: 420px;
  overflow: hidden;
  background: #000;
}
.curtain-intro section {
  height: 100%;
  display: grid;
  place-content: center;
  text-align: center;
  color: #fff;
  background: radial-gradient(ellipse 60% 75% at 50% 45%, #0b1590, #000);
}
.curtain-intro h2 {
  margin: 0;
  color: #ff9478;
  font: 800 clamp(40px, 10vw, 110px)/1 system-ui, sans-serif;
  letter-spacing: -.04em;
}
.curtain-intro p { margin: 14px 0 0; font: 500 clamp(16px, 2.4vw, 22px)/1.4 system-ui, sans-serif; }
.curtain-intro canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }`,
js:`document.querySelectorAll('.curtain-intro').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frameId = 0, canvas;

  // Any CSS color to [r, g, b]
  const rgb = color => {
    const c = document.createElement('canvas').getContext('2d');
    c.fillStyle = color;
    c.fillRect(0, 0, 1, 1);
    return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const lit = (c, k) => 'rgb(' + c.map(v => Math.min(255, v * k + Math.max(0, k - 1) * 40)).join() + ')';

  function open() {
    if (calm) return;
    cancelAnimationFrame(frameId);
    canvas ??= document.createElement('canvas');
    box.append(canvas);
    const css = getComputedStyle(box);
    const cloth = rgb(css.getPropertyValue('--cloth').trim());
    const hem = rgb(css.getPropertyValue('--hem').trim());
    const time = +css.getPropertyValue('--time');
    const w = box.clientWidth, h = box.clientHeight;
    const dpr = Math.min(2, devicePixelRatio);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    const half = w / 2 + 8;
    const folds = Math.max(3, Math.round(half / css.getPropertyValue('--fold')));
    const SLICES = folds * 7, ROWS = 16;
    const start = performance.now();

    function frame(now) {
      const t = Math.max(0, (now - start) / time);

      // Where a thread of the cloth hangs: u is 0 at the wall and 1 at the middle, v is 0 at the top
      const hang = (u, v) => {
        const p = Math.min(1, Math.max(0, (t - .18 - v * v * .22) / .6));
        const go = p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
        const sway = Math.sin(t * 11 + u * 5 - v * 2.4) * v * (5 + 16 * Math.sin(p * Math.PI));
        return u * half * (1 - .78 * go) - half * .3 * go + sway * u;
      };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const side of [1, -1]) {
        ctx.setTransform(dpr * side, 0, 0, dpr, side < 0 ? w * dpr : 0, 0);
        for (let i = 0; i < SLICES; i++) {
          const a = i / SLICES, b = (i + 1) / SLICES;
          const wave = Math.cos((i + .5) / 7 * Math.PI * 2);
          const shade = .5 + wave * .36 + (wave > .8 ? .35 : 0);
          const strip = (from, to, color) => {
            ctx.beginPath();
            for (let r = 0; r <= ROWS; r++) { const v = from + (to - from) * r / ROWS; ctx.lineTo(hang(a, v), v * h); }
            for (let r = ROWS; r >= 0; r--) { const v = from + (to - from) * r / ROWS; ctx.lineTo(hang(b, v) + .8, v * h); }
            ctx.fillStyle = lit(color, shade);
            ctx.fill();
          };
          strip(0, 1, cloth);
          strip(.93, .965, hem);
        }
      }
      if (t < 1.02) frameId = requestAnimationFrame(frame);
      else canvas.remove();
    }
    frame(start);
  }

  open();
  box.addEventListener('replay', open);   // box.dispatchEvent(new Event('replay')) plays it again
});`,
play:`performance.now()>1500&&document.querySelector('.curtain-intro').dispatchEvent(new Event('replay'))`,every:5200,
prompt:o=>`Create a "Curtain opening" page intro in plain HTML, CSS and JavaScript with no libraries. Two theater curtains in ${o.color} cover a section, drawn on a canvas as vertical folds about ${Math.round(58*o.size)}px wide with soft light and shadow and a #ff9478 band near the hem. They sway for a moment, then sweep to both sides. The bottom of the cloth trails behind the top, and the folds bunch up as they move. The whole intro takes ${Math.round(3200/o.speed)}ms, then the canvas is removed so the page is usable. Let a custom "replay" event play it again, and show the page straight away when the device asks for reduced motion.`},

{id:'counter-burst',name:'Counter burst',cat:'Intro and loading',level:'Advanced',color:'#ff9478',fill:true,
desc:'A loading number races to 100, shakes, then shatters into pieces and blows a hole through to your page.',
html:`<div class="counter-burst">
  <section>
    <h2>You made it</h2>
    <p>This is your page.</p>
  </section>
</div>`,
css:o=>`.counter-burst {
  --color: ${o.color};
  --back: #000;
  --time: ${Math.round(1900/o.speed)};   /* how long the count takes, in milliseconds */
  --size: ${o.size};
  position: relative;
  height: 420px;
  overflow: hidden;
  background: #0b1590;
}
.counter-burst section {
  height: 100%;
  display: grid;
  place-content: center;
  text-align: center;
  color: #fff;
}
.counter-burst h2 {
  margin: 0;
  font: 800 clamp(40px, 10vw, 110px)/1 system-ui, sans-serif;
  letter-spacing: -.04em;
}
.counter-burst p { margin: 14px 0 0; font: 500 clamp(16px, 2.4vw, 22px)/1.4 system-ui, sans-serif; }
.counter-burst canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }`,
js:`document.querySelectorAll('.counter-burst').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frameId = 0, canvas;

  function run() {
    if (calm) return;
    cancelAnimationFrame(frameId);
    canvas ??= document.createElement('canvas');
    box.append(canvas);
    const css = getComputedStyle(box);
    const color = css.getPropertyValue('--color'), back = css.getPropertyValue('--back');
    const time = +css.getPropertyValue('--time');
    const w = box.clientWidth, h = box.clientHeight, cx = w / 2, cy = h / 2;
    const dpr = Math.min(2, devicePixelRatio);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const font = Math.min(w * .42, h * .62) * css.getPropertyValue('--size');
    const start = performance.now();
    let bits, jag, last = start;

    const write = (text, x, y) => {
      ctx.fillStyle = color;
      ctx.font = '800 ' + font + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y);
    };

    // Cut the finished number into small squares and give each one a push
    function shatter() {
      ctx.clearRect(0, 0, w, h);
      write('100', cx, cy);
      const step = Math.max(5, font / 24);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      bits = [];
      for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
        const i = (Math.floor((y + step / 2) * dpr) * canvas.width + Math.floor((x + step / 2) * dpr)) * 4;
        if (!(data[i + 3] > 120)) continue;
        const angle = Math.atan2(y - cy, x - cx) + (Math.random() - .5) * .7;
        const push = 260 + Math.random() * 1100;
        bits.push({ x, y, vx: Math.cos(angle) * push, vy: Math.sin(angle) * push - 160,
          a: 0, va: (Math.random() - .5) * 16, s: step * (.7 + Math.random() * .7) });
      }
      jag = Array.from({ length: 26 }, (_, n) => (n % 2 ? .72 : 1) * (.85 + Math.random() * .3));
    }

    function frame(now) {
      const p = (now - start) / time, dt = Math.min(.04, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (p < 1.16) {
        // Count in uneven sprints, like something really is loading
        const c = Math.min(1, p);
        const n = Math.min(100, Math.floor(100 * (c + Math.sin(c * Math.PI * 4) * .06)));
        const shake = p > 1 ? (p - 1) / .16 * 9 : 0;
        ctx.fillStyle = back;
        ctx.fillRect(0, 0, w, h);
        write(p >= 1 ? '100' : Math.max(0, n), cx + (Math.random() - .5) * shake, cy + (Math.random() - .5) * shake);
        ctx.fillRect(0, h - 6, w * c, 6);
      } else {
        if (!bits) shatter();
        const q = Math.min(1, (p - 1.16) * time / 1100);
        const hole = Math.hypot(cx, cy) * 1.7 * q ** 1.6;
        ctx.fillStyle = back;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        jag.forEach((k, n) => {
          const a = n / jag.length * Math.PI * 2 + q * .4;
          ctx.lineTo(cx + Math.cos(a) * hole * k, cy + Math.sin(a) * hole * k);
        });
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = color;
        for (const b of bits) {
          b.vy += 900 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.a += b.va * dt;
          const s = b.s * (1 - q ** 3), cos = Math.cos(b.a) * dpr, sin = Math.sin(b.a) * dpr;
          ctx.setTransform(cos, sin, -sin, cos, (b.x + b.s / 2) * dpr, (b.y + b.s / 2) * dpr);
          ctx.fillRect(-s / 2, -s / 2, s, s);
        }
        if (q === 1) return canvas.remove();
      }
      frameId = requestAnimationFrame(frame);
    }
    frame(start);
  }

  run();
  box.addEventListener('replay', run);   // box.dispatchEvent(new Event('replay')) plays it again
});`,
play:`performance.now()>1500&&document.querySelector('.counter-burst').dispatchEvent(new Event('replay'))`,every:5400,
prompt:o=>`Create a "Counter burst" loading intro in plain HTML, CSS and JavaScript with no libraries. A canvas covers the section in black and shows a huge ${o.color} number, ${Math.round(o.size*100)}% of normal size, that counts from 0 to 100 in ${Math.round(1900/o.speed)}ms with uneven sprints, plus a thin progress line along the bottom. At 100 it shakes harder and harder, then shatters: sample the number's pixels into small squares that fly outward, spin and fall. At the same time a jagged star-shaped hole opens from the center and shows the page behind. Remove the canvas at the end, let a custom "replay" event play it again, and show the page straight away when the device asks for reduced motion.`},

{id:'shape-grow',name:'Shape grows into page',cat:'Intro and loading',level:'Easy',color:'#ff9478',fill:true,
desc:'A small dot pops in, tumbles into a square, blooms into a flower, then grows until it becomes the page.',
html:`<div class="shape-grow">
  <section>
    <h2>Hello there</h2>
    <p>One small shape became all of this.</p>
  </section>
</div>`,
css:o=>`.shape-grow {
  --color: ${o.color};
  --time: ${Math.round(2800/o.speed)};   /* milliseconds */
  --radius: ${Math.round(62*o.size)};    /* size of the small shape, in pixels */
  position: relative;
  height: 420px;
  overflow: hidden;
  background: #000;
}
.shape-grow section,
.shape-grow .paint { position: absolute; inset: 0; }
.shape-grow .paint { background: var(--color); pointer-events: none; }
.shape-grow section {
  display: grid;
  place-content: center;
  text-align: center;
  color: #fff;
  background: #0b1590;
}
.shape-grow h2 {
  margin: 0;
  font: 800 clamp(40px, 10vw, 110px)/1 system-ui, sans-serif;
  letter-spacing: -.04em;
}
.shape-grow p { margin: 14px 0 0; font: 500 clamp(16px, 2.4vw, 22px)/1.4 system-ui, sans-serif; }`,
js:`document.querySelectorAll('.shape-grow').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const page = box.querySelector('section');
  const paint = document.createElement('div');
  paint.className = 'paint';
  let frameId = 0;

  // 0 before "from", 1 after "to", smooth in between
  const step = (p, from, to) => {
    const x = Math.min(1, Math.max(0, (p - from) / (to - from)));
    return x * x * (3 - 2 * x);
  };

  function run() {
    if (calm) return;
    cancelAnimationFrame(frameId);
    box.append(paint);
    const css = getComputedStyle(box);
    const time = +css.getPropertyValue('--time'), radius = +css.getPropertyValue('--radius');
    const cx = box.clientWidth / 2, cy = box.clientHeight / 2;
    const start = performance.now();

    function frame(now) {
      const p = Math.min(1, (now - start) / time);
      const square = step(p, .2, .36), flower = step(p, .42, .6), grow = step(p, .7, 1) ** 2.2;
      const pop = Math.min(1, p / .16);
      const spring = 1 + 2.7 * (pop - 1) ** 3 + 1.7 * (pop - 1) ** 2;
      const squash = 1 - .3 * Math.sin(square * Math.PI) - .3 * Math.sin(flower * Math.PI) - .25 * Math.sin(step(p, .62, .74) * Math.PI);
      const size = radius * spring * squash + grow * Math.hypot(cx, cy) * 1.6;
      const turn = square * Math.PI / 2 + flower * 2.5 + grow * 1.2;

      const points = [];
      for (let n = 0; n < 90; n++) {
        const a = n / 90 * Math.PI * 2;
        const toSquare = .86 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
        const toFlower = 1 + .26 * Math.cos(a * 6);
        let r = 1 + (toSquare - 1) * square;
        r += (toFlower - r) * flower;
        points.push((cx + Math.cos(a + turn) * r * size).toFixed(1) + 'px ' + (cy + Math.sin(a + turn) * r * size).toFixed(1) + 'px');
      }
      page.style.clipPath = paint.style.clipPath = 'polygon(' + points.join() + ')';
      paint.style.opacity = 1 - step(p, .78, .96);

      if (p < 1) return frameId = requestAnimationFrame(frame);
      page.style.clipPath = '';
      paint.remove();
    }
    frame(start);
  }

  run();
  box.addEventListener('replay', run);   // box.dispatchEvent(new Event('replay')) plays it again
});`,
play:`performance.now()>1500&&document.querySelector('.shape-grow').dispatchEvent(new Event('replay'))`,every:4800,
prompt:o=>`Create a "Shape grows into page" intro in plain HTML, CSS and JavaScript with no libraries. On a black background, a ${o.color} dot with a radius of ${Math.round(62*o.size)}px pops in with a little overshoot, tumbles a quarter turn into a square, then spins and blooms into a six-petal flower, squashing slightly at each change. Finally the flower keeps turning and grows until it covers the box, while its color fades to show the real page inside it. Build the outline from 90 points and set it as a clip-path polygon on every frame. The whole intro takes ${Math.round(2800/o.speed)}ms. Let a custom "replay" event play it again, and show the page straight away when the device asks for reduced motion.`},

{id:'logo-draw',name:'Logo draws itself',cat:'Intro and loading',level:'Easy',color:'#ff9478',fill:true,
desc:'A glowing pen traces your logo line by line, then the logo hops to the corner and the page slides up under it.',
html:`<div class="logo-draw">
  <!-- Swap these paths for the outline of your own logo -->
  <svg viewBox="0 0 120 120" role="img" aria-label="Your logo">
    <path d="M60 8 A52 52 0 1 1 23.2 23.2"/>
    <path d="M34 82 V44 L60 70 L86 44 V82"/>
    <path d="M52 92 H68"/>
  </svg>
  <section>
    <h2>Drawn for you</h2>
    <p>The logo stays, the page arrives.</p>
  </section>
</div>`,
css:o=>`.logo-draw {
  --color: ${o.color};
  --time: ${Math.round(2200/o.speed)};   /* drawing time in milliseconds */
  --logo: ${Math.round(190*o.size)}px;   /* logo size while it is drawn */
  position: relative;
  height: 420px;
  overflow: hidden;
  background: #000;
}
.logo-draw svg {
  position: absolute;
  z-index: 1;
  left: 24px;   /* where the logo ends up */
  top: 20px;
  width: 56px;
  height: 56px;
  overflow: visible;
  transform-origin: 0 0;
}
.logo-draw path {
  fill: none;
  stroke: var(--color);
  stroke-width: 9;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.logo-draw circle { fill: #fff; filter: drop-shadow(0 0 5px #fff) drop-shadow(0 0 12px var(--color)); }
.logo-draw section {
  height: 100%;
  display: grid;
  place-content: center;
  text-align: center;
  color: #fff;
  background: #0b1590;
}
.logo-draw h2 {
  margin: 0;
  font: 800 clamp(40px, 9vw, 100px)/1 system-ui, sans-serif;
  letter-spacing: -.04em;
}
.logo-draw p { margin: 14px 0 0; font: 500 clamp(16px, 2.4vw, 22px)/1.4 system-ui, sans-serif; }`,
js:`document.querySelectorAll('.logo-draw').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = box.querySelector('svg'), page = box.querySelector('section');
  const paths = [...svg.querySelectorAll('path')];
  const lengths = paths.map(path => path.getTotalLength());
  const total = lengths.reduce((a, b) => a + b, 0);
  const pen = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  pen.setAttribute('r', 5);
  let frameId = 0;

  function run() {
    if (calm) return;
    cancelAnimationFrame(frameId);
    svg.append(pen);
    const css = getComputedStyle(box);
    const time = +css.getPropertyValue('--time'), MOVE = 1000;
    const zoom = parseFloat(css.getPropertyValue('--logo')) / svg.clientWidth;
    const midX = (box.clientWidth - svg.clientWidth * zoom) / 2 - 24;
    const midY = (box.clientHeight - svg.clientHeight * zoom) / 2 - 20;
    const start = performance.now();

    function frame(now) {
      // Part 1: draw one path after another with the pen on the tip
      const p = Math.min(1, (now - start) / time);
      let ink = (p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2) * total;
      paths.forEach((path, n) => {
        const drawn = Math.min(lengths[n], Math.max(0, ink));
        path.style.strokeDasharray = lengths[n] + ' 999';
        path.style.strokeDashoffset = lengths[n] - drawn;
        path.style.opacity = drawn > 0 ? 1 : 0;
        if (drawn > 0 && ink >= 0) {
          const tip = path.getPointAtLength(drawn);
          pen.setAttribute('cx', tip.x);
          pen.setAttribute('cy', tip.y);
        }
        ink -= lengths[n];
      });

      // Part 2: the logo crouches, hops to its corner, and pulls the page up
      const q = Math.min(1, Math.max(0, (now - start - time - 120) / MOVE));
      const go = q < .22 ? 0 : 1 - (1 - (q - .22) / .78) ** 4;
      const crouch = q < .22 ? Math.sin(q / .22 * Math.PI) * .14 : 0;
      const size = zoom + (1 - zoom) * go;
      const w = svg.clientWidth * zoom;
      pen.style.opacity = q > 0 ? 0 : 1;
      svg.style.transform = 'translate(' + (midX * (1 - go) - crouch * w * .5) + 'px,' + (midY * (1 - go) + crouch * w) + 'px) '
        + 'scale(' + size * (1 + crouch) + ',' + size * (1 - crouch) + ')';
      page.style.transform = 'translateY(' + (1 - go) * 101 + '%)';

      if (q < 1) return frameId = requestAnimationFrame(frame);
      svg.style.transform = page.style.transform = '';
      pen.remove();
    }
    frame(start);
  }

  run();
  box.addEventListener('replay', run);   // box.dispatchEvent(new Event('replay')) plays it again
});`,
play:`performance.now()>1500&&document.querySelector('.logo-draw').dispatchEvent(new Event('replay'))`,every:5200,
prompt:o=>`Create a "Logo draws itself" page intro in plain HTML, CSS and JavaScript with no libraries. An inline SVG logo made of a few ${o.color} stroked paths sits in the middle of a black box, ${Math.round(190*o.size)}px wide. The paths are drawn one after another over ${Math.round(2200/o.speed)}ms using stroke-dashoffset, with a small glowing white dot riding on the tip of the line. When it is finished, the logo crouches, then hops and shrinks into the top left corner, while the page slides up from below at the same time. Let a custom "replay" event play it again, and show the finished page and logo straight away when the device asks for reduced motion.`},

{id:'bending-grid',name:'Bending grid',cat:'Backgrounds',level:'Advanced',color:'#ff9478',fill:true,
desc:'A flat grid that bulges around your pointer like stretched rubber. Tap to send a shock wave through it.',
html:`<div class="bending-grid"></div>`,
css:o=>`.bending-grid {
  --glow: ${o.color};      /* line color near the pointer */
  --line: #2a37c8;      /* line color everywhere else */
  --cell: ${Math.round(36*o.size)};         /* square size in pixels */
  --speed: ${o.speed};
  position: relative;
  height: 420px;
  overflow: hidden;
  background: #000;
  touch-action: pan-y;
}
.bending-grid canvas { position: absolute; inset: 0; width: 100%; height: 100%; }`,
js:`document.querySelectorAll('.bending-grid').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const glow = css.getPropertyValue('--glow'), line = css.getPropertyValue('--line');
  const cell = +css.getPropertyValue('--cell'), speed = +css.getPropertyValue('--speed');
  const canvas = box.appendChild(document.createElement('canvas'));
  const ctx = canvas.getContext('2d');
  const REACH = 170, PUSH = 62;
  let w, h, cols, rows, points, running = false, last = 0;
  const mouse = { x: 0, y: 0, on: 0, want: 0 };

  function build() {
    const dpr = Math.min(2, devicePixelRatio);
    w = box.clientWidth;
    h = box.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(w / cell) + 3;
    rows = Math.ceil(h / cell) + 3;
    points = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const hx = (c - 1) * cell, hy = (r - 1) * cell;
      points.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0 });
    }
    wake();
  }

  // Every crossing is tied to its home by a spring and pushed away by the pointer
  function move(dt) {
    let energy = 0;
    mouse.on += (mouse.want - mouse.on) * Math.min(1, dt * 8);
    for (const p of points) {
      const dx = p.hx - mouse.x, dy = p.hy - mouse.y, d = Math.hypot(dx, dy) || 1;
      const push = d < REACH ? (1 - d / REACH) ** 1.5 * PUSH * mouse.on * Math.min(1, d / 20) : 0;
      const tx = p.hx + dx / d * push, ty = p.hy + dy / d * push;
      p.vx += ((tx - p.x) * 190 - p.vx * 9) * dt;
      p.vy += ((ty - p.y) * 190 - p.vy * 9) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      energy += Math.abs(p.vx) + Math.abs(p.vy);
    }
    return energy / points.length;
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const light = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 60 + 200 * mouse.on);
    light.addColorStop(0, mouse.on > .02 ? glow : line);
    light.addColorStop(1, line);
    ctx.strokeStyle = light;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const thread = (count, at) => {   // one smooth line through a row or column
      ctx.moveTo(at(0).x, at(0).y);
      for (let n = 1; n < count - 1; n++) {
        const a = at(n), b = at(n + 1);
        ctx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
      }
    };
    for (let r = 0; r < rows; r++) thread(cols, n => points[r * cols + n]);
    for (let c = 0; c < cols; c++) thread(rows, n => points[n * cols + c]);
    ctx.stroke();
  }

  function frame(now) {
    const dt = Math.min(.032, (now - last) / 1000) * speed;
    last = now;
    const energy = Math.max(move(dt / 2), move(dt / 2));
    draw();
    running = energy > .05 || Math.abs(mouse.want - mouse.on) > .01;
    if (running) requestAnimationFrame(frame);
  }
  function wake() {
    if (calm) return draw();
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  }

  const point = e => {
    const r = box.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.want = 1;
    wake();
  };
  box.addEventListener('pointermove', point);
  box.addEventListener('pointerdown', e => {
    point(e);
    if (calm) return;
    for (const p of points) {   // shock wave
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy) || 1;
      const kick = 1500 * Math.exp(-d / 130);
      p.vx += dx / d * kick;
      p.vy += dy / d * kick;
    }
  });
  const leave = () => { mouse.want = 0; wake(); };
  box.addEventListener('pointerleave', leave);
  box.addEventListener('pointercancel', leave);
  new ResizeObserver(build).observe(box);
});`,
play:`const b=document.querySelector('.bending-grid');S(p=>{const a=p*Math.PI*2;M(b,innerWidth*(.5+.34*Math.sin(a)),innerHeight*(.5+.26*Math.sin(a*2)));if(p===1)b.dispatchEvent(new PointerEvent('pointerdown',{clientX:innerWidth/2,clientY:innerHeight/2})),setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerleave')),500)},3400)`,every:5000,
prompt:o=>`Create a "Bending grid" background in plain HTML, CSS and JavaScript with no libraries. Draw a grid of ${Math.round(36*o.size)}px squares on a canvas with thin #2a37c8 lines on black. Every crossing is a point tied to its home position by a damped spring. The pointer or finger pushes points within 170px away from it, so the grid bulges around it like rubber and wobbles back afterward. Lines near the pointer glow ${o.color}. Clicking or tapping sends a shock wave outward. Run the springs at ${o.speed}x speed, draw smooth curves through the points, stop the loop when nothing moves, rebuild on resize, and show a flat still grid when the device asks for reduced motion.`},

{id:'northern-lights',name:'Northern lights',cat:'Backgrounds',level:'Advanced',color:'#ff9478',fill:true,
desc:'Tall curtains of light fold and drift across a night sky, with rays that flicker along their edges.',
html:`<div class="northern-lights"></div>`,
css:o=>`.northern-lights {
  --light-1: ${o.color};
  --light-2: #3a49e6;
  --speed: ${o.speed};
  --height: ${o.size};   /* how tall the rays are, 1 = normal */
  position: relative;
  height: 420px;
  overflow: hidden;
  background: linear-gradient(#000 30%, #060b4a);
}
.northern-lights canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.northern-lights::after {   /* hills */
  content: "";
  position: absolute;
  inset: auto 0 0;
  height: 24%;
  background:
    radial-gradient(ellipse 46% 78% at 16% 100%, #000 99%, transparent),
    radial-gradient(ellipse 52% 60% at 58% 100%, #000 99%, transparent),
    radial-gradient(ellipse 34% 92% at 96% 100%, #000 99%, transparent);
}`,
js:`document.querySelectorAll('.northern-lights').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const speed = +css.getPropertyValue('--speed'), tall = +css.getPropertyValue('--height');
  const canvas = box.appendChild(document.createElement('canvas'));
  const ctx = canvas.getContext('2d');
  const SHRINK = 3;   // drawn small and stretched, which is fast and gives a soft blur
  let w, h, stars, visible = true, last = 0;

  // One thin ray: bright near the bottom, fading out toward the top
  const ray = color => {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = color;
    x.fillRect(0, 0, 1, 128);
    const fade = x.createLinearGradient(0, 0, 0, 128);
    [[0, 0], [.35, .12], [.7, .45], [.9, 1], [1, 0]].forEach(([at, a]) => fade.addColorStop(at, 'rgba(0,0,0,' + a + ')'));
    x.globalCompositeOperation = 'destination-in';
    x.fillStyle = fade;
    x.fillRect(0, 0, 1, 128);
    return c;
  };
  const one = ray(css.getPropertyValue('--light-1')), two = ray(css.getPropertyValue('--light-2'));
  const RIBBONS = [
    { img: two, base: .5, tall: .5, seed: 3.1, drift: .5, power: .5 },
    { img: one, base: .66, tall: .56, seed: 0, drift: .8, power: .42 },
    { img: two, base: .78, tall: .42, seed: 7.4, drift: -.7, power: .55 }
  ];

  function draw(ms) {
    const t = ms / 1000 * speed;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    for (const s of stars) {
      ctx.globalAlpha = .25 + .35 * Math.sin(t * 1.5 + s.k) ** 2;
      ctx.fillRect(s.x * w, s.y * h, .7, .7);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const r of RIBBONS) {
      const k = 520 / SHRINK;
      for (let i = -30; i < w + 30; i++) {
        const u = i / k + r.seed, m = t * r.drift * .35;
        // Sliding sideways makes the ribbon fold over itself
        const x = i + (Math.sin(u * 5 + m * 2) * 24 + Math.sin(u * 11 - m * 3) * 9);
        const y = h * r.base + (Math.sin(u * 2.3 + m) * .11 + Math.sin(u * 5.7 - m * 1.7) * .045) * h;
        const flicker = .5 + .5 * Math.sin(u * 41 + Math.sin(u * 13 + t * .9) * 3 + t * r.drift);
        const sweep = .5 + .5 * Math.sin(u * 1.9 - t * .5 * r.drift + r.seed);
        const height = h * r.tall * tall * (.45 + .4 * sweep + .3 * flicker);
        ctx.globalAlpha = r.power * .7 * (.12 + .88 * sweep) * (.35 + .65 * flicker);
        ctx.drawImage(r.img, x, y - height * .9, 2.6, height);
      }
    }
  }

  function loop(now) {
    if (!visible) return;
    if (now - last > 30) { last = now; draw(now); }
    requestAnimationFrame(loop);
  }

  new ResizeObserver(() => {
    w = canvas.width = Math.ceil(box.clientWidth / SHRINK);
    h = canvas.height = Math.ceil(box.clientHeight / SHRINK);
    stars ??= Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() * .8, k: Math.random() * 9 }));
    draw(performance.now());
  }).observe(box);
  if (!calm) new IntersectionObserver(([e]) => {   // rest while off screen
    visible = e.isIntersecting;
    if (visible) requestAnimationFrame(loop);
  }).observe(box);
});`,
play:``,every:60000,
prompt:o=>`Create a "Northern lights" background in plain HTML, CSS and JavaScript with no libraries. On a night sky that goes from black to very dark blue, draw three ribbons of light on a canvas, one in ${o.color} and two in #3a49e6. Build each ribbon from many thin vertical rays that are bright near the bottom and fade toward the top. Use layered sine waves so the ribbons drift, fold over themselves and flicker, and blend them with additive light. The rays are ${Math.round(o.size*100)}% of normal height and move at ${o.speed}x speed. Draw at one third resolution and stretch it for a soft look. Add faint twinkling stars and black hills at the bottom. Pause while off screen, refit on resize, and show one still frame when the device asks for reduced motion.`},

{id:'topographic-lines',name:'Topographic lines',cat:'Backgrounds',level:'Advanced',color:'#ff9478',fill:true,
desc:'A living contour map. The land slowly shifts, and a new hill rises wherever you point.',
html:`<div class="topo-lines"></div>`,
css:o=>`.topo-lines {
  --peak: ${o.color};     /* every fourth line */
  --line: #3140d8;     /* the lines between */
  --speed: ${o.speed};
  --scale: ${o.size};      /* bigger = wider hills */
  position: relative;
  height: 420px;
  overflow: hidden;
  background: #000;
  touch-action: pan-y;
}
.topo-lines canvas { position: absolute; inset: 0; width: 100%; height: 100%; }`,
js:`document.querySelectorAll('.topo-lines').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const peak = css.getPropertyValue('--peak'), line = css.getPropertyValue('--line');
  const speed = +css.getPropertyValue('--speed'), scale = +css.getPropertyValue('--scale');
  const canvas = box.appendChild(document.createElement('canvas'));
  const ctx = canvas.getContext('2d');
  const CELL = 9, GAP = .055;   // detail of the map, height between two lines
  let w, h, cols, rows, land, visible = true, last = 0;
  const hill = { x: 0, y: 0, tx: 0, ty: 0, power: 0, want: 0 };

  // Smooth random heights that also change over time
  const rand = Float32Array.from({ length: 4096 }, Math.random);
  const spot = (x, y, z) => rand[(x * 73 + y * 179 + z * 1009) & 4095];
  const ease = v => v * v * (3 - 2 * v);
  const mix = (a, b, k) => a + (b - a) * k;
  function noise(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    const a = ease(x - X), b = ease(y - Y), c = ease(z - Z);
    const layer = z => mix(mix(spot(X, Y, z), spot(X + 1, Y, z), a), mix(spot(X, Y + 1, z), spot(X + 1, Y + 1, z), a), b);
    return mix(layer(Z), layer(Z + 1), c);
  }

  function draw(ms) {
    const t = ms / 1000 * speed * .13 + 5;
    const zoom = CELL / (190 * scale);
    hill.x += (hill.tx - hill.x) * .14;
    hill.y += (hill.ty - hill.y) * .14;
    hill.power += (hill.want - hill.power) * .06;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const dx = c * CELL - hill.x, dy = r * CELL - hill.y;
      land[r * cols + c] = noise(c * zoom + 50, r * zoom + 50, t) + .3 * noise(c * zoom * 2.3 + 9, r * zoom * 2.3 + 9, t * 1.6)
        + hill.power * Math.exp(-(dx * dx + dy * dy) / (15000 * scale));
    }

    // Walk over every small square and draw where a height line crosses it
    const thin = new Path2D(), thick = new Path2D();
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
      const i = r * cols + c;
      const a = land[i], b = land[i + 1], d = land[i + cols], e = land[i + cols + 1];
      const top = Math.max(a, b, d, e);
      for (let n = Math.ceil(Math.min(a, b, d, e) / GAP); n * GAP < top; n++) {
        const v = n * GAP, x = c * CELL, y = r * CELL, hits = [];
        if (a < v !== b < v) hits.push(x + CELL * (v - a) / (b - a), y);
        if (b < v !== e < v) hits.push(x + CELL, y + CELL * (v - b) / (e - b));
        if (d < v !== e < v) hits.push(x + CELL * (v - d) / (e - d), y + CELL);
        if (a < v !== d < v) hits.push(x, y + CELL * (v - a) / (d - a));
        const path = n % 4 ? thin : thick;
        for (let k = 0; k + 3 < hits.length; k += 4) {
          path.moveTo(hits[k], hits[k + 1]);
          path.lineTo(hits[k + 2], hits[k + 3]);
        }
      }
    }
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.2;
    ctx.stroke(thin);
    ctx.strokeStyle = peak;
    ctx.lineWidth = 1.8;
    ctx.stroke(thick);
  }

  function loop(now) {
    if (!visible) return;
    if (now - last > 30) { last = now; draw(now); }
    requestAnimationFrame(loop);
  }

  const point = e => {
    const r = box.getBoundingClientRect();
    hill.tx = e.clientX - r.left;
    hill.ty = e.clientY - r.top;
    if (hill.power < .02) { hill.x = hill.tx; hill.y = hill.ty; }
    hill.want = .55;
  };
  const leave = () => { hill.want = 0; };
  box.addEventListener('pointermove', point);
  box.addEventListener('pointerdown', point);
  box.addEventListener('pointerleave', leave);
  box.addEventListener('pointercancel', leave);

  new ResizeObserver(() => {
    const dpr = Math.min(2, devicePixelRatio);
    w = box.clientWidth;
    h = box.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(w / CELL) + 1;
    rows = Math.ceil(h / CELL) + 1;
    land = new Float32Array(cols * rows);
    draw(performance.now());
  }).observe(box);
  if (!calm) new IntersectionObserver(([e]) => {   // rest while off screen
    visible = e.isIntersecting;
    if (visible) requestAnimationFrame(loop);
  }).observe(box);
});`,
play:`const b=document.querySelector('.topo-lines');S(p=>{M(b,innerWidth*(.2+.6*p),innerHeight*(.5+.2*Math.sin(p*6)));if(p===1)b.dispatchEvent(new PointerEvent('pointerleave'))},3600)`,every:6000,
prompt:o=>`Create a "Topographic lines" background in plain HTML, CSS and JavaScript with no libraries. Generate a smooth random height map that slowly changes over time at ${o.speed}x speed, with hills at ${Math.round(o.size*100)}% of normal width. Use marching squares on a canvas to draw contour lines through it on a black background: thin #3140d8 lines, with every fourth line thicker and in ${o.color}. When the pointer or finger moves over it, a new hill rises there, follows with a soft delay, and sinks back after the pointer leaves. Update about 30 times a second, pause while off screen, refit on resize, and show one still map when the device asks for reduced motion.`},

{id:'starfield-warp',name:'Starfield warp',cat:'Backgrounds',level:'Easy',color:'#ff9478',fill:true,
desc:'Fly through space and steer with your pointer. Press and hold to jump to light speed.',
html:`<div class="star-warp"></div>`,
css:o=>`.star-warp {
  --color: ${o.color};    /* one star in three, the rest are white */
  --speed: ${o.speed};
  --size: ${o.size};      /* thickness of the stars */
  position: relative;
  height: 420px;
  overflow: hidden;
  background: radial-gradient(ellipse at center, #080e52, #000 65%);
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
}
.star-warp canvas { position: absolute; inset: 0; width: 100%; height: 100%; }`,
js:`document.querySelectorAll('.star-warp').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const color = css.getPropertyValue('--color'), size = +css.getPropertyValue('--size');
  const speed = +css.getPropertyValue('--speed');
  const canvas = box.appendChild(document.createElement('canvas'));
  const ctx = canvas.getContext('2d');
  let w, h, visible = true, last = 0, hold = false, warp = 0;
  let cx = 0, cy = 0, aimX = 0, aimY = 0;   // where we are flying, -1 to 1

  // Each star has a place across the sky and a distance z, from 1 (far) to 0 (here)
  const fresh = s => {
    s.x = (Math.random() - .5) * 2.4;
    s.y = (Math.random() - .5) * 2.4;
    return s;
  };
  const stars = Array.from({ length: 420 }, (_, n) => fresh({ z: Math.random(), tint: n % 3 === 0 }));

  function draw(dt) {
    warp += ((hold ? 1 : 0) - warp) * Math.min(1, dt * 3);
    cx += (aimX - cx) * Math.min(1, dt * 3);
    cy += (aimY - cy) * Math.min(1, dt * 3);
    const go = dt * speed * (.16 + warp * 1.5);
    const mx = w / 2 + cx * w * .3, my = h / 2 + cy * h * .3, far = Math.max(w, h) * .32;
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (const s of stars) {
      s.z -= go;
      if (s.z < .03) { fresh(s); s.z += .97; }
      const tail = Math.min(1.1, s.z + .02 + warp * .16);
      const x = mx + s.x / s.z * far, y = my + s.y / s.z * far;
      const near = 1 - s.z;
      ctx.globalAlpha = Math.min(1, .3 + near * 1.3);
      ctx.strokeStyle = s.tint ? color : '#fff';
      ctx.lineWidth = (1.1 + near * near * 3.2) * size;
      ctx.beginPath();
      ctx.moveTo(mx + s.x / tail * far, my + s.y / tail * far);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (!visible) return;
    draw(Math.min(.05, (now - last) / 1000));
    last = now;
    requestAnimationFrame(loop);
  }

  const steer = e => {
    const r = box.getBoundingClientRect();
    aimX = (e.clientX - r.left) / r.width * 2 - 1;
    aimY = (e.clientY - r.top) / r.height * 2 - 1;
  };
  box.addEventListener('pointermove', steer);
  box.addEventListener('pointerdown', e => { steer(e); hold = true; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => box.addEventListener(type, () => { hold = false; }));

  new ResizeObserver(() => {
    const dpr = Math.min(2, devicePixelRatio);
    w = box.clientWidth;
    h = box.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(0);
  }).observe(box);
  if (!calm) new IntersectionObserver(([e]) => {   // rest while off screen
    visible = e.isIntersecting;
    last = performance.now();
    if (visible) requestAnimationFrame(loop);
  }).observe(box);
});`,
play:`const b=document.querySelector('.star-warp');b.dispatchEvent(new PointerEvent('pointerdown',{clientX:innerWidth*(.3+Math.random()*.4),clientY:innerHeight*(.35+Math.random()*.3)}));setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup')),1700)`,every:5000,
prompt:o=>`Create a "Starfield warp" background in plain HTML, CSS and JavaScript with no libraries. Draw 420 stars on a canvas that fly toward the viewer from the center in 3D perspective, over a black sky with a faint dark blue glow. One star in three is ${o.color} and the rest are white, at ${Math.round(o.size*100)}% of normal thickness. Each star is a short line that gets thicker and brighter as it comes near. Moving the pointer or finger steers the flight with a soft delay. Pressing and holding speeds up to about ten times faster and stretches the stars into long streaks, then eases back when released. Fly at ${o.speed}x speed, pause while off screen, refit on resize, and show a still sky when the device asks for reduced motion.`},

{id:'pixel-trail',name:'Pixel trail',cat:'Cursor',level:'Easy',color:'#ff9478',fill:true,
desc:'Your pointer lights up chunky pixels that shrink away in steps behind it.',
html:`<div class="pixel-trail">
  <h2>Leave a mark</h2>
</div>`,
css:o=>`.pixel-trail {
  --fresh: ${o.color};    /* new pixels */
  --old: #2a3be0;      /* pixels about to disappear */
  --pixel: ${Math.round(30*o.size)};       /* pixel size */
  --time: ${Math.round(900/o.speed)};       /* how long a pixel stays, in milliseconds */
  position: relative;
  height: 420px;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: #000;
  touch-action: pan-y;
}
.pixel-trail canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.pixel-trail h2 {
  position: relative;
  margin: 0;
  color: #fff;
  font: 800 clamp(40px, 10vw, 110px)/1 system-ui, sans-serif;
  letter-spacing: -.04em;
  pointer-events: none;
  mix-blend-mode: difference;
}`,
js:`document.querySelectorAll('.pixel-trail').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) return;
  const css = getComputedStyle(box);
  const fresh = css.getPropertyValue('--fresh'), old = css.getPropertyValue('--old');
  const size = +css.getPropertyValue('--pixel'), time = +css.getPropertyValue('--time');
  const canvas = document.createElement('canvas');
  box.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const lit = new Map();   // "column,row" -> when it switches off
  let from = null, running = false;

  function light(x, y, now) {
    const c = Math.floor(x / size), r = Math.floor(y / size);
    lit.set(c + ',' + r, now + time);
    if (Math.random() < .3) {   // a few stray pixels make the edge ragged
      const key = (c + Math.round(Math.random() * 2 - 1)) + ',' + (r + Math.round(Math.random() * 2 - 1));
      if (!lit.has(key)) lit.set(key, now + time * (.3 + Math.random() * .4));
    }
  }

  function frame(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const [key, end] of lit) {
      const left = Math.ceil((end - now) / time * 5) / 5;   // five steps, no smooth fading
      if (left <= 0) { lit.delete(key); continue; }
      const [c, r] = key.split(',');
      const s = Math.round(size * Math.min(1, left + .2));
      ctx.fillStyle = left > .5 ? fresh : old;
      ctx.fillRect(c * size + (size - s) / 2, r * size + (size - s) / 2, s, s);
    }
    running = lit.size > 0;
    if (running) requestAnimationFrame(frame);
  }

  const move = e => {
    const b = box.getBoundingClientRect(), now = performance.now();
    const x = e.clientX - b.left, y = e.clientY - b.top;
    from ??= { x, y };
    // Fill the gap since the last position, so fast moves leave no holes
    const steps = Math.ceil(Math.hypot(x - from.x, y - from.y) / size) + 1;
    for (let n = 1; n <= steps; n++) light(from.x + (x - from.x) * n / steps, from.y + (y - from.y) * n / steps, now);
    from = { x, y };
    if (!running) { running = true; requestAnimationFrame(frame); }
  };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', e => { from = null; move(e); });
  box.addEventListener('pointerleave', () => { from = null; });
  new ResizeObserver(() => {
    canvas.width = box.clientWidth;
    canvas.height = box.clientHeight;
  }).observe(box);
});`,
play:`const b=document.querySelector('.pixel-trail');S(p=>{const a=p*Math.PI*4;M(b,innerWidth*(.12+.76*p),innerHeight*(.5+.33*Math.sin(a)))},2200)`,every:3300,
prompt:o=>`Create a "Pixel trail" cursor effect in plain HTML, CSS and JavaScript with no libraries. A section is covered by an invisible grid of ${Math.round(30*o.size)}px squares on a canvas. The square under the pointer or finger lights up in ${o.color}, plus a few random neighbors for a ragged edge. Each pixel lasts ${Math.round(900/o.speed)}ms, shrinks in five hard steps with no smooth fading, and turns #2a3be0 halfway through. Fill in the squares between two pointer positions so fast moves leave no gaps. Show a headline on top with mix-blend-mode difference. Only run the loop while pixels are lit, and turn the effect off when the device asks for reduced motion.`},

{id:'magnetic-ring',name:'Magnetic ring',cat:'Cursor',level:'Easy',color:'#ff9478',fill:true,
desc:'A ring trails your pointer, then snaps around any button you come near and tugs it toward you.',
html:`<div class="magnetic-ring">
  <button>Work</button>
  <button>About</button>
  <button>Say hello</button>
</div>`,
css:o=>`.magnetic-ring {
  --ring: ${o.color};
  --size: ${Math.round(46*o.size)};      /* ring size in pixels */
  --follow: ${+(9*o.speed).toFixed(1)};     /* how fast the ring follows */
  position: relative;
  height: 420px;
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  justify-content: center;
  gap: clamp(24px, 6vw, 72px);
  overflow: hidden;
  background: #0b1590;
  touch-action: pan-y;
}
.magnetic-ring button {
  padding: 18px 26px;
  border: 0;
  border-radius: 14px;
  background: #000;
  color: #fff;
  font: 700 clamp(18px, 3vw, 26px)/1.2 system-ui, sans-serif;
  cursor: pointer;
}
.magnetic-ring button:focus-visible { outline: 3px solid var(--ring); outline-offset: 6px; }
.magnetic-ring .ring,
.magnetic-ring .dot { position: absolute; left: 0; top: 0; pointer-events: none; opacity: 0; transition: opacity .25s; }
.magnetic-ring .ring { box-sizing: border-box; border: 3px solid var(--ring); }
.magnetic-ring .dot { width: 8px; height: 8px; margin: -4px; border-radius: 50%; background: var(--ring); }
.magnetic-ring.on .ring,
.magnetic-ring.on .dot { opacity: 1; }`,
js:`document.querySelectorAll('.magnetic-ring').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const size = +css.getPropertyValue('--size'), follow = +css.getPropertyValue('--follow');
  const PULL = 40, SPACE = 9;   // how near is near, gap between ring and button
  const targets = [...box.querySelectorAll('button, a')].map(el => ({ el, x: 0, y: 0 }));
  const add = name => {
    const el = box.appendChild(document.createElement('div'));
    el.className = name;
    return el;
  };
  const ring = add('ring'), dot = add('dot');
  const mouse = { x: 0, y: 0 };
  const now = { x: 0, y: 0, w: size, h: size, r: size / 2 };
  const speed = { x: 0, y: 0, w: 0, h: 0, r: 0 };
  let running = false, last = 0;

  function frame(ms) {
    const dt = Math.min(.03, (ms - last) / 1000);
    last = ms;
    let want = { x: mouse.x, y: mouse.y, w: size, h: size, r: size / 2 }, moving = 0;
    const on = box.classList.contains('on');

    for (const t of targets) {
      const w = t.el.offsetWidth, h = t.el.offsetHeight;
      const cx = t.el.offsetLeft + w / 2, cy = t.el.offsetTop + h / 2;
      const dx = mouse.x - cx, dy = mouse.y - cy;
      const near = on && Math.abs(dx) < w / 2 + PULL && Math.abs(dy) < h / 2 + PULL;
      if (near) want = { x: cx + dx * .3, y: cy + dy * .3, w: w + SPACE * 2, h: h + SPACE * 2, r: parseFloat(getComputedStyle(t.el).borderRadius) + SPACE };
      const k = Math.min(1, dt * follow * 1.3);
      t.x += ((near ? dx * .26 : 0) - t.x) * k;
      t.y += ((near ? dy * .26 : 0) - t.y) * k;
      t.el.style.transform = calm ? '' : 'translate(' + t.x + 'px,' + t.y + 'px)';
      moving += Math.abs(near ? 0 : t.x) + Math.abs(near ? 0 : t.y);
    }

    // A slightly bouncy spring for position, size and roundness
    for (const key in now) {
      if (calm) { now[key] = want[key]; continue; }
      speed[key] += ((want[key] - now[key]) * follow * follow * 3 - speed[key] * follow * 2.1) * dt;
      now[key] += speed[key] * dt;
      moving += Math.abs(speed[key]) * .02 + Math.abs(want[key] - now[key]);
    }
    const w = Math.max(4, now.w), h = Math.max(4, now.h);
    ring.style.width = w + 'px';
    ring.style.height = h + 'px';
    ring.style.borderRadius = Math.max(0, now.r) + 'px';
    ring.style.transform = 'translate(' + (now.x - w / 2) + 'px,' + (now.y - h / 2) + 'px)';
    dot.style.transform = 'translate(' + mouse.x + 'px,' + mouse.y + 'px)';
    running = moving > .2;
    if (running) requestAnimationFrame(frame);
  }
  const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

  const move = e => {
    const r = box.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    if (!box.classList.contains('on')) { now.x = mouse.x; now.y = mouse.y; }
    box.classList.add('on');
    wake();
  };
  const leave = () => { box.classList.remove('on'); wake(); };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', move);
  box.addEventListener('pointerleave', leave);
  box.addEventListener('pointercancel', leave);
});`,
play:`const b=document.querySelector('.magnetic-ring'),m=innerHeight*.12,P=[[innerWidth*.05,m],...[...b.querySelectorAll('button')].flatMap(e=>{const x=e.offsetLeft+e.offsetWidth*.6,y=e.offsetTop+e.offsetHeight*.7;return[[x,y],[x+4,y-6]]}),[innerWidth*.95,m]];S(p=>{const a=p*(P.length-1),i=Math.min(P.length-2,a|0);let f=a-i;f=f*f*(3-2*f);M(b,P[i][0]+(P[i+1][0]-P[i][0])*f,P[i][1]+(P[i+1][1]-P[i][1])*f);p===1&&b.dispatchEvent(new PointerEvent('pointerleave'))},5200)`,every:6400,
prompt:o=>`Create a "Magnetic ring" cursor effect in plain HTML, CSS and JavaScript with no libraries. A ${o.color} ring, ${Math.round(46*o.size)}px wide with a 3px line, follows the pointer or finger with a bouncy spring at ${o.speed}x speed, and a small dot sits exactly on the pointer. When the pointer comes within 40px of a button or link, the ring stretches into that button's shape and snaps around it with a 9px gap, while the button itself is pulled about a quarter of the way toward the pointer. Both spring back when the pointer leaves. Keep the buttons clickable and usable with a keyboard, stop the loop when nothing moves, and remove the spring and the pull when the device asks for reduced motion.`},

{id:'flashlight-reveal',name:'Flashlight reveal',cat:'Cursor',level:'Easy',color:'#ff9478',fill:true,
desc:'The room is dark. Sweep a flashlight beam across the wall to find what is written there.',
html:`<div class="flashlight">
  <p class="dark">Nothing to see here</p>
  <div class="lit">
    <p>You found the secret</p>
  </div>
  <div class="beam"></div>
</div>`,
css:o=>`.flashlight {
  --light: ${o.color};
  --spot: ${Math.round(150*o.size)}px;     /* size of the light */
  --follow: ${+(.13*o.speed).toFixed(3)};   /* how fast the light follows, 0 to 1 */
  --x: 50%;
  --y: 50%;
  position: relative;
  height: 420px;
  overflow: hidden;
  background: #000;
  cursor: none;
  touch-action: pan-y;
}
.flashlight .dark,
.flashlight .lit { position: absolute; inset: 0; margin: 0; display: grid; place-items: center; }
.flashlight p {
  margin: 0;
  padding: 0 6%;
  text-align: center;
  font: 800 clamp(38px, 9vw, 100px)/1 system-ui, sans-serif;
  letter-spacing: -.04em;
}
.flashlight .dark { color: #0a0f4a; }
.flashlight .lit {   /* only the part under the light can be seen */
  color: #000;
  background:
    repeating-linear-gradient(0deg, rgb(0 0 0 / .28) 0 3px, transparent 3px 44px),
    var(--light);
  -webkit-mask: radial-gradient(circle var(--spot) at var(--x) var(--y), #000 45%, rgb(0 0 0 / .5) 72%, transparent);
  mask: radial-gradient(circle var(--spot) at var(--x) var(--y), #000 45%, rgb(0 0 0 / .5) 72%, transparent);
}
.flashlight .beam {   /* light in the air between your hand and the wall */
  position: absolute;
  left: 50%;
  top: 100%;
  width: var(--long, 0px);
  height: calc(var(--spot) * 1.7);
  margin-top: calc(var(--spot) * -.85);
  background: linear-gradient(90deg, var(--light), transparent);
  clip-path: polygon(0 47%, 100% 0, 100% 100%, 0 53%);
  opacity: .3;
  transform-origin: 0 50%;
  transform: rotate(var(--turn, -90deg));
  pointer-events: none;
}`,
js:`document.querySelectorAll('.flashlight').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const follow = calm ? 1 : +getComputedStyle(box).getPropertyValue('--follow');
  const lit = box.querySelector('.lit'), beam = box.querySelector('.beam');
  let x = box.clientWidth / 2, y = box.clientHeight / 2, tx = x, ty = y, running = false;

  function frame() {
    x += (tx - x) * follow;
    y += (ty - y) * follow;
    const dx = x - box.clientWidth / 2, dy = y - box.clientHeight;
    box.style.setProperty('--x', x + 'px');
    box.style.setProperty('--y', y + 'px');
    box.style.setProperty('--long', Math.hypot(dx, dy) + 'px');
    box.style.setProperty('--turn', Math.atan2(dy, dx) + 'rad');
    running = Math.hypot(tx - x, ty - y) > .2;
    if (running) requestAnimationFrame(frame);
  }
  const wake = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  const move = e => {
    const r = box.getBoundingClientRect();
    tx = e.clientX - r.left;
    ty = e.clientY - r.top;
    wake();
  };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', move);

  // The battery is a little loose: a short flicker when you tap
  const flicker = () => {
    if (calm) return;
    const on = [0, 1, .2, 1, .6, 1];
    lit.animate({ opacity: on }, { duration: 420, easing: 'steps(1, end)' });
    beam.animate({ opacity: on.map(v => v * .3) }, { duration: 420, easing: 'steps(1, end)' });
  };
  box.addEventListener('pointerdown', flicker);
  new ResizeObserver(() => {
    tx = Math.min(tx, box.clientWidth) || box.clientWidth / 2;
    ty = Math.min(ty, box.clientHeight) || box.clientHeight / 2;
    wake();
  }).observe(box);
  flicker();
});`,
play:`const b=document.querySelector('.flashlight');S(p=>M(b,innerWidth*(.5-.38*Math.sin(p*Math.PI*2)),innerHeight*(.48+.16*Math.sin(p*Math.PI*4))),4200)`,every:4600,
prompt:o=>`Create a "Flashlight reveal" cursor effect in plain HTML, CSS and JavaScript with no libraries. A black section shows a barely visible dark blue sentence. On top sits a second layer with a ${o.color} wall and a different, secret sentence in black, hidden by a radial-gradient mask so it only shows inside a soft circle with a ${Math.round(150*o.size)}px radius. The circle follows the pointer or finger with a soft delay at ${o.speed}x speed. Draw a faint cone of light from the bottom center of the section to the circle that turns and stretches as it moves. Tapping makes the light flicker for 420ms. Remove the delay and the flicker when the device asks for reduced motion.`},

{id:'smoke-trail',name:'Smoke trail',cat:'Cursor',level:'Advanced',color:'#ff9478',fill:true,
desc:'Your pointer gives off thick smoke that curls, rises and thins out into the dark.',
html:`<div class="smoke-trail">
  <h2>Slow burn</h2>
</div>`,
css:o=>`.smoke-trail {
  --smoke: ${o.color};
  --size: ${o.size};       /* how big the puffs get */
  --speed: ${o.speed};
  position: relative;
  height: 420px;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: linear-gradient(#000 40%, #080e52);
  touch-action: pan-y;
}
.smoke-trail h2 {
  margin: 0;
  color: #fff;
  font: 800 clamp(44px, 11vw, 120px)/1 system-ui, sans-serif;
  letter-spacing: -.04em;
}
.smoke-trail canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }`,
js:`document.querySelectorAll('.smoke-trail').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) return;
  const css = getComputedStyle(box);
  const size = +css.getPropertyValue('--size'), speed = +css.getPropertyValue('--speed');
  const canvas = box.appendChild(document.createElement('canvas'));
  const ctx = canvas.getContext('2d');
  const MOST = 260;
  const puffs = [];
  let w = 0, h = 0, from = null, running = false, last = 0;

  // Paint three lumpy puffs once and reuse them, which is much faster than blurring
  const SHAPES = Array.from({ length: 3 }, () => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    for (let n = 0; n < 22; n++) {
      const a = Math.random() * 7, d = Math.random() * 34, r = 10 + Math.random() * 20;
      const px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d;
      const soft = x.createRadialGradient(px, py, 0, px, py, r);
      soft.addColorStop(0, 'rgba(0,0,0,.34)');
      soft.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = soft;
      x.fillRect(0, 0, 128, 128);
    }
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = css.getPropertyValue('--smoke');
    x.fillRect(0, 0, 128, 128);
    return c;
  });

  function puff(x, y, vx, vy) {
    if (puffs.length >= MOST) puffs.shift();
    puffs.push({
      x, y, vx: vx * .16 + (Math.random() - .5) * 26, vy: vy * .16 - 14,
      age: 0, life: 1.5 + Math.random() * 1.3, seed: Math.random() * 9,
      a: Math.random() * 7, va: (Math.random() - .5) * 1.4, img: SHAPES[puffs.length % 3]
    });
  }

  function frame(now) {
    const dt = Math.min(.04, (now - last) / 1000) * speed;
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (let n = puffs.length - 1; n >= 0; n--) {
      const p = puffs[n];
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) { puffs.splice(n, 1); continue; }
      // Rise, slow down, and curl sideways more and more
      p.vx += Math.sin(p.y * .021 + p.seed * .5 + now * .0011) * 130 * k * dt;
      p.vy -= 62 * dt;
      p.vx *= 1 - 1.3 * dt;
      p.vy *= 1 - .9 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.a += p.va * dt;
      const s = (34 + 150 * Math.sqrt(k)) * size;
      ctx.globalAlpha = .5 * Math.min(1, k * 9) * (1 - k) ** 1.6;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      ctx.drawImage(p.img, -s / 2, -s / 2, s, s);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    running = puffs.length > 0;
    if (running) requestAnimationFrame(frame);
  }

  const move = e => {
    const r = box.getBoundingClientRect(), now = performance.now();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    from ??= { x, y, t: now - 16 };
    const d = Math.hypot(x - from.x, y - from.y), dt = Math.max(8, now - from.t) / 1000;
    const count = Math.min(12, Math.ceil(d / 11));
    for (let n = 1; n <= count; n++)
      puff(from.x + (x - from.x) * n / count, from.y + (y - from.y) * n / count, (x - from.x) / dt, (y - from.y) / dt);
    from = { x, y, t: now };
    if (!running) { running = true; last = now; requestAnimationFrame(frame); }
  };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', e => {   // a tap gives one big puff
    from = null;
    const r = box.getBoundingClientRect();
    for (let n = 0; n < 14; n++) puff(e.clientX - r.left, e.clientY - r.top, Math.cos(n) * 900, Math.sin(n) * 900);
    move(e);
  });
  box.addEventListener('pointerleave', () => { from = null; });
  new ResizeObserver(() => {
    w = canvas.width = box.clientWidth;
    h = canvas.height = box.clientHeight;
  }).observe(box);
});`,
play:`const b=document.querySelector('.smoke-trail');S(p=>{const a=p*Math.PI*2;M(b,innerWidth*(.5-.36*Math.cos(a)),innerHeight*(.66+.2*Math.sin(a*2)))},3000);setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerleave')),3100)`,every:4600,
prompt:o=>`Create a "Smoke trail" cursor effect in plain HTML, CSS and JavaScript with no libraries. As the pointer or finger moves over a dark section, it leaves ${o.color} smoke on a canvas above the content. Paint three lumpy, soft puff shapes once from overlapping radial gradients and reuse them. Each puff inherits a little of the pointer's speed, slows down, rises, curls sideways with a sine wave, turns slowly, grows to about ${Math.round(184*o.size)}px and fades within two to three seconds, at ${o.speed}x speed. Fill the gap between pointer positions so fast moves leave an unbroken trail, and let a tap give one big puff. Limit it to 260 puffs, stop the loop when the air is clear, let clicks pass through, and turn it off when the device asks for reduced motion.`},

{id:'water-fill',name:'Water fill',cat:'Button clicks',level:'Advanced',center:true,color:'#ff9478',
desc:'Press and the button fills with water that splashes from your finger and sloshes to a stop. Press again to drain it.',
html:`<button class="water-fill" aria-pressed="false">Save for later</button>`,
css:o=>`.water-fill {
  --color: ${o.color};
  --speed: ${o.speed};
  --size: ${o.size};
  position: relative;
  overflow: hidden;
  padding: calc(24px * var(--size)) calc(44px * var(--size));
  border: calc(3px * var(--size)) solid var(--color);
  border-radius: calc(18px * var(--size));
  background: #0b1590;
  color: var(--color);
  font: 700 calc(24px * var(--size))/1.2 system-ui, sans-serif;
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}
.water-fill .water {   /* a second label, seen only below the waterline */
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: var(--color);
  color: ${dark(o.color)?'#ffffff':'#000000'};
  clip-path: inset(100% 0 0);
  pointer-events: none;
}
.water-fill:focus-visible { outline: 3px solid #fff; outline-offset: 5px; }`,
js:`document.querySelectorAll('.water-fill').forEach(btn => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const speed = +getComputedStyle(btn).getPropertyValue('--speed');
  const water = document.createElement('span');
  water.className = 'water';
  water.textContent = btn.textContent;
  water.setAttribute('aria-hidden', 'true');
  btn.append(water);

  // The surface is a row of points that pull on their neighbors
  const N = 32;
  const lift = new Float32Array(N), push = new Float32Array(N);
  let level = 0, full = false, running = false, last = 0;

  function ripple(dt) {
    for (let i = 0; i < N; i++) {
      const left = lift[Math.max(0, i - 1)], right = lift[Math.min(N - 1, i + 1)];
      push[i] += ((left + right - 2 * lift[i]) * 900 - lift[i] * 26 - push[i] * 2.6) * dt;
    }
    for (let i = 0; i < N; i++) lift[i] += push[i] * dt;
  }

  function draw() {
    const w = water.clientWidth, h = water.clientHeight;
    if (level < .001) return water.style.clipPath = 'inset(100% 0 0)';
    if (level > .999) return water.style.clipPath = 'none';
    const top = h * (1.12 - level * 1.24);
    let shape = '';
    for (let i = 0; i < N; i++) shape += (i / (N - 1) * w).toFixed(1) + 'px ' + (top - lift[i] * h).toFixed(1) + 'px,';
    water.style.clipPath = 'polygon(' + shape + w + 'px ' + h + 'px,0 ' + h + 'px)';
  }

  function frame(now) {
    const dt = Math.min(.032, (now - last) / 1000) * speed;
    last = now;
    const goal = full ? 1 : 0;
    level += Math.sign(goal - level) * Math.min(Math.abs(goal - level), dt * .95);
    for (let n = 0; n < 4; n++) ripple(dt / 4);
    draw();
    running = level !== goal;
    if (running) requestAnimationFrame(frame);
  }

  function press(x) {   // x is 0 at the left edge and 1 at the right
    full = !full;
    btn.setAttribute('aria-pressed', full);
    if (calm) { level = full ? 1 : 0; return draw(); }
    for (let i = 0; i < N; i++) {
      const d = i / (N - 1) - x;
      push[i] += 6.5 * Math.exp(-d * d * 60) - 2.2 * Math.exp(-d * d * 9) + d * 1.5;
    }
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  }

  btn.addEventListener('click', e => {
    const r = btn.getBoundingClientRect();
    press(e.detail === 0 && !e.clientX ? .5 : (e.clientX - r.left) / r.width);
  });
});`,
play:`const b=document.querySelector('.water-fill'),r=b.getBoundingClientRect();b.dispatchEvent(new MouseEvent('click',{clientX:r.left+r.width*(.15+Math.random()*.7),clientY:r.top+r.height/2}))`,every:2100,
prompt:o=>`Create a "Water fill" button effect in plain HTML, CSS and JavaScript with no libraries. The button is dark blue with a ${o.color} border and text, at ${Math.round(o.size*100)}% of a normal large button size. Clicking it fills it from the bottom with ${o.color} water in about one second at ${o.speed}x speed, and clicking again drains it. The water surface is a row of 32 points joined by springs, so pressing makes a splash at the exact spot and waves travel to the sides and bounce back. Put a second copy of the label with contrasting text in the water layer and clip that layer with a clip-path polygon, so the text changes color exactly at the waterline. Keep aria-pressed up to date, support the keyboard, and switch instantly when the device asks for reduced motion.`},

{id:'eight-bit-press',name:'8-bit press',cat:'Button clicks',level:'Easy',center:true,color:'#ff9478',
desc:'A chunky arcade button that clunks down in hard steps and spits out a spinning pixel coin.',
html:`<button class="bit-press">START</button>`,
css:o=>`.bit-press {
  --color: ${o.color};
  --pixel: ${Math.max(2,Math.round(5*o.size))}px;      /* size of one pixel */
  --time: ${Math.round(720/o.speed)};       /* coin jump in milliseconds */
  position: relative;
  margin: var(--pixel);
  padding: calc(var(--pixel) * 5) calc(var(--pixel) * 8);
  border: 0;
  background: var(--color);
  color: ${dark(o.color)?'#ffffff':'#000000'};
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  /* outline with missing corners, light on top, shade below, drop shadow */
  box-shadow:
    0 calc(var(--pixel) * -1) #fff, 0 var(--pixel) #fff,
    calc(var(--pixel) * -1) 0 #fff, var(--pixel) 0 #fff,
    inset 0 var(--pixel) rgb(255 255 255 / .5),
    inset 0 calc(var(--pixel) * -2) rgb(0 0 0 / .35),
    0 calc(var(--pixel) * 3) #2a3be0,
    calc(var(--pixel) * -1) calc(var(--pixel) * 2) #2a3be0,
    var(--pixel) calc(var(--pixel) * 2) #2a3be0;
}
.bit-press.down {
  transform: translateY(calc(var(--pixel) * 2));
  box-shadow:
    0 calc(var(--pixel) * -1) #fff, 0 var(--pixel) #fff,
    calc(var(--pixel) * -1) 0 #fff, var(--pixel) 0 #fff,
    inset 0 calc(var(--pixel) * 2) rgb(0 0 0 / .35);
}
.bit-press canvas { display: block; image-rendering: pixelated; pointer-events: none; }
.bit-press i { position: absolute; pointer-events: none; }
.bit-press .coin {
  left: 50%;
  top: 0;
  width: calc(var(--pixel) * 8);
  height: calc(var(--pixel) * 8);
  margin: calc(var(--pixel) * -4);
  background:
    linear-gradient(var(--color), var(--color)) 50% 50% / 25% 50% no-repeat,
    #fff;
  clip-path: polygon(25% 0, 75% 0, 75% 12.5%, 87.5% 12.5%, 87.5% 25%, 100% 25%, 100% 75%, 87.5% 75%, 87.5% 87.5%, 75% 87.5%, 75% 100%, 25% 100%, 25% 87.5%, 12.5% 87.5%, 12.5% 75%, 0 75%, 0 25%, 12.5% 25%, 12.5% 12.5%, 25% 12.5%);
}
.bit-press .chip { left: 50%; width: calc(var(--pixel) * 2); height: calc(var(--pixel) * 2); background: #fff; }
.bit-press .chip:nth-of-type(even) { background: var(--color); }
.bit-press:focus-visible { outline: var(--pixel) solid #fff; outline-offset: calc(var(--pixel) * 3); }`,
js:`document.querySelectorAll('.bit-press').forEach(btn => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(btn);
  const pixel = parseFloat(css.getPropertyValue('--pixel')), time = +css.getPropertyValue('--time');

  // A tiny alphabet: 5 rows per letter, each digit is the 3 pixels of one row in binary
  const FONT = {
    A: 25755, B: 65656, C: 34443, D: 65556, E: 74647, F: 74644, G: 34553, H: 55755, I: 72227, J: 11152, K: 55655, L: 44447, M: 57755,
    N: 65555, O: 25552, P: 65644, Q: 25563, R: 65655, S: 34216, T: 72222, U: 55557, V: 55552, W: 55775, X: 55255, Y: 55222, Z: 71247,
    0: 75557, 1: 26227, 2: 61247, 3: 71317, 4: 55711, 5: 74616, 6: 34757, 7: 71122, 8: 75757, 9: 75716, '!': 22202, '+': 2720, '-': 700, '?': 61202
  };
  const text = btn.textContent.trim().toUpperCase();
  const label = document.createElement('canvas');
  label.width = text.length * 4 - 1;
  label.height = 5;
  label.style.width = label.width * pixel + 'px';
  label.style.height = 5 * pixel + 'px';
  const ctx = label.getContext('2d');
  ctx.fillStyle = css.color;
  [...text].forEach((letter, n) => {
    const shape = String(FONT[letter] ?? 0).padStart(5, '0');
    [...shape].forEach((bits, y) => {
      for (let x = 0; x < 3; x++) if (bits >> (2 - x) & 1) ctx.fillRect(n * 4 + x, y, 1, 1);
    });
  });
  btn.setAttribute('aria-label', text);
  btn.replaceChildren(label);

  const throwBit = (name, frames, duration) => {
    const bit = btn.appendChild(document.createElement('i'));
    bit.className = name;
    bit.animate(frames, { duration, easing: 'steps(1, end)', fill: 'forwards' }).onfinish = () => bit.remove();
  };
  const at = (x, y, more = '') => ({ transform: 'translate(' + Math.round(x) * pixel + 'px,' + Math.round(y) * pixel + 'px) ' + more });

  function coin() {
    if (calm) return;
    const TURNS = [1, .75, .25, .75], STEPS = 16;
    const hop = Array.from({ length: STEPS + 1 }, (_, n) => {
      const k = n / STEPS;
      return at(0, -26 * Math.sin(Math.min(1, k * 1.15) * Math.PI * .72), 'scaleX(' + TURNS[n % 4] + ')');
    });
    throwBit('coin', hop, time);
    for (let n = 0; n < 8; n++) {   // chips fly in eight directions, one frame at a time
      const a = n / 8 * Math.PI * 2 + .39;
      const path = Array.from({ length: 7 }, (_, k) => at(Math.cos(a) * (12 + k * 3.4), 3 + Math.sin(a) * (4 + k * 2.6), 'scale(' + (k > 4 ? .5 : 1) + ')'));
      throwBit('chip', path, time * .6);
    }
  }

  const up = () => btn.classList.remove('down');
  btn.addEventListener('pointerdown', () => btn.classList.add('down'));
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(type => btn.addEventListener(type, up));
  btn.addEventListener('click', coin);
});`,
play:`const b=document.querySelector('.bit-press');b.dispatchEvent(new PointerEvent('pointerdown'));setTimeout(()=>{b.dispatchEvent(new PointerEvent('pointerup'));b.click()},140)`,every:1800,
prompt:o=>`Create an "8-bit press" button in plain HTML, CSS and JavaScript with no libraries. It is a chunky ${o.color} arcade button built from ${Math.max(2,Math.round(5*o.size))}px pixels: a white outline with missing corners, a light top edge, a dark bottom edge and a blue drop shadow, all made with box-shadow. Draw the label with a tiny built-in 3 by 5 pixel font on a canvas scaled up with image-rendering pixelated. Pressing drops the button two pixels with no smooth motion. On click, a white pixel coin jumps up while spinning through four frames over ${Math.round(720/o.speed)}ms, and eight square chips fly outward, all with steps() timing and positions snapped to the pixel grid. Keep the label readable for screen readers, support the keyboard, and skip the coin and chips when the device asks for reduced motion.`},

{id:'confetti-pop',name:'Confetti pop',cat:'Button clicks',level:'Easy',center:true,color:'#ff9478',
desc:'The button squashes, pops, and fires paper confetti and streamers that flutter down the screen.',
html:`<button class="confetti-pop">Place order</button>`,
css:o=>`.confetti-pop {
  --color: ${o.color};
  --speed: ${o.speed};
  --size: ${o.size};
  border: 0;
  border-radius: 999px;
  padding: calc(22px * var(--size)) calc(42px * var(--size));
  background: var(--color);
  color: ${dark(o.color)?'#ffffff':'#000000'};
  font: 700 calc(22px * var(--size))/1.2 system-ui, sans-serif;
  cursor: pointer;
  touch-action: manipulation;
}
.confetti-pop:focus-visible { outline: 3px solid #fff; outline-offset: 5px; }
.confetti-canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 999;
}`,
js:`document.querySelectorAll('.confetti-pop').forEach(btn => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(btn);
  const speed = +css.getPropertyValue('--speed'), size = +css.getPropertyValue('--size');
  const COLORS = [css.getPropertyValue('--color'), '#ffffff', '#3a49e6', css.getPropertyValue('--color')];
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  const ctx = canvas.getContext('2d');
  let papers = [], running = false, last = 0, dpr = 1;

  function fire() {
    const r = btn.getBoundingClientRect();
    if (!running) {
      dpr = Math.min(2, devicePixelRatio);
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      document.body.append(canvas);
    }
    for (let n = 0; n < 90; n++) {
      const side = Math.random() - .5;
      const angle = -Math.PI / 2 + side * 1.9;
      const push = (420 + Math.random() * 760) * Math.sqrt(size);
      papers.push({
        x: r.left + r.width * (.5 + side * .7), y: r.top + r.height * .3,
        vx: Math.cos(angle) * push, vy: Math.sin(angle) * push,
        streamer: n % 9 === 0, color: COLORS[n % 4],
        w: (6 + Math.random() * 7) * size, h: (9 + Math.random() * 8) * size,
        flip: Math.random() * 7, vflip: 5 + Math.random() * 9,
        turn: Math.random() * 7, vturn: (Math.random() - .5) * 6, seed: Math.random() * 7
      });
    }
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  }

  function frame(now) {
    const dt = Math.min(.032, (now - last) / 1000) * speed;
    last = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    papers = papers.filter(p => p.y < innerHeight + 60);
    for (const p of papers) {
      // Paper leaves fast, is stopped by the air, then flutters
      const drag = Math.exp(-2.6 * dt);
      p.vx = p.vx * drag + Math.sin(p.flip * .6 + p.seed) * 190 * dt;
      p.vy = p.vy * drag + 620 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.flip += p.vflip * dt;
      p.turn += p.vturn * dt;
      const cos = Math.cos(p.turn) * dpr, sin = Math.sin(p.turn) * dpr;
      ctx.setTransform(cos, sin, -sin, cos, p.x * dpr, p.y * dpr);
      if (p.streamer) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 * size;
        ctx.beginPath();
        for (let k = 0; k <= 14; k++) ctx.lineTo(Math.sin(k * .9 + p.flip) * 6 * size, (k - 7) * 4 * size);
        ctx.stroke();
      } else {
        const face = Math.cos(p.flip);   // turning over makes it look thin, then shows the back
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2 * face, p.w, p.h * face);
        if (face < 0) {
          ctx.fillStyle = 'rgba(0, 0, 0, .3)';
          ctx.fillRect(-p.w / 2, -p.h / 2 * face, p.w, p.h * face);
        }
      }
    }
    running = papers.length > 0;
    if (running) requestAnimationFrame(frame);
    else canvas.remove();
  }

  btn.addEventListener('click', () => {
    if (calm) return;
    btn.animate({ transform: ['scale(1)', 'scale(1.12, .72)', 'scale(.9, 1.2)', 'scale(1.05, .95)', 'scale(1)'], offset: [0, .25, .5, .75, 1] },
      { duration: 420 / speed, easing: 'ease-out' });
    setTimeout(fire, 130 / speed);
  });
});`,
play:`document.querySelector('.confetti-pop').click()`,every:3400,
prompt:o=>`Create a "Confetti pop" button effect in plain HTML, CSS and JavaScript with no libraries. The button is a ${o.color} pill at ${Math.round(o.size*100)}% of a normal large button size. On click it squashes flat, stretches up and settles in ${Math.round(420/o.speed)}ms, and as it pops it fires 90 pieces of paper upward in a wide fan, in ${o.color}, white and #3a49e6. Every ninth piece is a wavy streamer. Each paper leaves fast, is slowed by the air, then flutters down while turning over, with a darker back side. Draw everything on one fixed full-screen canvas that lets clicks through, let several clicks overlap, run at ${o.speed}x speed, and remove the canvas when the last paper has left the screen. It must work with mouse, touch and keyboard, and skip the motion when the device asks for reduced motion.`},

{id:'scramble-decode',name:'Scramble decode',cat:'Text',level:'Easy',color:'#ff9478',fill:true,
desc:'Words arrive as secret code, then lock into place letter by letter. Tap to decode the next line.',
html:`<div class="scramble" data-next="Crack the code|Access granted">Reading minds</div>`,
css:o=>`.scramble {
  --code: ${o.color};     /* letters still being decoded */
  --time: ${Math.round(1500/o.speed)};     /* milliseconds */
  height: 420px;
  box-sizing: border-box;
  padding: 5%;
  display: grid;
  place-content: center;
  text-align: center;
  overflow: hidden;
  background: #000;
  color: #fff;
  font: 700 calc(clamp(32px, 8.6vw, 104px) * ${o.size})/1.05 ui-monospace, Menlo, Consolas, monospace;
  letter-spacing: -.04em;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
}
.scramble i { font-style: normal; color: var(--code); }
.scramble i.far { color: #2a3be0; }`,
js:`document.querySelectorAll('.scramble').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SIGNS = '#%&@$*+=<>/?[]{}01XZKRW';
  const time = +getComputedStyle(box).getPropertyValue('--time');
  const lines = [box.textContent.trim(), ...(box.dataset.next || '').split('|').filter(Boolean)];
  const view = document.createElement('span');
  view.setAttribute('aria-hidden', 'true');
  box.replaceChildren(view);
  box.tabIndex = 0;
  box.setAttribute('role', 'button');
  let now = 0, frameId = 0;

  function decode(n) {
    now = n;
    const text = lines[n];
    box.setAttribute('aria-label', text);
    cancelAnimationFrame(frameId);
    if (calm) return view.textContent = text;

    // Every letter locks at its own moment, roughly from left to right
    const letters = [...text].map((letter, i) => {
      const el = document.createElement('i');
      return { el, letter, lock: time * (.25 + .6 * i / text.length + Math.random() * .15), next: 0 };
    });
    view.replaceChildren(...letters.map(l => l.el));
    const start = performance.now();
    (function frame() {
      const t = performance.now() - start;
      let busy = false;
      for (const l of letters) {
        if (l.letter === ' ') { l.el.textContent = ' '; continue; }
        if (t >= l.lock) {
          l.el.textContent = l.letter;
          l.el.style.color = 'inherit';
          continue;
        }
        busy = true;
        if (t < l.next) continue;
        l.next = t + 45;   // change signs about 20 times a second
        l.el.className = l.lock - t > time * .35 ? 'far' : '';
        l.el.textContent = SIGNS[Math.floor(Math.random() * SIGNS.length)];
      }
      if (busy) frameId = requestAnimationFrame(frame);
    })();
  }

  const next = () => decode((now + 1) % lines.length);
  box.addEventListener('click', next);
  box.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); }
  });
  decode(0);
});`,
play:`performance.now()>1500&&document.querySelector('.scramble').click()`,every:3000,
prompt:o=>`Create a "Scramble decode" text effect in plain HTML, CSS and JavaScript with no libraries. A large monospace headline starts as random signs such as # % & @ that change about 20 times a second. Letters lock into the real text roughly from left to right with some randomness, over ${Math.round(1500/o.speed)}ms. Letters far from locking are #2a3be0, letters about to lock are ${o.color}, and finished letters are white on black. The text is ${Math.round(o.size*100)}% of a normal large headline. Clicking, tapping, Enter or Space decodes the next line from a list in a data attribute. Keep spaces in place, keep the real sentence readable for screen readers, and show plain text at once when the device asks for reduced motion.`},

{id:'split-flap-board',name:'Split-flap board',cat:'Text',level:'Advanced',color:'#ffffff',fill:true,
desc:'An old airport board. Every tile flips through the alphabet until it lands on the right letter.',
html:`<div class="flap-board">
  <p>Manila|to Tokyo|09:40</p>
  <p>Gate B24|boarding|hurry up</p>
</div>`,
css:o=>`.flap-board {
  --letter: ${o.color};
  --flip: ${Math.round(75/o.speed)};       /* one flip in milliseconds */
  --tile: ${Math.round(58*o.size)};       /* widest a tile may get, in pixels */
  height: 420px;
  display: grid;
  place-content: center;
  gap: calc(var(--w) * .16);
  overflow: hidden;
  background: #0b1590;
  cursor: pointer;
}
.flap-board p { display: none; }
.flap-board .row { display: flex; gap: calc(var(--w) * .07); }
.flap-board .tile {
  position: relative;
  width: var(--w);
  height: calc(var(--w) * 1.45);
  perspective: 300px;
  color: var(--letter);
  font: 700 calc(var(--w) * 1.05)/calc(var(--w) * 1.45) ui-monospace, Menlo, Consolas, monospace;
  text-align: center;
}
.flap-board .tile span {
  position: absolute;
  inset: 0 0 50%;
  overflow: hidden;
  border-radius: calc(var(--w) * .1) calc(var(--w) * .1) 0 0;
  background: #14141c;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.flap-board .tile span.low {
  inset: 50% 0 0;
  line-height: 0;
  border-radius: 0 0 calc(var(--w) * .1) calc(var(--w) * .1);
  background: #000;
  border-top: 1px solid #0b1590;
}
.flap-board .flap { transform-origin: 50% 100%; }
.flap-board .flap.low { transform-origin: 50% 0; }`,
js:`document.querySelectorAll('.flap-board').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const flip = +css.getPropertyValue('--flip'), widest = +css.getPropertyValue('--tile');
  const DRUM = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.!-';
  // Each <p> is one screen, and | starts a new row
  const screens = [...box.querySelectorAll('p')].map(p => p.textContent.toUpperCase().split('|'));
  const cols = Math.max(...screens.flat().map(row => row.length));
  const rows = Math.max(...screens.map(s => s.length));
  box.tabIndex = 0;
  box.setAttribute('role', 'button');

  const tiles = Array.from({ length: rows }, () => {
    const row = box.appendChild(document.createElement('div'));
    row.className = 'row';
    row.setAttribute('aria-hidden', 'true');
    return Array.from({ length: cols }, () => {
      const el = row.appendChild(document.createElement('div'));
      el.className = 'tile';
      const half = name => {
        const s = el.appendChild(document.createElement('span'));
        s.className = name;
        return s;
      };
      return { top: half(''), low: half('low'), flapTop: half('flap'), flapLow: half('flap low'), at: 0, goal: 0, busy: false };
    });
  });

  async function turn(t) {
    if (t.busy) return;
    t.busy = true;
    while (t.at !== t.goal) {
      const from = DRUM[t.at];
      t.at = calm ? t.goal : (t.at + 1) % DRUM.length;
      const to = DRUM[t.at];
      t.top.textContent = to;
      if (!calm) {   // the old top half falls, then the new bottom half lands
        t.flapTop.textContent = from;
        t.flapLow.textContent = to;
        t.flapLow.style.visibility = 'hidden';
        t.flapTop.style.visibility = 'visible';
        await t.flapTop.animate({ transform: ['rotateX(0deg)', 'rotateX(-90deg)'], filter: ['brightness(1)', 'brightness(.5)'] }, { duration: flip / 2 }).finished;
        t.flapTop.style.visibility = 'hidden';
        t.flapLow.style.visibility = 'visible';
        await t.flapLow.animate({ transform: ['rotateX(90deg)', 'rotateX(0deg)'], filter: ['brightness(1.8)', 'brightness(1)'] }, { duration: flip / 2 }).finished;
      }
      t.low.textContent = to;
      t.flapTop.style.visibility = t.flapLow.style.visibility = 'hidden';
    }
    t.busy = false;
  }

  let now = -1;
  function next() {
    now = (now + 1) % screens.length;
    box.setAttribute('aria-label', screens[now].join(', ').replace(/\\s+/g, ' '));
    tiles.forEach((row, r) => row.forEach((t, c) => {
      t.goal = Math.max(0, DRUM.indexOf(screens[now][r]?.[c] ?? ' '));
      setTimeout(turn, calm ? 0 : c * 25 + r * 60, t);
    }));
  }

  new ResizeObserver(() => {
    box.style.setProperty('--w', Math.min(widest, box.clientWidth * .94 / (cols * 1.07)) + 'px');
  }).observe(box);
  box.addEventListener('click', next);
  box.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); }
  });
  tiles.flat().forEach(t => { t.flapTop.style.visibility = t.flapLow.style.visibility = 'hidden'; });
  next();
});`,
play:`performance.now()>1500&&document.querySelector('.flap-board').click()`,every:5600,
prompt:o=>`Create a "Split-flap board" text effect in plain HTML, CSS and JavaScript with no libraries, like an old airport departure board. Each letter is a black tile at most ${Math.round(58*o.size)}px wide, with ${o.color} monospace text on a dark blue board, cut in two halves by a thin line. To change a letter, the tile flips through the whole alphabet and numbers in order until it reaches the right one: the old top half falls forward in 3D, then the new bottom half lands. One flip takes ${Math.round(75/o.speed)}ms, and tiles start in a small wave from the left. Clicking, tapping, Enter or Space shows the next screen of text. Shrink the tiles so all columns fit on a phone, give screen readers the plain text, and change letters at once when the device asks for reduced motion.`},

{id:'dodging-letters',name:'Dodging letters',cat:'Text',level:'Easy',color:'#ff9478',fill:true,
desc:'The letters are shy. They jump out of the way of your pointer, spin, and sneak back when it is gone.',
html:`<div class="dodging">Please do not touch the letters</div>`,
css:o=>`.dodging {
  --scared: ${o.color};   /* color of a letter that is running away */
  --reach: ${Math.round(120*o.size)};       /* how close you can get, in pixels */
  --speed: ${o.speed};
  height: 420px;
  box-sizing: border-box;
  padding: 5%;
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  justify-content: center;
  gap: 0 .26em;
  overflow: hidden;
  background: #000;
  color: #fff;
  font: 800 clamp(44px, 9.5vw, 108px)/1.02 system-ui, sans-serif;
  letter-spacing: -.03em;
  cursor: crosshair;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
}
.dodging span { display: inline-block; white-space: nowrap; }`,
js:`document.querySelectorAll('.dodging').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) return;
  const css = getComputedStyle(box);
  const reach = +css.getPropertyValue('--reach'), speed = +css.getPropertyValue('--speed');
  const scared = css.getPropertyValue('--scared');

  // One span per word, one span per letter
  const text = box.textContent.trim();
  box.setAttribute('role', 'text');
  box.setAttribute('aria-label', text);
  const letters = [];
  box.replaceChildren(...text.split(/\\s+/).map(word => {
    const wrap = document.createElement('span');
    wrap.setAttribute('aria-hidden', 'true');
    for (const ch of word) {
      const el = wrap.appendChild(document.createElement('span'));
      el.textContent = ch;
      letters.push({ el, x: 0, y: 0, vx: 0, vy: 0, a: 0, side: Math.random() < .5 ? -1 : 1, calmAt: 0 });
    }
    return wrap;
  }));

  const mouse = { x: -999, y: -999 };
  let running = false, last = 0;

  function frame(now) {
    const dt = Math.min(.03, (now - last) / 1000) * speed;
    last = now;
    let moving = 0;
    const b = box.getBoundingClientRect();
    for (const l of letters) {
      if (!l.home) {
        const r = l.el.getBoundingClientRect();
        l.home = { x: r.left - b.left + r.width / 2 - l.x, y: r.top - b.top + r.height / 2 - l.y };
      }
      const dx = l.home.x + l.x - mouse.x, dy = l.home.y + l.y - mouse.y, d = Math.hypot(dx, dy) || 1;
      if (d < reach) {   // run, and slip around the side
        const fear = (1 - d / reach) * 5200;
        l.vx += (dx / d - dy / d * .5 * l.side) * fear * dt;
        l.vy += (dy / d + dx / d * .5 * l.side) * fear * dt;
        l.calmAt = now + 350;
      }
      // Wait a moment before going home, and go slowly at first
      const pull = now < l.calmAt ? 12 : 70;
      l.vx += (-l.x * pull - l.vx * 7) * dt;
      l.vy += (-l.y * pull - l.vy * 7) * dt;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.a += (l.vx * .06 + l.x * .12 - l.a) * Math.min(1, dt * 10);
      const away = Math.hypot(l.x, l.y);
      l.el.style.transform = 'translate(' + l.x.toFixed(1) + 'px,' + l.y.toFixed(1) + 'px) rotate(' + l.a.toFixed(1) + 'deg)';
      l.el.style.color = away > 14 ? scared : '';
      moving += away + Math.abs(l.vx) + Math.abs(l.vy);
    }
    running = moving > .5;
    if (running) requestAnimationFrame(frame);
    else letters.forEach(l => { l.el.style.transform = ''; l.x = l.y = l.vx = l.vy = l.a = 0; });
  }

  const move = e => {
    const r = box.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  };
  const leave = () => { mouse.x = mouse.y = -999; };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', move);
  box.addEventListener('pointerleave', leave);
  box.addEventListener('pointercancel', leave);
  addEventListener('resize', () => letters.forEach(l => { l.home = null; }));
});`,
play:`const b=document.querySelector('.dodging');S(p=>{const a=p*Math.PI*2;M(b,innerWidth*(.08+.84*p),innerHeight*(.5+.22*Math.sin(a*1.5)));p===1&&b.dispatchEvent(new PointerEvent('pointerleave'))},3200)`,every:5200,
prompt:o=>`Create a "Dodging letters" text effect in plain HTML, CSS and JavaScript with no libraries. A large white headline on black is split into letters without breaking words. When the pointer or finger comes within ${Math.round(120*o.size)}px of a letter, the letter runs away, slips around the side, leans into its movement, and turns ${o.color}. It waits about a third of a second after the danger has passed, then springs back to its place. Run it at ${o.speed}x speed. Stop the loop when every letter is home, keep the full sentence readable for screen readers, and leave the headline still when the device asks for reduced motion.`},

{id:'strip-slices',name:'Strip slices',cat:'Transitions',level:'Easy',color:'#ff9478',
desc:'The page is cut into tall strips that shoot up and down like a shredder, starting where you tap.',
html:`<div class="strip-slices" tabindex="0" role="button" aria-label="Show next section">
  <section><h2>First cut</h2></section>
  <section><h2>Second cut</h2></section>
  <section><h2>Final cut</h2></section>
</div>`,
css:o=>`.strip-slices {
  --flash: ${o.color};
  --time: ${Math.round(700/o.speed)};     /* one strip, in milliseconds */
  --strip: ${Math.round(110*o.size)};    /* strip width in pixels */
  position: relative;
  height: 100vh;
  overflow: hidden;
  cursor: pointer;
}
.strip-slices section { position: absolute; inset: 0; display: grid; place-items: center; }
.strip-slices h2 {
  margin: 0;
  font: 800 clamp(44px, 12vw, 130px)/1 system-ui, sans-serif;
  letter-spacing: -.05em;
}
.strip-slices section:nth-of-type(1) { background: #0b1590; color: #fff; z-index: 1; }
.strip-slices section:nth-of-type(2) { background: #000; color: #ff9478; }
.strip-slices section:nth-of-type(3) { background: #1f2ed1; color: #fff; }
.strip-slices .strip { position: absolute; top: 0; height: 100%; overflow: hidden; z-index: 3; }
.strip-slices .flash { z-index: 2; background: var(--flash); }`,
js:`document.querySelectorAll('.strip-slices').forEach(box => {
  const pages = [...box.querySelectorAll('section')];
  let now = 0, busy = false;

  async function swap(x) {
    if (busy) return;
    busy = true;
    const css = getComputedStyle(box);
    const old = pages[now], next = pages[now = (now + 1) % pages.length];
    const w = box.clientWidth, time = +css.getPropertyValue('--time');
    const count = Math.max(3, Math.round(w / css.getPropertyValue('--strip')));
    const strips = [], moves = [];

    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (let n = 0; n < count; n++) {
        const left = n * w / count;
        const wait = Math.abs((n + .5) / count - x / w) * time * .9;
        for (const name of ['strip', 'strip flash']) {
          const strip = document.createElement('div');
          strip.className = name;
          strip.style.left = left + 'px';
          strip.style.width = w / count + 1 + 'px';
          if (name === 'strip') {   // its own slice of the old page
            const copy = old.cloneNode(true);
            copy.setAttribute('aria-hidden', 'true');
            copy.style.cssText = 'inset:0 auto 0 ' + -left + 'px; width:' + w + 'px; background:' + getComputedStyle(old).background + '; color:' + getComputedStyle(old).color;
            strip.append(copy);
          }
          strips.push(strip);
          moves.push(strip.animate(
            { transform: ['none', 'translateY(' + (n % 2 ? 101 : -101) + '%)'] },
            { duration: time, delay: wait + (name === 'strip' ? 0 : 110), easing: 'cubic-bezier(.7, 0, .2, 1)', fill: 'both' }
          ).finished);
        }
      }
      box.append(...strips);
    }
    old.style.zIndex = 0;
    next.style.zIndex = 1;
    await Promise.all(moves);
    strips.forEach(strip => strip.remove());
    busy = false;
  }

  box.addEventListener('click', e => swap(e.clientX - box.getBoundingClientRect().left));
  box.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    swap(box.clientWidth / 2);
  });
});`,
play:`document.querySelector('.strip-slices').dispatchEvent(new MouseEvent('click',{clientX:innerWidth*Math.random(),clientY:9}))`,every:2600,
prompt:o=>`Create a section transition called "Strip slices" in plain HTML, CSS and JavaScript with no libraries. A full-height box holds several full-size sections on top of each other. On click or tap, the current section is cut into vertical strips about ${Math.round(110*o.size)}px wide, each showing its own part of the page. Neighboring strips shoot in opposite directions, one up and the next down, starting with the strip that was clicked and spreading outward. A solid ${o.color} strip follows 110ms behind each one, and the next section is underneath. Each strip takes ${Math.round(700/o.speed)}ms with a strong ease in and out. Ignore clicks while it is running, loop back to the first section, support Enter and Space, and switch instantly when the device asks for reduced motion.`},

{id:'page-peel',name:'Page peel',cat:'Transitions',level:'Advanced',color:'#ff9478',
desc:'Grab the curled corner and peel the page off like a sticker, or just tap to let it turn by itself.',
html:`<div class="page-peel" tabindex="0" role="button" aria-label="Turn the page">
  <section><h2>Peel me</h2></section>
  <section><h2>Page two</h2></section>
  <section><h2>The end</h2></section>
</div>`,
css:o=>`.page-peel {
  --back: ${o.color};     /* the back of the paper */
  --time: ${Math.round(1100/o.speed)};    /* milliseconds */
  --corner: ${Math.round(70*o.size)};    /* curled corner in pixels */
  position: relative;
  height: 100vh;
  overflow: hidden;
  cursor: grab;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
}
.page-peel section { position: absolute; inset: 0; display: grid; place-items: center; }
.page-peel h2 {
  margin: 0;
  font: 800 clamp(44px, 12vw, 130px)/1 system-ui, sans-serif;
  letter-spacing: -.05em;
}
.page-peel section:nth-of-type(1) { background: #0b1590; color: #fff; }
.page-peel section:nth-of-type(2) { background: #000; color: #fff; }
.page-peel section:nth-of-type(3) { background: #1f2ed1; color: #fff; }
.page-peel canvas { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 3; pointer-events: none; }`,
js:`document.querySelectorAll('.page-peel').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const back = css.getPropertyValue('--back'), time = +css.getPropertyValue('--time');
  const rest = +css.getPropertyValue('--corner');
  const pages = [...box.querySelectorAll('section')];
  const canvas = box.appendChild(document.createElement('canvas'));
  const ctx = canvas.getContext('2d');
  let w, h, now = 0, busy = false, drag = null, tip = { x: 0, y: 0 };

  // Where the corner sits when nobody touches it, and when the page is gone
  const home = () => ({ x: w - rest, y: h - rest * .8 });
  const gone = () => ({ x: -w * 1.3 - h * .7, y: h * .6 });

  function draw() {
    const page = pages[now];
    pages.forEach((p, n) => { p.style.zIndex = n === now ? 2 : n === (now + 1) % pages.length ? 1 : 0; });
    ctx.clearRect(0, 0, w, h);
    const long = Math.hypot(w - tip.x, h - tip.y);
    if (long < 2) return page.style.clipPath = '';

    // The fold is halfway between the real corner and where the corner is now
    const nx = (w - tip.x) / long, ny = (h - tip.y) / long;
    const mx = (w + tip.x) / 2, my = (h + tip.y) / 2;
    const side = p => (p[0] - mx) * nx + (p[1] - my) * ny;
    const cut = keep => {   // the part of the page on one side of the fold
      const out = [], all = [[0, 0], [w, 0], [w, h], [0, h]];
      all.forEach((a, i) => {
        const b = all[(i + 1) % 4], sa = side(a) * keep, sb = side(b) * keep;
        if (sa >= 0) out.push(a);
        if (sa * sb < 0) out.push([a[0] + (b[0] - a[0]) * sa / (sa - sb), a[1] + (b[1] - a[1]) * sa / (sa - sb)]);
      });
      return out;
    };
    const flat = cut(-1), lifted = cut(1);
    page.style.clipPath = 'polygon(' + (flat.length ? flat.map(p => p[0] + 'px ' + p[1] + 'px').join() : '0 0') + ')';

    const shape = points => {
      ctx.beginPath();
      points.forEach(p => ctx.lineTo(p[0], p[1]));
      ctx.closePath();
    };
    const along = (from, to, stops) => {
      const g = ctx.createLinearGradient(mx + nx * from, my + ny * from, mx + nx * to, my + ny * to);
      stops.forEach(([at, color]) => g.addColorStop(at, color));
      return g;
    };
    // Shadow on the page below
    shape(lifted);
    ctx.fillStyle = along(0, Math.min(90, long * .6), [[0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]);
    ctx.fill();
    // The lifted part, mirrored over the fold, with light on the bend
    shape(lifted.map(p => { const s = side(p) * 2; return [p[0] - nx * s, p[1] - ny * s]; }));
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.5)';
    ctx.shadowBlur = 26;
    ctx.fillStyle = back;
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = along(0, -Math.min(170, long / 2), [[0, 'rgba(0,0,0,.45)'], [.16, 'rgba(0,0,0,.1)'], [.34, 'rgba(255,255,255,.55)'], [.6, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.14)']]);
    ctx.fill();
  }

  function glide(goal, ms, done) {
    const from = { ...tip }, start = performance.now(), arc = ms > 500 ? h * .3 : 0;
    busy = true;
    (function frame() {
      const p = Math.min(1, (performance.now() - start) / ms);
      const e = p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
      tip = { x: from.x + (goal.x - from.x) * e, y: from.y + (goal.y - from.y) * e - Math.sin(p * Math.PI) * arc };
      draw();
      if (p < 1) return requestAnimationFrame(frame);
      busy = false;
      done?.();
    })();
  }
  function turn() {
    if (busy) return;
    const finish = () => {
      pages[now].style.clipPath = '';
      now = (now + 1) % pages.length;
      tip = { x: w, y: h };
      calm ? (tip = home(), draw()) : glide(home(), 300);
    };
    calm ? finish() : glide(gone(), time, finish);
  }

  const at = e => {
    const r = box.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  box.addEventListener('pointerdown', e => { if (!busy) drag = { ...at(e), moved: false }; });
  box.addEventListener('pointermove', e => {
    if (!drag) return;
    const p = at(e);
    if (!drag.moved && Math.hypot(p.x - drag.x, p.y - drag.y) < 8) return;
    if (!drag.moved) { drag.moved = true; try { box.setPointerCapture(e.pointerId); } catch {} }
    if (calm) return;
    tip = { x: Math.min(w - 4, p.x), y: Math.min(h - 4, p.y) };
    draw();
  });
  const drop = () => {
    if (!drag) return;
    const { moved } = drag;
    drag = null;
    if (!moved) return turn();
    tip.x < w * .55 || calm ? turn() : glide(home(), 300);
  };
  box.addEventListener('pointerup', drop);
  box.addEventListener('pointercancel', () => { if (drag?.moved) glide(home(), 300); drag = null; });
  box.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); }
  });
  new ResizeObserver(() => {
    const dpr = Math.min(2, devicePixelRatio);
    w = box.clientWidth;
    h = box.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!busy) { tip = home(); draw(); }
  }).observe(box);
});`,
play:`document.querySelector('.page-peel').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))`,every:3000,
prompt:o=>`Create a "Page peel" section transition in plain HTML, CSS and JavaScript with no libraries. Several full-size sections lie on top of each other like sheets of paper. The bottom right corner of the top sheet is always curled by about ${Math.round(70*o.size)}px. Visitors can drag to peel the sheet: the fold is the line halfway between the real corner and the pointer, the flat part is cut with a clip-path polygon, and the lifted part is mirrored over the fold on a canvas. The back of the paper is ${o.color} with light and shade along the bend, plus soft shadows. Letting go past the middle finishes the turn, otherwise the sheet falls back. A tap, Enter or Space turns the page by itself in ${Math.round(1100/o.speed)}ms. Loop through the sections, and switch without movement when the device asks for reduced motion.`},

{id:'glitch-cut',name:'Glitch cut',cat:'Transitions',level:'Easy',color:'#ff9478',
desc:'The signal breaks. Slices jump sideways, colors split, and the next page is suddenly there.',
html:`<div class="glitch-cut" tabindex="0" role="button" aria-label="Show next section">
  <section><h2>No signal</h2></section>
  <section><h2>Hello again</h2></section>
  <section><h2>Lost you</h2></section>
</div>`,
css:o=>`.glitch-cut {
  --color: ${o.color};
  --time: ${Math.round(650/o.speed)};     /* milliseconds */
  --jump: ${Math.round(90*o.size)};     /* how far slices jump, in pixels */
  position: relative;
  height: 100vh;
  overflow: hidden;
  cursor: pointer;
}
.glitch-cut section { position: absolute; inset: 0; display: grid; place-items: center; }
.glitch-cut h2 {
  margin: 0;
  font: 800 clamp(44px, 12vw, 130px)/1 system-ui, sans-serif;
  letter-spacing: -.05em;
}
.glitch-cut section:nth-of-type(1) { background: #000; color: #fff; z-index: 1; }
.glitch-cut section:nth-of-type(2) { background: #0b1590; color: #fff; }
.glitch-cut section:nth-of-type(3) { background: #1f2ed1; color: #fff; }
.glitch-cut .mess { position: absolute; inset: 0; z-index: 3; overflow: hidden; pointer-events: none; }
.glitch-cut .mess i { position: absolute; background: var(--color); }`,
js:`document.querySelectorAll('.glitch-cut').forEach(box => {
  const pages = [...box.querySelectorAll('section')];
  const rand = (from, to) => from + Math.random() * (to - from);
  let now = 0, busy = false;

  function swap() {
    if (busy) return;
    const css = getComputedStyle(box);
    const old = pages[now], next = pages[now = (now + 1) % pages.length];
    const show = () => { old.style.zIndex = 0; next.style.zIndex = 1; };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return show();
    busy = true;
    const time = +css.getPropertyValue('--time'), jump = +css.getPropertyValue('--jump');
    const color = css.getPropertyValue('--color');
    const looks = [old, next].map(p => { const s = getComputedStyle(p); return 'background:' + s.background + ';color:' + s.color; });
    const mess = box.appendChild(document.createElement('div'));
    mess.className = 'mess';
    const STEPS = 11;
    let step = 0;

    // A new broken picture every few milliseconds, with nothing smooth in between
    const timer = setInterval(broken, time / STEPS);
    function broken() {
      if (++step > STEPS) {
        clearInterval(timer);
        mess.remove();
        busy = false;
        return;
      }
      const p = step / STEPS, power = Math.sin(p * Math.PI) * jump;
      if (step === 6) show();
      const bits = [];
      for (let y = 0; y < 100;) {
        const tall = rand(3, 20), which = Math.random() < p ? 1 : 0;
        const slice = [old, next][which].cloneNode(true);
        const split = rand(.05, .16) * power;
        slice.style.cssText = looks[which] + ';clip-path:inset(' + y + '% 0 ' + Math.max(0, 100 - y - tall - .2) + '% 0);transform:translateX('
          + (Math.random() < .6 ? rand(-power, power) : 0) + 'px) skewX(' + (Math.random() < .2 ? rand(-14, 14) : 0) + 'deg);text-shadow:'
          + split + 'px 0 ' + color + ',' + -split + 'px 0 #3a49e6';
        bits.push(slice);
        y += tall;
      }
      for (let n = 0; n < 5 * Math.sin(p * Math.PI); n++) {
        const bar = document.createElement('i');
        bar.style.cssText = 'left:' + rand(-10, 80) + '%;top:' + rand(0, 98) + '%;width:' + rand(6, 45) + '%;height:' + rand(.5, 5) + '%;' + (Math.random() < .3 ? 'background:#fff' : '');
        bits.push(bar);
      }
      mess.replaceChildren(...bits);
    }
    broken();
  }

  box.addEventListener('click', swap);
  box.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); swap(); }
  });
});`,
play:`document.querySelector('.glitch-cut').click()`,every:2200,
prompt:o=>`Create a section transition called "Glitch cut" in plain HTML, CSS and JavaScript with no libraries. A full-height box holds several full-size sections on top of each other. On click or tap, the picture breaks for ${Math.round(650/o.speed)}ms: in 11 hard steps with no smooth movement, cut the page into random horizontal slices, move them sideways by up to ${Math.round(90*o.size)}px, and skew a few. The slices show more and more of the next section. Split the text colors with ${o.color} on one side and #3a49e6 on the other, and add a few solid bars in ${o.color} and white. The mess is strongest in the middle, then ends with a clean next section. Ignore clicks while it is running, loop back to the first section, support Enter and Space, and switch instantly when the device asks for reduced motion.`},

{id:'zoom-through-word',name:'Zoom through a word',cat:'Scroll',level:'Advanced',color:'#ff9478',scroll:true,bare:true,
desc:'A giant word is a window. Keep scrolling and you fly through one of its letters into the next section.',
html:`<div class="zoom-word" data-word="DIVE">
  <section>
    <h2>You are inside</h2>
    <p>Keep going.</p>
  </section>
</div>`,
css:o=>`.zoom-word {
  --cover: #000;      /* the wall with the word cut out */
  --size: ${o.size};
  height: ${Math.round(330/o.speed)}vh;     /* longer = slower zoom */
}
.zoom-word section {   /* the page behind the word */
  position: sticky;
  top: 0;
  height: 100vh;
  display: grid;
  place-content: center;
  text-align: center;
  overflow: hidden;
  background: ${o.color};
  color: ${dark(o.color)?'#ffffff':'#000000'};
}
.zoom-word h2 { margin: 0; font: 800 clamp(40px, 9vw, 110px)/1 system-ui, sans-serif; letter-spacing: -.04em; }
.zoom-word p { margin: 14px 0 0; font: 500 clamp(16px, 2.4vw, 22px)/1.4 system-ui, sans-serif; }
.zoom-word h2,
.zoom-word p { opacity: var(--show, 1); }   /* the text waits until you are through */
.zoom-word canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }`,
js:`document.querySelectorAll('.zoom-word').forEach(box => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return box.style.height = 'auto';
  const css = getComputedStyle(box);
  const cover = css.getPropertyValue('--cover'), word = box.dataset.word;
  const page = box.querySelector('section');
  const canvas = page.appendChild(document.createElement('canvas'));
  const ctx = canvas.getContext('2d');
  let w, h, dpr, font, goal;

  const write = c => {
    c.font = '900 ' + font + 'px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(word, 0, 0);
  };

  // Find the thickest spot of any letter, so the zoom always goes through solid ink
  function aim() {
    const small = document.createElement('canvas'), k = 240 / w;
    const sw = small.width = 240, sh = small.height = Math.ceil(font * 1.2 * k);
    const c = small.getContext('2d');
    c.translate(sw / 2, sh / 2);
    c.scale(k, k);
    write(c);
    const ink = c.getImageData(0, 0, sw, sh).data, room = new Float32Array(sw * sh);
    let best = { room: 0, x: 0, y: 0 };
    // Two passes give every ink pixel its distance to the edge of the letter
    for (let i = 0; i < room.length; i++) if (ink[i * 4 + 3] > 128)
      room[i] = 1 + Math.min(i % sw ? room[i - 1] : 0, i >= sw ? room[i - sw] : 0, i >= sw && i % sw ? room[i - sw - 1] : 0, i >= sw ? room[i - sw + 1] : 0);
    for (let i = room.length - 1; i >= 0; i--) {
      if (!room[i]) continue;
      room[i] = Math.min(room[i], 1 + Math.min(room[i + 1] ?? 0, room[i + sw] ?? 0, room[i + sw + 1] ?? 0, room[i + sw - 1] ?? 0));
      const x = i % sw - sw / 2 + .5, y = Math.floor(i / sw) - sh / 2 + .5;
      const score = room[i] - Math.abs(x) / sw * 2;   // prefer the middle of the word
      if (score > best.room) best = { room: score, x: x / k, y: y / k };
    }
    best.zoom = Math.hypot(w, h) / 2 / Math.max(1, (best.room - 1) / k) * 1.6;
    return best;
  }

  let waiting = false;
  function draw() {
    waiting = false;
    const far = box.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, -box.getBoundingClientRect().top / far));
    const q = Math.min(1, p / .82), e = q * q * (3 - 2 * q);   // the last part shows the page alone
    page.style.setProperty('--show', Math.max(0, (p - .72) / .16));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (q >= 1) return;
    ctx.fillStyle = cover;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'destination-out';
    const zoom = goal.zoom ** e, slide = Math.min(1, e * 1.6);
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, (w / 2 + goal.x * (1 - slide)) * dpr, (h / 2 + goal.y * (1 - slide)) * dpr);
    ctx.translate(-goal.x, -goal.y);
    write(ctx);
  }
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };

  new ResizeObserver(() => {
    dpr = Math.min(2, devicePixelRatio);
    w = page.clientWidth;
    h = page.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    font = 100;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.font = '900 100px system-ui, sans-serif';
    font = Math.min(w * .9 / ctx.measureText(word).width * 100, h * .9) * Math.min(1.1, css.getPropertyValue('--size'));
    goal = aim();
    draw();
  }).observe(page);
  addEventListener('scroll', ask, { passive: true });
});`,
play:`const m=document.documentElement.scrollHeight-innerHeight,t0=performance.now();const f=t=>{const p=Math.min(1,Math.max(0,(t-t0)/3800));scrollTo(0,m*(LOOP?.5-.5*Math.cos(Math.min(1,p*1.25)*Math.PI):.5-.5*Math.cos(p*Math.PI)));p<1?requestAnimationFrame(f):LOOP&&setTimeout(()=>scrollTo(0,0),500)};requestAnimationFrame(f)`,every:5400,
prompt:o=>`Create a scroll animation called "Zoom through a word" in plain HTML, CSS and JavaScript with no libraries. A sticky full-screen section with a ${o.color} background sits inside a track that is ${Math.round(330/o.speed)}vh tall. A canvas covers it in black with one huge word cut out, so the section shows through the letters. The word is ${Math.round(o.size*100)}% of normal size. As the visitor scrolls, the word grows smoothly until the screen has passed through one of its letters and the black is gone. Find the zoom point automatically: measure the letters' pixels and pick the thickest solid spot near the middle of the word. Tie it to scroll position in both directions, update with requestAnimationFrame, refit on resize, and show the section normally when the device asks for reduced motion.`},

{id:'stacking-cards',name:'Stacking cards',cat:'Scroll',level:'Easy',color:'#ff9478',scroll:true,bare:true,
desc:'Cards slide up and land on a pile. The ones underneath lean back and sink away as you scroll.',
html:`<div class="stack-cards">
  <article><h2>Plan it</h2><p>Every good thing starts on paper.</p></article>
  <article><h2>Build it</h2><p>Then it gets loud for a while.</p></article>
  <article><h2>Ship it</h2><p>And then it belongs to everyone.</p></article>
</div>`,
css:o=>`.stack-cards {
  --edge: ${Math.round(18*o.size)}px;      /* how much of each older card stays visible */
  --gap: ${Math.round(46/o.speed)}vh;      /* scroll distance between cards */
  padding: 9vh max(16px, 7vw) 30vh;
  background: #000;
}
.stack-cards article {
  position: sticky;
  top: calc(9vh + var(--n) * var(--edge));
  height: 68vh;
  box-sizing: border-box;
  margin-bottom: var(--gap);
  padding: clamp(22px, 5vw, 56px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-radius: 22px;
  transform-origin: 50% 0;
  background: #0b1590;
  color: #fff;
  box-shadow: 0 -14px 40px rgb(0 0 0 / .45);
}
.stack-cards article:nth-child(2) { background: #2a3be0; }
.stack-cards article:nth-child(3) { background: ${o.color}; color: ${dark(o.color)?'#ffffff':'#000000'}; margin-bottom: 0; }
.stack-cards h2 { margin: 0; font: 800 clamp(40px, 10vw, 120px)/1 system-ui, sans-serif; letter-spacing: -.05em; }
.stack-cards p { margin: 0; font: 500 clamp(17px, 2.4vw, 24px)/1.4 system-ui, sans-serif; }`,
js:`document.querySelectorAll('.stack-cards').forEach(box => {
  const cards = [...box.children];
  cards.forEach((card, n) => card.style.setProperty('--n', n));   // each card stops a bit lower
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let waiting = false;
  function draw() {
    waiting = false;
    // How far has each card covered the one before it? 0 = not yet, 1 = fully
    const cover = cards.map((card, n) => {
      const stop = parseFloat(getComputedStyle(card).top);
      return n ? Math.min(1, Math.max(0, 1 - (card.offsetTop - box.offsetTop - (scrollY - top()) - stop) / card.offsetHeight)) : 1;
    });
    cards.forEach((card, n) => {
      const deep = cover.slice(n + 1).reduce((a, b) => a + b, 0);
      card.style.transform = 'perspective(1200px) scale(' + (1 - deep * .055) + ') rotateX(' + deep * -5 + 'deg)';
      card.style.filter = deep ? 'brightness(' + (1 - deep * .3) + ')' : '';
    });
  }
  const top = () => box.getBoundingClientRect().top + scrollY;
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  draw();
});`,
play:`const m=document.documentElement.scrollHeight-innerHeight,t0=performance.now();const f=t=>{const p=Math.min(1,Math.max(0,(t-t0)/(LOOP?4600:2800)));scrollTo(0,m*(.5-.5*Math.cos(p*Math.PI*(LOOP?2:1))));p<1&&requestAnimationFrame(f)};requestAnimationFrame(f)`,every:5400,
prompt:o=>`Create a scroll animation called "Stacking cards" in plain HTML, CSS and JavaScript with no libraries. Three large rounded cards, 68vh tall, use position sticky so each one slides up and lands on top of the last, stopping ${Math.round(18*o.size)}px lower so the top edges of older cards stay visible. The cards are dark blue, bright blue and ${o.color}, on black, with a big title at the top and one line of text at the bottom. While a new card covers the pile, the cards underneath shrink by about 5%, lean back 5 degrees in 3D and get darker, directly tied to scroll position in both directions. There is ${Math.round(46/o.speed)}vh of scrolling between cards. Update with requestAnimationFrame, and keep the plain sticky stack without shrinking or leaning when the device asks for reduced motion.`},

{id:'line-draws-itself',name:'Line draws itself',cat:'Scroll',level:'Easy',color:'#ff9478',scroll:true,bare:true,
desc:'A winding line runs down the page as you scroll and switches on each step when it gets there.',
html:`<div class="line-draw">
  <div class="step"><h2>Say hello</h2><p>Tell us what you have in mind.</p></div>
  <div class="step"><h2>See a sketch</h2><p>First ideas arrive within a week.</p></div>
  <div class="step"><h2>Try it out</h2><p>Click around and break things.</p></div>
  <div class="step"><h2>Go live</h2><p>Pop something fizzy.</p></div>
</div>`,
css:o=>`.line-draw {
  --line: ${o.color};
  --width: ${Math.round(8*o.size)};      /* line width in pixels */
  --follow: ${+(.14*o.speed).toFixed(3)};   /* how fast the line catches up, 0 to 1 */
  position: relative;
  padding: 34vh max(20px, 7vw);
  display: grid;
  gap: 34vh;
  background: #000;
  color: #fff;
}
.line-draw svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.line-draw path { fill: none; stroke: #16208f; stroke-width: var(--width); stroke-linecap: round; }
.line-draw path + path { stroke: var(--line); }
.line-draw circle { fill: #fff; }
.line-draw .step {
  position: relative;
  width: min(58%, 440px);
  opacity: .28;
  transform: translateY(18px);
  transition: opacity .5s, transform .6s cubic-bezier(.2, 1.7, .4, 1);
}
.line-draw .step:nth-of-type(even) { justify-self: end; text-align: right; }
.line-draw .step.on { opacity: 1; transform: none; }
.line-draw h2 { margin: 0; font: 800 clamp(30px, 6vw, 68px)/1 system-ui, sans-serif; letter-spacing: -.04em; }
.line-draw p { margin: 12px 0 0; font: 500 clamp(16px, 2.2vw, 21px)/1.4 system-ui, sans-serif; }`,
js:`document.querySelectorAll('.line-draw').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const follow = +css.getPropertyValue('--follow'), width = +css.getPropertyValue('--width');
  const steps = [...box.querySelectorAll('.step')];
  const make = name => document.createElementNS('http://www.w3.org/2000/svg', name);
  const svg = make('svg'), track = make('path'), line = make('path'), tip = make('circle');
  svg.setAttribute('aria-hidden', 'true');
  tip.setAttribute('r', width);
  svg.append(track, line, tip);
  box.prepend(svg);
  let total = 0, heights = [], drawn = 0, running = false;

  // Build one curve that swings past the open side of every step
  function build() {
    const w = box.clientWidth, h = box.clientHeight;
    const stops = [[w / 2, 0]];
    steps.forEach((step, n) => stops.push([n % 2 ? w * .2 : w * .8, step.offsetTop + step.offsetHeight / 2]));
    stops.push([w / 2, h]);
    let d = 'M' + stops[0];
    for (let n = 1; n < stops.length; n++) {
      const [ax, ay] = stops[n - 1], [bx, by] = stops[n], half = (by - ay) * .55;
      d += 'C' + [ax, ay + half, bx, by - half, bx, by];
    }
    track.setAttribute('d', d);
    line.setAttribute('d', d);
    total = line.getTotalLength();
    // Remember how far down the page the line is at 200 places
    heights = Array.from({ length: 201 }, (_, n) => line.getPointAtLength(total * n / 200).y);
    wake();
  }

  function draw() {
    const y = calm ? Infinity : innerHeight * .62 - box.getBoundingClientRect().top;
    const place = heights.findIndex(v => v >= y);
    const goal = place < 0 ? total : total * place / 200;
    drawn += (goal - drawn) * (calm ? 1 : follow);
    line.style.strokeDasharray = drawn + ' ' + (total + 9);
    line.style.opacity = drawn > 1 ? 1 : 0;
    const p = line.getPointAtLength(drawn);
    tip.setAttribute('cx', p.x);
    tip.setAttribute('cy', p.y);
    steps.forEach(step => step.classList.toggle('on', p.y > step.offsetTop + step.offsetHeight * .35));
    running = Math.abs(goal - drawn) > .5;
    if (running) requestAnimationFrame(draw);
  }
  const wake = () => { if (!running) { running = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', wake, { passive: true });
  new ResizeObserver(build).observe(box);
});`,
play:`const m=document.documentElement.scrollHeight-innerHeight,t0=performance.now();const f=t=>{const p=Math.min(1,Math.max(0,(t-t0)/(LOOP?7000:4200)));scrollTo(0,m*(.5-.5*Math.cos(p*Math.PI*(LOOP?2:1))));p<1&&requestAnimationFrame(f)};requestAnimationFrame(f)`,every:7800,
prompt:o=>`Create a scroll animation called "Line draws itself" in plain HTML, CSS and JavaScript with no libraries. Four steps, each with a title and one line of text, alternate between the left and right side of a tall black section. An SVG curve, built in code from the position of each step, winds down the page past the open side of every step. A dark blue track shows the whole route, and a ${o.color} line ${Math.round(8*o.size)}px wide draws over it as the visitor scrolls, with a white dot on its tip that stays around 62% of the way down the screen and catches up softly at ${o.speed}x speed. Each step is faint until the line reaches it, then it brightens and pops into place, and it fades again when scrolling back. Rebuild the curve on resize, and show the finished line and all steps when the device asks for reduced motion.`},

{id:'gooey-blobs',name:'Gooey blobs',cat:'Glass and liquid',level:'Easy',color:'#ff9478',fill:true,
desc:'A sticky blob chases your pointer, swallows the drops it meets and stretches before it lets go. Tap to splat.',
html:`<div class="gooey"></div>`,
css:o=>`.gooey {
  --goo: ${o.color};
  --size: ${Math.round(110*o.size)};      /* biggest blob in pixels */
  --speed: ${o.speed};
  position: relative;
  height: 420px;
  overflow: hidden;
  background: #0b1590;
  touch-action: pan-y;
}
.gooey div { position: absolute; inset: 0; }
.gooey i {
  position: absolute;
  left: 0;
  top: 0;
  border-radius: 50%;
  background: var(--goo);
  will-change: transform;
}`,
js:`document.querySelectorAll('.gooey').forEach((box, id) => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const size = +css.getPropertyValue('--size'), speed = +css.getPropertyValue('--speed');

  // The trick: blur everything, then make the soft edges hard again, so near shapes melt together
  box.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="goo-' + id + '" color-interpolation-filters="sRGB">'
    + '<feGaussianBlur stdDeviation="' + size * .13 + '"/><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -11"/></filter></svg><div></div>';
  const layer = box.lastElementChild;
  layer.style.filter = 'url(#goo-' + id + ')';

  const blob = r => {
    const el = layer.appendChild(document.createElement('i'));
    el.style.width = el.style.height = r * 2 + 'px';
    return { el, r, x: 0, y: 0, vx: 0, vy: 0, k: Math.random() * 9 };
  };
  const tail = [.5, .4, .31, .23, .16].map(k => blob(size * k));   // follows the pointer, one after another
  const drops = Array.from({ length: 9 }, (_, n) => blob(size * (.16 + n % 3 * .08)));
  let w = 0, h = 0, visible = true, last = 0, touched = -9e9;
  const mouse = { x: 0, y: 0 };

  function move(dt, t) {
    if (performance.now() - touched > 2500) {   // wander when nobody is there
      mouse.x = w * (.5 + .3 * Math.sin(t * .7));
      mouse.y = h * (.5 + .26 * Math.sin(t * 1.1));
    }
    tail.forEach((b, n) => {
      const to = n ? tail[n - 1] : mouse;
      b.vx += ((to.x - b.x) * (n ? 90 : 60) - b.vx * 11) * dt;
      b.vy += ((to.y - b.y) * (n ? 90 : 60) - b.vy * 11) * dt;
    });
    for (const b of drops) {
      const dx = tail[0].x - b.x, dy = tail[0].y - b.y, d = Math.hypot(dx, dy) || 1;
      if (d < size * 1.25) { b.vx += dx / d * 240 * dt; b.vy += dy / d * 240 * dt; }   // sticky
      b.vx += Math.sin(t * .8 + b.k) * 46 * dt - b.vx * .9 * dt;
      b.vy += Math.cos(t * .6 + b.k * 2) * 46 * dt - b.vy * .9 * dt;
      if (b.x < b.r) b.vx += 400 * dt;
      if (b.x > w - b.r) b.vx -= 400 * dt;
      if (b.y < b.r) b.vy += 400 * dt;
      if (b.y > h - b.r) b.vy -= 400 * dt;
    }
    for (const b of [...tail, ...drops]) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const v = Math.hypot(b.vx, b.vy), long = 1 + Math.min(.45, v / 2200);
      b.el.style.transform = 'translate(' + (b.x - b.r) + 'px,' + (b.y - b.r) + 'px) rotate(' + Math.atan2(b.vy, b.vx) + 'rad) scale(' + long + ',' + 1 / long + ')';
    }
  }

  function loop(now) {
    if (!visible) return;
    move(Math.min(.03, (now - last) / 1000) * speed, now / 1000 * speed);
    last = now;
    requestAnimationFrame(loop);
  }
  const point = e => {
    const r = box.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    touched = performance.now();
  };
  box.addEventListener('pointermove', point);
  box.addEventListener('pointerdown', e => {   // splat
    point(e);
    for (const b of drops) {
      const a = Math.random() * 7, push = 350 + Math.random() * 500;
      if (Math.hypot(b.x - tail[0].x, b.y - tail[0].y) > size * 1.4) continue;
      b.vx = Math.cos(a) * push;
      b.vy = Math.sin(a) * push;
    }
  });
  new ResizeObserver(() => {
    const first = !w;
    w = box.clientWidth;
    h = box.clientHeight;
    if (first) {
      tail.forEach(b => { b.x = w / 2; b.y = h / 2; });
      drops.forEach((b, n) => { b.x = w * (.1 + .8 * n / 8); b.y = h * (.25 + .5 * (n * .37 % 1)); });
    }
    move(0, 0);
  }).observe(box);
  if (!calm) new IntersectionObserver(([e]) => {   // rest while off screen
    visible = e.isIntersecting;
    last = performance.now();
    if (visible) requestAnimationFrame(loop);
  }).observe(box);
});`,
play:`const b=document.querySelector('.gooey');S(p=>{const a=p*Math.PI*2;M(b,innerWidth*(.5-.38*Math.cos(a)),innerHeight*(.5+.28*Math.sin(a*2)));p===1&&b.dispatchEvent(new PointerEvent('pointerdown',{clientX:innerWidth*.12,clientY:innerHeight/2}))},3600)`,every:5200,
prompt:o=>`Create a "Gooey blobs" effect in plain HTML, CSS and JavaScript with no libraries. On a dark blue section, a ${o.color} blob made of five circles of shrinking size, the largest ${Math.round(110*o.size)}px wide, chases the pointer or finger, each circle springing after the one before it. Nine smaller drops float around, are pulled in when the blob comes near, and stretch before they separate. Melt nearby shapes together with an SVG filter that blurs the layer and then sharpens its transparency. Circles stretch in the direction they move. Clicking or tapping throws nearby drops outward. When nobody touches it, the blob wanders by itself. Run at ${o.speed}x speed, pause while off screen, and show a still picture when the device asks for reduced motion.`},

{id:'water-ripples',name:'Water ripples',cat:'Glass and liquid',level:'Advanced',color:'#ff9478',fill:true,
desc:'A pool with real moving waves. They bend the picture below, bounce off the edges and cross each other.',
html:`<div class="water-ripples" data-text="Dip in" role="img" aria-label="Dip in, written at the bottom of a pool"></div>`,
css:o=>`.water-ripples {
  --color: ${o.color};       /* the words under water */
  --drop: ${Math.round(16*o.size)};          /* size of a drop, in pixels */
  --speed: ${o.speed};
  position: relative;
  height: 420px;
  overflow: hidden;
  background: #0b1590;
  touch-action: pan-y;
}
.water-ripples canvas { position: absolute; inset: 0; width: 100%; height: 100%; }`,
js:`document.querySelectorAll('.water-ripples').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const speed = +css.getPropertyValue('--speed');
  const canvas = box.appendChild(document.createElement('canvas'));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const SCALE = 2;   // one water cell is 2 by 2 pixels
  const drop = Math.max(2, css.getPropertyValue('--drop') / SCALE);
  let w = 0, h = 0, now, before, floor, view, out, visible = true, last = 0, owed = 0, rain = 0;

  // The picture under the water. Use ctx.drawImage here for your own photo.
  function paint() {
    ctx.fillStyle = '#0b1590';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2433c4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 0; x < w; x += 22) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 0; y < h; y += 22) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
    ctx.fillStyle = css.getPropertyValue('--color');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 ' + Math.min(w * .27, h * .6) + 'px system-ui, sans-serif';
    ctx.fillText(box.dataset.text, w / 2, h / 2);
  }

  function poke(x, y, power) {
    const cx = x / SCALE, cy = y / SCALE;
    for (let j = Math.max(1, Math.floor(cy - drop)); j < Math.min(h - 1, cy + drop); j++)
      for (let i = Math.max(1, Math.floor(cx - drop)); i < Math.min(w - 1, cx + drop); i++) {
        const d = Math.hypot(i - cx, j - cy) / drop;
        if (d < 1) now[j * w + i] -= power * (.5 + .5 * Math.cos(d * Math.PI));
      }
  }

  // Each cell moves toward the average of its neighbors and overshoots: that is a wave
  function flow() {
    for (let y = 1; y < h - 1; y++) for (let i = y * w + 1, end = y * w + w - 1; i < end; i++)
      before[i] = ((now[i - 1] + now[i + 1] + now[i - w] + now[i + w]) / 2 - before[i]) * .986;
    [now, before] = [before, now];
  }

  function draw() {
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const sx = now[i - 1] - now[i + 1], sy = now[i - w] - now[i + w];
      // A sloped surface shows the floor from a different place, and catches light
      const fx = Math.min(w - 1, Math.max(0, x + (sx * .55 | 0))), fy = Math.min(h - 1, Math.max(0, y + (sy * .55 | 0)));
      const p = floor[fy * w + fx], light = (sx + sy) * 2.6;
      let r = (p & 255) + light, g = (p >> 8 & 255) + light, b = (p >> 16 & 255) + light * 1.2;
      r = r < 0 ? 0 : r > 255 ? 255 : r;
      g = g < 0 ? 0 : g > 255 ? 255 : g;
      b = b < 0 ? 0 : b > 255 ? 255 : b;
      out[i] = 0xff000000 | b << 16 | g << 8 | r;
    }
    ctx.putImageData(view, 0, 0);
  }

  function loop(t) {
    if (!visible) return;
    owed = Math.min(4, owed + (t - last) / 1000 * 75 * speed);
    last = t;
    if (t > rain) { rain = t + 1400 + Math.random() * 1200; poke(Math.random() * w * SCALE, Math.random() * h * SCALE, 26); }
    for (; owed >= 1; owed--) flow();
    draw();
    requestAnimationFrame(loop);
  }

  let from = null;
  const touch = power => e => {
    if (calm) return;
    const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const steps = from ? Math.min(12, Math.ceil(Math.hypot(x - from.x, y - from.y) / 10)) : 1;
    for (let n = 1; n <= steps; n++) poke(from ? from.x + (x - from.x) * n / steps : x, from ? from.y + (y - from.y) * n / steps : y, power);
    from = { x, y };
  };
  box.addEventListener('pointermove', touch(5));
  box.addEventListener('pointerdown', e => { from = null; touch(60)(e); });
  box.addEventListener('pointerleave', () => { from = null; });

  new ResizeObserver(() => {
    w = canvas.width = Math.ceil(box.clientWidth / SCALE);
    h = canvas.height = Math.ceil(box.clientHeight / SCALE);
    if (w < 3 || h < 3) return;
    now = new Float32Array(w * h);
    before = new Float32Array(w * h);
    paint();
    view = ctx.getImageData(0, 0, w, h);
    out = new Uint32Array(view.data.buffer);
    floor = out.slice();
  }).observe(box);
  if (!calm) new IntersectionObserver(([e]) => {   // rest while off screen
    visible = e.isIntersecting && w > 2;
    last = performance.now();
    if (visible) requestAnimationFrame(loop);
  }).observe(box);
});`,
play:`const b=document.querySelector('.water-ripples');b.dispatchEvent(new PointerEvent('pointerdown',{clientX:innerWidth*.25,clientY:innerHeight*.4}));setTimeout(()=>S(p=>{M(b,innerWidth*(.3+.5*p),innerHeight*(.55+.25*Math.sin(p*7)))},1600),600)`,every:4200,
prompt:o=>`Create a "Water ripples" effect in plain HTML, CSS and JavaScript with no libraries. Show a dark blue tiled pool floor with a large ${o.color} headline under water, drawn on a canvas at half resolution. Simulate the surface as a height grid with two buffers: each cell moves toward the average of its four neighbors, overshoots, and slowly loses energy, so waves spread, bounce off the edges and cross each other. Use the slope of the surface to shift which floor pixel is shown and to add light and dark. Moving the pointer or finger leaves a wake, tapping makes a big splash, drops are ${Math.round(16*o.size)}px in radius, and a random raindrop falls every two seconds or so. Run at ${o.speed}x speed, pause while off screen, rebuild on resize, and show still water when the device asks for reduced motion.`},

{id:'lava-lamp',name:'Lava lamp',cat:'Glass and liquid',level:'Advanced',color:'#ff9478',fill:true,
desc:'Warm wax rises, cools, sinks and melts back together. Hold your pointer on the glass to heat it up.',
html:`<div class="lava-lamp" role="img" aria-label="Lava lamp">
  <div class="cap"></div>
  <div class="glass"></div>
  <div class="base"></div>
</div>`,
css:o=>`.lava-lamp {
  --wax: ${o.color};
  --speed: ${o.speed};
  --size: ${o.size};       /* size of the wax blobs */
  height: 420px;
  display: grid;
  grid-template-rows: 9% 62% 19%;
  align-content: center;
  justify-items: center;
  overflow: hidden;
  background: radial-gradient(ellipse 60% 75% at 50% 55%, #0b1590, #000);
}
.lava-lamp .glass {
  position: relative;
  height: 100%;
  aspect-ratio: 5 / 8;
  clip-path: polygon(27% 0, 73% 0, 100% 100%, 0 100%);
  background: linear-gradient(90deg, #060b4a, #1f2ed1 45%, #060b4a);
  touch-action: pan-y;
}
.lava-lamp canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.lava-lamp .glass::after {   /* shine */
  content: "";
  position: absolute;
  inset: 5% 0 5% 0;
  background: linear-gradient(98deg, transparent 27%, rgb(255 255 255 / .3) 30% 33%, transparent 37%);
}
.lava-lamp .cap,
.lava-lamp .base {
  height: 100%;
  background: linear-gradient(90deg, #14141c, #8c98ff 35%, #2a2f55 60%, #14141c);
}
.lava-lamp .cap { aspect-ratio: 2.05; clip-path: polygon(14% 0, 86% 0, 100% 100%, 0 100%); }
.lava-lamp .base { aspect-ratio: 2.1; clip-path: polygon(3% 0, 97% 0, 74% 45%, 100% 100%, 0 100%, 26% 45%); }`,
js:`document.querySelectorAll('.lava-lamp').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const speed = +css.getPropertyValue('--speed'), size = +css.getPropertyValue('--size');
  const glass = box.querySelector('.glass');
  const canvas = glass.appendChild(document.createElement('canvas'));
  const W = canvas.width = 125, H = canvas.height = 200;   // small, then stretched smoothly
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = css.getPropertyValue('--wax');
  ctx.fillRect(0, 0, 1, 1);
  const [R, G, B] = ctx.getImageData(0, 0, 1, 1).data;
  const view = ctx.createImageData(W, H);
  let visible = true, last = 0, finger = null;

  const blobs = Array.from({ length: 9 }, (_, n) => ({
    x: W * (.3 + .4 * Math.random()), y: H * (.15 + .8 * n / 9), vx: 0, vy: 0,
    r: (9 + n * 7 % 9) * size, heat: Math.random(), k: Math.random() * 9
  }));

  function move(dt, t) {
    for (const b of blobs) {
      // Warm up at the bottom, cool down at the top, rise when warm
      const place = b.y / H;
      b.heat += ((place > .8 ? 1.15 : place < .22 ? -.2 : b.heat) - b.heat) * dt * .55;
      if (finger && Math.hypot(b.x - finger.x, b.y - finger.y) < 45) b.heat += dt * 1.6;
      b.heat = Math.min(1.5, b.heat - dt * .02);
      b.vy += ((.5 - b.heat) * 34 - b.vy * .9) * dt;
      b.vx += (Math.sin(t * .5 + b.k) * 7 - b.vx) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const wide = W * (.23 + .27 * b.y / H) - b.r * 1.2;   // the glass is narrow at the top
      if (Math.abs(b.x - W / 2) > wide) { b.x = W / 2 + Math.sign(b.x - W / 2) * Math.max(0, wide); b.vx *= -.4; }
      if (b.y > H - b.r * .4) { b.y = H - b.r * .4; b.vy = 0; }
      if (b.y < b.r * .6) { b.y = b.r * .6; b.vy = 0; }
    }
  }

  function draw() {
    const px = view.data;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      // Add up the pull of every blob. Above 1 is wax, so close blobs melt together.
      let f = 1.5 * Math.exp((y - H) / 16), gx = 0, gy = 0;
      for (const b of blobs) {
        const dx = x - b.x, dy = (y - b.y) * .86, d = dx * dx + dy * dy + 1, k = b.r * b.r / d;
        f += k * k;
        gx += dx * k * k / d;
        gy += dy * k * k / d;
      }
      const alpha = Math.min(1, Math.max(0, (f - .82) / .3));
      const thick = Math.min(1, (f - .8) * .55), long = Math.hypot(gx, gy) + 1e-6;
      const light = .62 + .5 * y / H + (1 - thick) * (-gx * .5 - gy * .75) / long * .42;   // lit from the upper left, glowing below
      px[i] = R * light + 255 * Math.max(0, light - 1);
      px[i + 1] = G * light + 200 * Math.max(0, light - 1);
      px[i + 2] = B * light + 160 * Math.max(0, light - 1);
      px[i + 3] = alpha * 255;
    }
    ctx.putImageData(view, 0, 0);
  }

  function loop(now) {
    if (!visible) return;
    if (now - last > 30) {
      const dt = Math.min(.06, (now - last) / 1000) * speed * 1.6;
      last = now;
      move(dt, now / 1000 * speed);
      draw();
    }
    requestAnimationFrame(loop);
  }
  const point = e => {
    const r = glass.getBoundingClientRect();
    finger = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  };
  glass.addEventListener('pointermove', point);
  glass.addEventListener('pointerdown', point);
  ['pointerleave', 'pointercancel'].forEach(type => glass.addEventListener(type, () => { finger = null; }));
  for (let n = 0; n < 90; n++) move(.05, n * .05);
  draw();
  if (!calm) new IntersectionObserver(([e]) => {   // rest while off screen
    visible = e.isIntersecting;
    if (visible) requestAnimationFrame(loop);
  }).observe(box);
});`,
play:``,every:60000,
prompt:o=>`Create a "Lava lamp" effect in plain HTML, CSS and JavaScript with no libraries. Draw a tapered glass lamp with a metal cap and base using CSS clip-path, on a dark blue glow. Inside, nine blobs of ${o.color} wax at ${Math.round(o.size*100)}% of normal size float on a small canvas that is stretched smoothly. Give each blob a temperature: it warms near the bottom, cools near the top, rises when warm and sinks when cool. Draw them as metaballs, so blobs that come close melt together, with light from the upper left and a warm glow toward the bottom. Holding the pointer or finger on the glass heats the wax there. Keep the blobs inside the narrowing glass, run at ${o.speed}x speed, pause while off screen, and show a still lamp when the device asks for reduced motion.`},

{id:'tilt-depth-card',thumb:.75,name:'3D tilt with light',cat:'Cards and images',level:'Easy',color:'#ff9478',center:true,
desc:'A picture built in layers. Tilt it and the layers slide apart like a tiny stage, with a lamp that follows you.',
html:`<div class="depth-card">
  <div class="inner">
    <i class="sky"></i>
    <i class="sun"></i>
    <i class="hill far"></i>
    <i class="hill near"></i>
    <i class="lamp"></i>
    <strong>Far away</strong>
  </div>
</div>`,
css:o=>`.depth-card {
  --x: 0;   /* pointer position, -1 to 1 */
  --y: 0;
  width: min(${Math.round(360*o.size)}px, 86vw);
  aspect-ratio: 4 / 3;
  perspective: 900px;
  touch-action: pan-y;
}
.depth-card .inner {
  position: relative;
  height: 100%;
  transform-style: preserve-3d;
  transform: rotateX(calc(var(--y) * -20deg)) rotateY(calc(var(--x) * 24deg));
  transition: transform ${Math.round(220/o.speed)}ms ease-out;
}
.depth-card i {
  position: absolute;
  inset: 0;
  border-radius: 18px;
  transition: transform ${Math.round(220/o.speed)}ms ease-out;
}
.depth-card .sky {   /* the shadow falls away from the light */
  background: linear-gradient(#0b1590, #2a3be0);
  box-shadow: calc(var(--x) * -34px) calc(var(--y) * -34px + 26px) 50px rgb(31 46 209 / .55);
}
.depth-card .sun {
  inset: 16% auto auto 56%;
  width: 27%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: ${o.color};
  transform: translateZ(26px) translate(calc(var(--x) * 12px), calc(var(--y) * 12px));
}
.depth-card .hill { overflow: hidden; }
.depth-card .far { background: radial-gradient(ellipse 72% 52% at 22% 104%, #080e52 99%, transparent); transform: translateZ(48px); }
.depth-card .near { background: radial-gradient(ellipse 78% 40% at 88% 106%, #000 99%, transparent), radial-gradient(ellipse 60% 24% at 20% 104%, #000 99%, transparent); transform: translateZ(74px); }
.depth-card .lamp {   /* soft light under the pointer */
  background: radial-gradient(circle at calc(50% + var(--x) * 50%) calc(50% + var(--y) * 50%), rgb(255 255 255 / .5), transparent 52%);
  mix-blend-mode: soft-light;
  transform: translateZ(75px);
  pointer-events: none;
}
.depth-card strong {
  position: absolute;
  left: 7%;
  bottom: 8%;
  color: #fff;
  font: 800 ${Math.round(38*o.size)}px/1 system-ui, sans-serif;
  letter-spacing: -.04em;
  transform: translateZ(112px);
  text-shadow: calc(var(--x) * -14px) calc(var(--y) * -14px + 8px) 12px rgb(0 0 0 / .7);
}
@media (prefers-reduced-motion: reduce) {
  .depth-card .inner { transform: none; }
}`,
js:`document.querySelectorAll('.depth-card').forEach(card => {
  const look = (x, y) => {
    card.style.setProperty('--x', x.toFixed(3));
    card.style.setProperty('--y', y.toFixed(3));
  };
  const limit = v => Math.min(1, Math.max(-1, v));
  const move = e => {   // the outer box never tilts, so it is safe to measure
    const r = card.getBoundingClientRect();
    look(limit((e.clientX - r.left) / r.width * 2 - 1), limit((e.clientY - r.top) / r.height * 2 - 1));
  };
  const rest = () => look(0, 0);
  card.addEventListener('pointermove', move);
  card.addEventListener('pointerdown', move);
  card.addEventListener('pointerleave', rest);
  card.addEventListener('pointercancel', rest);
});`,
play:`const b=document.querySelector('.depth-card');S(p=>{if(p===1)return b.dispatchEvent(new PointerEvent('pointerleave'));const a=p*Math.PI*2,r=b.getBoundingClientRect();M(b,r.left+r.width*(.5+.48*Math.sin(a)),r.top+r.height*(.5-.45*Math.cos(a)))},3600)`,every:4600,
prompt:o=>`Create a "3D tilt with light" picture card in plain HTML, CSS and JavaScript with no libraries. The card is ${Math.round(360*o.size)}px wide with a 4:3 shape and is built from separate layers at different depths using transform-style preserve-3d and translateZ: a blue sky, a ${o.color} sun, far hills, near hills and a white title in front. When the pointer or finger moves over it, the whole card turns up to 24 degrees toward it over ${Math.round(220/o.speed)}ms, so the layers visibly slide apart. A soft light spot follows the pointer, and the shadows of the card and the title fall in the opposite direction. Pass the position in with two CSS variables, measure an outer box that never tilts, return to flat when the pointer leaves, and keep the card flat when the device asks for reduced motion.`},

{id:'magnifying-lens',name:'Magnifying lens',cat:'Cards and images',level:'Easy',color:'#ff9478',fill:true,
desc:'Slide a real-looking magnifying glass over a detailed map to find the tiny notes. Press to look even closer.',
html:`<div class="magnifier">
  <!-- Swap this for your own picture: <img src="photo.jpg" alt=""> -->
  <svg viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Small island map with tiny notes">
    <rect width="600" height="300" fill="#0b1590"/>
    <path d="M70 160C90 70 200 40 290 62S470 40 530 130 470 262 350 250 210 286 130 252 58 210 70 160Z" fill="#000"/>
    <path d="M70 160C90 70 200 40 290 62S470 40 530 130 470 262 350 250 210 286 130 252 58 210 70 160Z" fill="none" stroke="#3a49e6" stroke-width="7" stroke-opacity=".5"/>
    <g fill="none" stroke="#3a49e6" stroke-width="1.2">
      <path d="M96 170C180 120 260 200 330 150S450 110 512 140M200 62C220 130 190 190 214 262M380 58C350 120 400 170 372 248M130 230C200 210 300 230 470 220"/>
      <path d="M255 120l14-26 14 26zM275 124l12-22 12 22zM238 126l11-20 11 20z" stroke="#fff"/>
    </g>
    <g fill="#ff9478"><circle cx="205" cy="158" r="3"/><circle cx="366" cy="137" r="3"/><circle cx="455" cy="122" r="3"/><circle cx="296" cy="222" r="3"/><circle cx="140" cy="150" r="3"/></g>
    <g fill="#fff" font-family="system-ui, sans-serif" font-size="4.6">
      <text x="211" y="160">Best noodles in town</text><text x="372" y="139">Do not feed the goat</text>
      <text x="404" y="114">The goat was fed. See above.</text><text x="302" y="224">Treasure? Just a hole.</text>
      <text x="112" y="142">You read tiny text. Nice.</text><text x="243" y="133">Mount Maybe, 212 m</text>
      <text x="30" y="60">Here be ducks</text><text x="520" y="250">Sea, mostly wet</text>
    </g>
  </svg>
</div>`,
css:o=>`.magnifier {
  --rim: ${o.color};
  --lens: ${Math.round(190*o.size)}px;     /* lens size */
  --zoom: 3;          /* 3 = three times bigger */
  --follow: ${+(.2*o.speed).toFixed(2)};     /* how fast the lens follows, 0 to 1 */
  position: relative;
  height: 420px;
  overflow: hidden;
  background: #0b1590;
  cursor: none;
  touch-action: pan-y;
}
.magnifier > :first-child,
.magnifier .copy > * { display: block; width: 100%; height: 100%; object-fit: cover; }
.magnifier .lens {
  position: absolute;
  left: 0;
  top: 0;
  width: var(--lens);
  height: var(--lens);
  pointer-events: none;
}
.magnifier .lens::before {   /* handle */
  content: "";
  position: absolute;
  left: 50%;
  top: 50%;
  width: calc(var(--lens) * 1.12);
  height: calc(var(--lens) * .13);
  margin-top: calc(var(--lens) * -.065);
  border-radius: 99px;
  background: linear-gradient(#fff6, transparent 40%, #0006), linear-gradient(90deg, #fff 56%, var(--rim) 56%);
  transform-origin: 0 50%;
  transform: rotate(48deg);
}
.magnifier .round {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 50%;
  background: #0b1590;
}
.magnifier .copy { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
.magnifier .lens::after {   /* rim and shine */
  content: "";
  position: absolute;
  inset: calc(var(--lens) * -.02);
  border-radius: 50%;
  border: calc(var(--lens) * .055) solid var(--rim);
  background: radial-gradient(ellipse 46% 26% at 34% 20%, rgb(255 255 255 / .35), transparent);
  box-shadow: inset 0 0 24px rgb(0 0 0 / .55), 0 18px 34px rgb(0 0 0 / .5);
}`,
js:`document.querySelectorAll('.magnifier').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const follow = calm ? 1 : Math.min(1, css.getPropertyValue('--follow'));
  const NEAR = +css.getPropertyValue('--zoom');

  // The lens holds a second, bigger copy of the picture
  const lens = document.createElement('div');
  const round = document.createElement('div');
  const copy = document.createElement('div');
  lens.className = 'lens';
  round.className = 'round';
  copy.className = 'copy';
  copy.setAttribute('aria-hidden', 'true');
  copy.append(box.firstElementChild.cloneNode(true));
  round.append(copy);
  lens.append(round);
  box.append(lens);

  let x = 0, y = 0, tx = 0, ty = 0, zoom = NEAR, wantZoom = NEAR, running = false;
  function frame() {
    x += (tx - x) * follow;
    y += (ty - y) * follow;
    zoom += (wantZoom - zoom) * follow;
    const half = lens.offsetWidth / 2;
    lens.style.transform = 'translate(' + (x - half) + 'px,' + (y - half) + 'px)';
    copy.style.transform = 'translate(' + (half - x * zoom) + 'px,' + (half - y * zoom) + 'px) scale(' + zoom + ')';
    running = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(wantZoom - zoom) * 50 > .2;
    if (running) requestAnimationFrame(frame);
  }
  const wake = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  const move = e => {
    const r = box.getBoundingClientRect();
    tx = e.clientX - r.left;
    ty = e.clientY - r.top;
    wake();
  };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', e => { wantZoom = NEAR * 1.7; move(e); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => box.addEventListener(type, () => { wantZoom = NEAR; wake(); }));
  new ResizeObserver(() => {
    copy.style.width = box.clientWidth + 'px';
    copy.style.height = box.clientHeight + 'px';
    if (!tx) { x = tx = box.clientWidth * .5; y = ty = box.clientHeight * .5; }
    wake();
  }).observe(box);
});`,
play:`const b=document.querySelector('.magnifier'),k=Math.max(innerWidth/600,innerHeight/300),at=(x,y)=>[(x-300)*k+innerWidth/2,(y-150)*k+innerHeight/2],P=[[235,158],[395,137],[330,222],[235,158]].map(p=>at(...p));S(p=>{const a=p*3,i=Math.min(2,a|0);let f=Math.min(1,(a-i)*1.7);f=f*f*(3-2*f);M(b,P[i][0]+(P[i+1][0]-P[i][0])*f,P[i][1]+(P[i+1][1]-P[i][1])*f)},5400)`,every:5600,
prompt:o=>`Create a "Magnifying lens" picture effect in plain HTML, CSS and JavaScript with no libraries. A round magnifying glass, ${Math.round(190*o.size)}px wide, with a ${o.color} rim, a handle, a soft shine and a shadow, slides over a detailed picture and follows the pointer or finger with a small delay at ${o.speed}x speed. Inside the glass, show a second copy of the same picture enlarged three times and lined up so the spot under the middle of the lens is exactly the spot you point at. Pressing and holding zooms in smoothly to about five times. It must work with an img or an inline SVG, hide the normal cursor, refit on resize, and follow without delay when the device asks for reduced motion.`},

{id:'x-ray-reveal',name:'X-ray reveal',cat:'Cards and images',level:'Easy',color:'#8c98ff',fill:true,
desc:'Drag the airport scanner across a suitcase and see what is really packed inside.',
html:`<div class="x-ray">
  <!-- Two pictures of the same size: the outside, then the inside -->
  <svg viewBox="0 0 600 340" role="img" aria-label="Suitcase">
    <path d="M250 60V34q0-10 10-10h80q10 0 10 10v26" fill="none" stroke="#fff" stroke-width="10"/>
    <rect x="110" y="58" width="380" height="240" rx="26" fill="#ff9478"/>
    <path d="M190 58v240M410 58v240" stroke="#000" stroke-width="16"/>
    <path d="M110 178h380" stroke="#d96f55" stroke-width="4"/>
    <rect x="178" y="164" width="24" height="28" rx="4" fill="#fff"/><rect x="398" y="164" width="24" height="28" rx="4" fill="#fff"/>
    <circle cx="300" cy="118" r="30" fill="#0b1590"/><path d="M284 118h32M300 102v32" stroke="#fff" stroke-width="6"/>
    <rect x="252" y="218" width="96" height="44" rx="6" fill="#0b1590"/><path d="M264 233h72M264 247h44" stroke="#fff" stroke-width="5"/>
    <circle cx="160" cy="308" r="13" fill="#fff"/><circle cx="440" cy="308" r="13" fill="#fff"/>
  </svg>
  <svg viewBox="0 0 600 340" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-width="3">
      <path d="M250 60V34q0-10 10-10h80q10 0 10 10v26"/><rect x="110" y="58" width="380" height="240" rx="26"/>
      <circle cx="160" cy="308" r="13"/><circle cx="440" cy="308" r="13"/>
    </g>
    <g fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="3" stroke-linejoin="round">
      <path d="M140 196q-6-46 34-46 4-34 38-34 36 0 36 36 0 14-8 22 22 0 34-14 6 60-52 62h-46q-32 0-36-26Z"/><path d="M248 140l24 8-24 10z"/>
      <rect x="300" y="82" width="96" height="66" rx="8"/><path d="M322 82l8-12h26l8 12"/><circle cx="348" cy="116" r="22"/><circle cx="348" cy="116" r="11"/>
      <path d="M420 92h44v60h-44zM428 102h28M428 114h28M428 126h18"/>
      <path d="M292 214q40-6 52-30l32 14q-4 14 26 20 26 4 26 24v14H292z"/><path d="M292 248h136"/>
      <circle cx="160" cy="258" r="13"/><path d="M173 258h54M212 258v14M224 258v12"/>
      <path d="M446 190v76M438 190v22q0 8 8 8t8-8v-22"/>
    </g>
    <circle cx="214" cy="140" r="4" fill="#fff"/>
  </svg>
</div>`,
css:o=>`.x-ray {
  --glow: ${o.color};       /* color of the x-ray picture */
  --width: ${Math.round(190*o.size)}px;      /* width of the scanner */
  --follow: ${+(.16*o.speed).toFixed(2)};     /* how fast it follows, 0 to 1 */
  --x: 50%;
  position: relative;
  height: 420px;
  overflow: hidden;
  background: #0b1590;
  cursor: ew-resize;
  touch-action: pan-y;
}
.x-ray > svg,
.x-ray > img { position: absolute; inset: 0; width: 100%; height: 100%; box-sizing: border-box; padding: 4% 3%; }
.x-ray > :nth-child(2) {   /* the inside, only visible in the scanner */
  background: repeating-linear-gradient(0deg, transparent 0 3px, rgb(140 152 255 / .07) 3px 4px), #000;
  color: var(--glow);
  filter: drop-shadow(0 0 7px var(--glow));
  clip-path: inset(0 calc(100% - var(--x) - var(--width) / 2) 0 calc(var(--x) - var(--width) / 2));
}
.x-ray .scanner {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--x);
  width: var(--width);
  transform: translateX(-50%);
  box-sizing: border-box;
  border: solid #fff;
  border-width: 0 5px;
  box-shadow: 0 0 40px var(--glow);
  overflow: hidden;
  pointer-events: none;
}
.x-ray .scanner::after {   /* the moving beam */
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(transparent 70%, var(--glow));
  opacity: .35;
  animation: x-ray-beam ${(1.6/o.speed).toFixed(2)}s linear infinite;
}
@keyframes x-ray-beam { from { transform: translateY(-100%); } to { transform: translateY(100%); } }
@media (prefers-reduced-motion: reduce) {
  .x-ray .scanner::after { animation: none; }
}`,
js:`document.querySelectorAll('.x-ray').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const follow = calm ? 1 : Math.min(1, getComputedStyle(box).getPropertyValue('--follow'));
  const scanner = box.appendChild(document.createElement('div'));
  scanner.className = 'scanner';
  let x = .5, want = .5, running = false;

  function frame() {
    x += (want - x) * follow;
    box.style.setProperty('--x', x * 100 + '%');
    running = Math.abs(want - x) > .0005;
    if (running) requestAnimationFrame(frame);
  }
  const go = to => {
    want = Math.min(1, Math.max(0, to));
    if (!running) { running = true; requestAnimationFrame(frame); }
  };
  const move = e => {
    const r = box.getBoundingClientRect();
    go((e.clientX - r.left) / r.width);
  };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', move);

  // Arrow keys move the scanner too
  box.tabIndex = 0;
  box.addEventListener('keydown', e => {
    const step = { ArrowLeft: -.08, ArrowRight: .08 }[e.key];
    if (step) { e.preventDefault(); go(want + step); }
  });
});`,
play:`const b=document.querySelector('.x-ray');S(p=>M(b,innerWidth*(.5-.2*Math.sin(p*Math.PI*2)),innerHeight/2),4200)`,every:4800,
prompt:o=>`Create an "X-ray reveal" picture effect in plain HTML, CSS and JavaScript with no libraries. Two pictures of the same size lie exactly on top of each other: the outside of a suitcase, and an x-ray drawing of what is packed inside, in glowing ${o.color} lines on black. A tall scanner window, ${Math.round(190*o.size)}px wide with white side rails, moves sideways with the pointer or finger with a soft delay at ${o.speed}x speed, and only shows the inside picture within its edges using clip-path. A faint beam sweeps down inside the scanner every ${(1.6/o.speed).toFixed(2)} seconds. The left and right arrow keys move it as well. It must work with img files or inline SVG, and remove the delay and the beam when the device asks for reduced motion.`},

{id:'old-tv',thumb:.72,name:'Old TV screen',cat:'Pixel and retro',level:'Advanced',color:'#ff9478',center:true,
desc:'A heavy tube TV with scanlines, static and a rolling picture. Tap it to change the channel.',
html:`<button class="old-tv" aria-label="Old TV. Press to change the channel"></button>`,
css:o=>`.old-tv {
  --color: ${o.color};
  --speed: ${o.speed};
  position: relative;
  width: min(${Math.round(400*o.size)}px, 90vw);
  aspect-ratio: 4 / 3;
  padding: 0;
  border: ${Math.round(20*o.size)}px solid #0b1590;
  border-radius: ${Math.round(42*o.size)}px;
  background: #000;
  box-shadow: inset 0 0 0 3px #000, 0 0 0 4px #2a3be0, 0 24px 60px rgb(31 46 209 / .4);
  cursor: pointer;
  overflow: hidden;
}
.old-tv canvas {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 9% / 11%;
  image-rendering: pixelated;
}
.old-tv::before,
.old-tv::after { content: ""; position: absolute; inset: 0; border-radius: 9% / 11%; pointer-events: none; z-index: 1; }
.old-tv::before {   /* scanlines and color stripes */
  background:
    repeating-linear-gradient(0deg, rgb(0 0 0 / .42) 0 1px, transparent 1px 3px),
    repeating-linear-gradient(90deg, rgb(255 60 60 / .07) 0 1px, rgb(60 255 90 / .05) 1px 2px, rgb(60 90 255 / .09) 2px 3px);
}
.old-tv::after {   /* curved glass */
  background: radial-gradient(ellipse 50% 32% at 30% 14%, rgb(255 255 255 / .22), transparent);
  box-shadow: inset 0 0 60px 12px rgb(0 0 0 / .8);
}
.old-tv:focus-visible { outline: 3px solid var(--color); outline-offset: 10px; }`,
js:`document.querySelectorAll('.old-tv').forEach(tv => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(tv);
  const color = css.getPropertyValue('--color'), speed = +css.getPropertyValue('--speed');
  const canvas = tv.appendChild(document.createElement('canvas'));
  const W = canvas.width = 200, H = canvas.height = 150;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const show = document.createElement('canvas');   // the clean picture, before the TV ruins it
  show.width = W;
  show.height = H;
  const s = show.getContext('2d');
  const bounce = (v, max) => { const m = v % (max * 2); return m < max ? m : max * 2 - m; };
  const say = (text, x, y, size, fill = '#fff') => {
    s.fillStyle = fill;
    s.font = '700 ' + size + 'px ui-monospace, Menlo, Consolas, monospace';
    s.fillText(text, x, y);
  };

  // Each channel draws one picture. Add your own here.
  const CHANNELS = [
    t => {   // test card
      ['#fff', color, '#3a49e6', '#8c98ff', '#0b1590', '#ffb8a4', '#000'].forEach((c, n) => { s.fillStyle = c; s.fillRect(n * W / 7, 0, W / 7 + 1, H); });
      s.fillStyle = '#000';
      s.fillRect(30, 52, 140, 46);
      say('PLEASE', 64, 71, 17);
      say('STAND BY' + '...'.slice(0, t * 2 % 4), 48, 90, 15, color);
    },
    t => {   // night race
      s.fillStyle = '#000';
      s.fillRect(0, 0, W, H);
      s.fillStyle = color;
      s.beginPath();
      s.arc(100, 66, 34, Math.PI, 0);
      s.fill();
      s.fillStyle = '#0b1590';
      s.fillRect(0, 66, W, H);
      s.strokeStyle = '#8c98ff';
      s.beginPath();
      for (let n = -9; n <= 9; n++) { s.moveTo(100 + n * 8, 66); s.lineTo(100 + n * 60, H); }
      for (let n = 0; n < 9; n++) { const y = 66 + 84 * ((n + t * 1.6 % 1) / 9) ** 2; s.moveTo(0, y); s.lineTo(W, y); }
      s.stroke();
      s.fillStyle = '#fff';
      s.fillRect(88 + Math.sin(t * 1.3) * 34, 122, 26, 9);
      s.fillRect(93 + Math.sin(t * 1.3) * 34, 115, 16, 8);
    },
    t => {   // paddle game that plays itself
      const x = 14 + bounce(t * 95, 168), y = 6 + bounce(t * 61, 134);
      s.fillStyle = '#000';
      s.fillRect(0, 0, W, H);
      s.fillStyle = '#3a49e6';
      for (let n = 4; n < H; n += 12) s.fillRect(99, n, 2, 6);
      s.fillStyle = '#fff';
      s.fillRect(8, Math.min(H - 30, Math.max(4, y - 13)), 4, 26);
      s.fillRect(W - 12, Math.min(H - 30, Math.max(4, y - 11 + Math.sin(t * 3) * 7)), 4, 26);
      s.fillStyle = color;
      s.fillRect(x, y, 5, 5);
      say('3', 76, 24, 20);
      say('2', 114, 24, 20);
    }
  ];

  let channel = 0, changed = -9, visible = true, last = 0, start = performance.now();
  function draw(t, age) {
    CHANNELS[channel](t);
    if (age < 2.2) say('CH ' + (channel + 2), 156, 18, 12, '#fff');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    // Tuning in: static fades while the picture rolls into place
    const tune = calm ? 0 : Math.max(0, 1 - age / .9);
    const roll = Math.round(tune * tune * H * 2.4) % H;
    const tear = calm ? -99 : (t * 38) % (H * 3);   // a band that bends the lines now and then
    for (let y = 0; y < H; y += 2) {
      const bend = Math.abs(y - tear) < 9 ? Math.cos((y - tear) / 9 * 1.57) * 7 : 0;
      const shake = calm ? 0 : Math.random() * .8 + tune * (Math.random() - .5) * 60;
      ctx.drawImage(show, 0, (y + roll) % H, W, 2, bend + shake, y, W, 2);
    }
    const img = ctx.getImageData(0, 0, W, H), px = img.data;
    const snow = .06 + (tune > .45 ? .85 : tune * .7), flash = calm ? 1 : .95 + Math.random() * .08;
    for (let i = 0; i < px.length; i += 4) {
      const v = Math.random() * 255, k = calm ? 0 : snow;
      px[i] = (px[i] * (1 - k) + v * k) * flash;
      px[i + 1] = (px[i + 1] * (1 - k) + v * k) * flash;
      px[i + 2] = (px[i + 2] * (1 - k) + v * k) * flash;
    }
    ctx.putImageData(img, 0, 0);
  }

  const tick = now => draw((now - start) / 1000 * speed + 3, (now - changed) / 1000 * speed);
  function loop(now) {
    if (!visible) return;
    if (now - last > 33) { last = now; tick(now); }
    requestAnimationFrame(loop);
  }
  tv.addEventListener('click', () => {
    channel = (channel + 1) % CHANNELS.length;
    changed = performance.now();
    if (calm) tick(changed);
  });

  changed = performance.now();
  tick(changed);
  if (calm) return;
  // Switching on: a bright line opens into the picture
  canvas.animate({ transform: ['scale(0, .01)', 'scale(1, .01)', 'none'], filter: ['brightness(9)', 'brightness(9)', 'none'] }, { duration: 600 / speed, easing: 'ease-out' });
  new IntersectionObserver(([e]) => {   // rest while off screen
    visible = e.isIntersecting;
    if (visible) requestAnimationFrame(loop);
  }).observe(tv);
});`,
play:`performance.now()>1500&&document.querySelector('.old-tv').click()`,every:3200,
prompt:o=>`Create an "Old TV screen" effect in plain HTML, CSS and JavaScript with no libraries. A chunky tube TV, ${Math.round(400*o.size)}px wide with a 4:3 shape and a dark blue case, shows small programs drawn in code on a 200 by 150 pixel canvas: a test card, a night drive with a sun and a moving grid, and a paddle game that plays itself, using ${o.color}, blue and white. Copy each picture to the screen line by line with a tiny shake, a bent band that drifts down, light static and flicker. Add scanlines, fine color stripes, dark curved corners and a glass shine with CSS. Pressing the TV changes the channel with a burst of static while the picture rolls into place, and shows the channel number. When it starts, a bright line opens into the picture. Run at ${o.speed}x speed, support the keyboard, pause while off screen, and show clean still pictures when the device asks for reduced motion.`},

{id:'dithering',name:'Dithering',cat:'Pixel and retro',level:'Advanced',color:'#ff9478',fill:true,
desc:'Silky waves drawn with only three colors, using the dot patterns of early computers. Your pointer is the light.',
html:`<div class="dither"></div>`,
css:o=>`.dither {
  --bright: ${o.color};
  --middle: #1f2ed1;
  --dark: #000000;
  --dot: ${Math.max(2,Math.round(4*o.size))};        /* dot size in pixels */
  --speed: ${o.speed};
  position: relative;
  height: 420px;
  overflow: hidden;
  background: var(--dark);
  touch-action: pan-y;
}
.dither canvas { position: absolute; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; }`,
js:`document.querySelectorAll('.dither').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const dot = +css.getPropertyValue('--dot'), speed = +css.getPropertyValue('--speed');
  const canvas = box.appendChild(document.createElement('canvas'));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let w, h, view, out, visible = true, last = 0;
  const lamp = { x: .3, y: .4, tx: .3, ty: .4, held: -9e9 };

  // The three colors as whole numbers, ready to write into the picture
  const colors = ['--dark', '--middle', '--bright'].map(name => {
    ctx.fillStyle = css.getPropertyValue(name).trim();
    ctx.fillRect(0, 0, 1, 1);
    return new Uint32Array(ctx.getImageData(0, 0, 1, 1).data.buffer)[0];
  });
  // The famous 4 by 4 pattern that decides which dots switch on first
  const PATTERN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);

  // Height of the cloth at one place
  const cloth = (x, y, t) => {
    const a = x + Math.sin(y * 2.1 + t * .7) * .5, b = y + Math.sin(x * 1.7 - t * .5) * .45;
    return Math.sin(a * 3 + t) * .5 + Math.sin(b * 4.2 - t * .8 + a) * .35 + Math.sin((a + b) * 2.3 + t * .4) * .4;
  };

  function draw(now) {
    const t = now / 1000 * speed * .7;
    if (!calm && now - lamp.held > 2500) {   // drift when nobody holds the lamp
      lamp.tx = .5 + .38 * Math.sin(t * .6);
      lamp.ty = .45 + .3 * Math.sin(t * .9);
    }
    lamp.x += (lamp.tx - lamp.x) * .1;
    lamp.y += (lamp.ty - lamp.y) * .1;
    const zoom = 2.6 / Math.min(w, h), lx = lamp.x * w * zoom, ly = lamp.y * h * zoom, E = .05;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const u = x * zoom, v = y * zoom, z = cloth(u, v, t);
      const sx = (cloth(u + E, v, t) - z) / E, sy = (cloth(u, v + E, t) - z) / E;
      // Light every slope that faces the lamp, and dim with distance
      const dx = lx - u, dy = ly - v, d2 = dx * dx + dy * dy;
      const facing = (1 - (sx * dx + sy * dy) * .55) / Math.sqrt((1 + sx * sx * .3 + sy * sy * .3) * (1 + d2));
      const light = Math.max(0, facing) * 1.25 / (1 + d2 * .1) + z * .08;
      const level = Math.min(1.999, Math.max(0, light * 1.9));
      const base = Math.floor(level);
      out[i] = colors[level - base > PATTERN[(y & 3) * 4 + (x & 3)] ? base + 1 : base];
    }
    ctx.putImageData(view, 0, 0);
  }

  function loop(now) {
    if (!visible) return;
    if (now - last > 45) { last = now; draw(now); }
    requestAnimationFrame(loop);
  }
  const point = e => {
    const r = box.getBoundingClientRect();
    lamp.tx = (e.clientX - r.left) / r.width;
    lamp.ty = (e.clientY - r.top) / r.height;
    lamp.held = performance.now();
  };
  box.addEventListener('pointermove', point);
  box.addEventListener('pointerdown', point);
  new ResizeObserver(() => {
    w = canvas.width = Math.max(1, Math.ceil(box.clientWidth / dot));
    h = canvas.height = Math.max(1, Math.ceil(box.clientHeight / dot));
    view = ctx.createImageData(w, h);
    out = new Uint32Array(view.data.buffer);
    draw(performance.now());
  }).observe(box);
  if (!calm) new IntersectionObserver(([e]) => {   // rest while off screen
    visible = e.isIntersecting;
    if (visible) requestAnimationFrame(loop);
  }).observe(box);
});`,
play:``,every:60000,
prompt:o=>`Create a "Dithering" background in plain HTML, CSS and JavaScript with no libraries. Fill a section with slowly folding silk, made from layered sine waves and lit by a lamp that follows the pointer or finger. Draw it with only three colors, black, #1f2ed1 and ${o.color}, by comparing the brightness of each dot with a 4 by 4 Bayer pattern, like early computer graphics. Each dot is ${Math.max(2,Math.round(4*o.size))}px wide: draw on a small canvas and scale it up with image-rendering pixelated. Let the lamp drift by itself when nobody moves it. Update about 20 times a second at ${o.speed}x speed, pause while off screen, refit on resize, and show one still picture when the device asks for reduced motion.`}
];

/* The code people copy, with one line that says where it came from */
const BY='Made with Mextension: free website effects at mextension.shop';
const codeOf=(e,o)=>({HTML:`<!-- ${BY} -->\n${e.html}`,CSS:`/* ${BY} */\n${e.css(o)}`,JavaScript:`// ${BY}\n${e.js}`});
