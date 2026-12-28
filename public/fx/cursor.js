const TITLE=(n,t)=>`<div class="${n}">
  <h2>${t}</h2>
</div>`;
const HEAD=n=>`
.${n} h2 {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  margin: 0;
  font: 800 clamp(40px, 11vw, 150px)/1 system-ui, sans-serif;
  letter-spacing: -.05em;
  text-align: center;
  user-select: none;
  -webkit-user-select: none;
}`;
const WANDER='sweep(5200,p=>[.5+.36*Math.sin(p*12.566),.5+.3*Math.sin(p*18.85)])';
add('Cursor',[
{id:'ink-smoke',name:'Ink smoke',level:'Advanced',color:'#ff8a66',desc:'A real fluid simulation. Your pointer drags glowing smoke that curls and drifts like the real thing.',look:'a real-time fluid simulation: fast pointer movement injects glowing smoke that alternates between the main color and deep blue, swirls into detailed curls, mixes and slowly fades on black',play:WANDER,every:5400,
html:'<div class="ink-smoke"></div>',css:bgCss('ink-smoke','#01020a'),
js:`document.querySelectorAll('.ink-smoke').forEach(box => {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return;   // old device: plain background
  gl.getExtension('OES_texture_float_linear');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  box.prepend(canvas);
  const css = getComputedStyle(box);
  const speed = +css.getPropertyValue('--speed'), size = +css.getPropertyValue('--size');
  const hex = parseInt(css.getPropertyValue('--color').trim().slice(1), 16);
  const warm = [(hex >> 16) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255].map(v => v ** 2.2), cool = [.03, .07, .9];

  // Small programs: each one does a single step of the simulation
  const vertex = '#version 300 es\\nin vec2 a; out vec2 uv; void main() { uv = a * .5 + .5; gl_Position = vec4(a, 0, 1); }';
  const make = body => {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER,
      '#version 300 es\\nprecision highp float; in vec2 uv; out vec4 o; uniform sampler2D A, B; uniform vec2 px, at, ratio; uniform vec3 ink; uniform float k, dt;' +
      'float L(sampler2D s){return texture(s,uv-vec2(px.x,0)).x;} float R(sampler2D s){return texture(s,uv+vec2(px.x,0)).x;} float D(sampler2D s){return texture(s,uv-vec2(0,px.y)).x;} float U(sampler2D s){return texture(s,uv+vec2(0,px.y)).x;}' +
      'void main(){' + body + '}']]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    gl.bindAttribLocation(program, 0, 'a');
    gl.linkProgram(program);
    const at = {};
    return { program, at: n => at[n] ??= gl.getUniformLocation(program, n) };
  };
  const flow = make('o = texture(A, uv - dt * texture(B, uv).xy * px) * k;');
  const splat = make('vec2 d = (uv - at) * ratio; o = vec4(texture(A, uv).xyz + ink * exp(-dot(d, d) / k), 1);');
  const spin = make('o = vec4(texture(A,uv+vec2(px.x,0)).y - texture(A,uv-vec2(px.x,0)).y - texture(A,uv+vec2(0,px.y)).x + texture(A,uv-vec2(0,px.y)).x);');
  const curl = make('vec2 f = vec2(abs(U(B)) - abs(D(B)), abs(L(B)) - abs(R(B))); f = f / (length(f) + .0001) * k * texture(B, uv).x; o = vec4(texture(A, uv).xy + f * dt, 0, 1);');
  const gather = make('o = vec4(.5 * (R(A) - L(A) + texture(A,uv+vec2(0,px.y)).y - texture(A,uv-vec2(0,px.y)).y));');
  const press = make('o = vec4((L(A) + R(A) + U(A) + D(A) - texture(B, uv).x) * .25);');
  const settle = make('o = vec4(texture(A, uv).xy - .5 * vec2(R(B) - L(B), U(B) - D(B)), 0, 1);');
  const show = make('vec3 c = texture(A, uv).rgb; float e = length(texture(A, uv + px).rgb) - length(texture(A, uv - px).rgb); c *= 1. + clamp(e * 1.1, -.3, .5); c = 1. - exp(-c * 1.5); o = vec4(pow(c, vec3(.4545)) + (fract(sin(dot(uv, vec2(12.9, 78.2)) * 43758.) ) - .5) / 200., 1);');

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const layer = (w, h) => {
    const texture = gl.createTexture(), buffer = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { texture, buffer, w, h };
  };
  const pair = (w, h) => ({ now: layer(w, h), next: layer(w, h), swap() { [this.now, this.next] = [this.next, this.now]; } });
  let W, H, wind, smoke, swirl, amount, pressure;
  function resize() {
    // A phone's address bar changes the height a little: keep the smoke
    if (smoke && W === box.clientWidth && Math.abs(H - box.clientHeight) < 140) return;
    W = box.clientWidth;
    H = box.clientHeight;
    if (!W || !H) return;
    canvas.width = W;
    canvas.height = H;
    const r = W / H, wide = n => [Math.round(r > 1 ? n * r : n), Math.round(r > 1 ? n : n / r)];
    wind = pair(...wide(144));
    pressure = pair(...wide(144));
    swirl = layer(...wide(144));
    amount = layer(...wide(144));
    smoke = pair(...wide(Math.min(560, Math.min(W, H))));
  }
  function run(step, target, A, B, set = {}) {
    gl.useProgram(step.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.buffer : null);
    gl.viewport(0, 0, target ? target.w : canvas.width, target ? target.h : canvas.height);
    [A, B].forEach((t, n) => {
      if (!t) return;
      gl.activeTexture(gl.TEXTURE0 + n);
      gl.bindTexture(gl.TEXTURE_2D, t.texture);
      gl.uniform1i(step.at('AB'[n]), n);
    });
    const grid = set.grid || A;
    gl.uniform2f(step.at('px'), 1 / grid.w, 1 / grid.h);
    for (const n in set) {
      if (n === 'grid') continue;
      const v = set[n];
      Array.isArray(v) ? gl['uniform' + v.length + 'fv'](step.at(n), v) : gl.uniform1f(step.at(n), v);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let x = 0, y = 0, px = 0, py = 0, moved = false, fresh = true, hue = 0, busy = -9999;
  const move = e => {
    const r = box.getBoundingClientRect();
    x = (e.clientX - r.left) / r.width;
    y = 1 - (e.clientY - r.top) / r.height;
    if (fresh) { px = x; py = y; fresh = false; }
    moved = true;
    busy = performance.now();
  };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', e => { fresh = true; move(e); px = x - .03; py = y - .03; });   // a tap makes a puff
  box.addEventListener('pointerleave', () => fresh = true);

  let last = 0, visible = false;
  function loop(ms) {
    if (!visible) return;
    const dt = Math.min(.025, (ms - last) / 1000) * speed;
    last = ms;
    requestAnimationFrame(loop);
    if (!W) return;
    if (ms - busy > 2500) {   // nobody is touching it: drift slowly by itself
      const t = ms / 1000 * speed;
      x = .5 + .34 * Math.sin(t * .9);
      y = .5 + .3 * Math.sin(t * 1.3 + 1);
      if (!moved && fresh) { px = x; py = y; }
      fresh = false;
      moved = true;
    }
    if (moved) {
      moved = false;
      const dx = x - px, dy = y - py, ratio = [W / H, 1], far = Math.hypot(dx * W / H, dy);
      hue += far * 1.6;
      const mix = .5 + .5 * Math.sin(hue * 2), power = Math.min(1.3, far * 22);
      const steps = Math.min(8, Math.ceil(far / .03));
      for (let n = 1; n <= steps; n++) {
        const at = [px + dx * n / steps, py + dy * n / steps];
        run(splat, wind.next, wind.now, 0, { at, ratio, k: .0011 * size, ink: [dx * 5200 / steps * W / H, dy * 5200 / steps, 0] });
        wind.swap();
        run(splat, smoke.next, smoke.now, 0, { at, ratio, k: .0016 * size, ink: warm.map((v, i) => (v * mix + cool[i] * (1 - mix)) * power * .62 / Math.sqrt(steps)) });
        smoke.swap();
      }
      px = x;
      py = y;
    }
    run(spin, swirl, wind.now);
    run(curl, wind.next, wind.now, swirl, { k: 9, dt });
    wind.swap();
    run(gather, amount, wind.now);
    for (let n = 0; n < 18; n++) { run(press, pressure.next, pressure.now, amount); pressure.swap(); }
    run(settle, wind.next, wind.now, pressure.now);
    wind.swap();
    run(flow, wind.next, wind.now, wind.now, { k: Math.exp(-dt * .35), dt });
    wind.swap();
    run(flow, smoke.next, smoke.now, wind.now, { k: Math.exp(-dt * .75), dt, grid: wind.now });
    smoke.swap();
    run(show, null, smoke.now);
  }
  new ResizeObserver(resize).observe(box);
  resize();
  new IntersectionObserver(([e]) => {   // rest while off screen
    if (e.isIntersecting && !visible) { visible = true; requestAnimationFrame(loop); }
    visible = e.isIntersecting;
  }).observe(box);
});`},
{id:'satin-ribbon',name:'Satin ribbon',level:'Advanced',color:'#ff8a66',desc:'A long ribbon follows you, twisting to show its dark side as it turns.',look:'a long satin ribbon trails the pointer with natural lag, its width narrowing as it twists so the bright front in the main color and the dark blue back alternate, with a highlight along the twists and a soft shadow',play:WANDER,every:5400,
html:TITLE('satin-ribbon','Follow me'),css:cvCss('satin-ribbon','linear-gradient(160deg, #0b1454, #02030f 70%)',HEAD('satin-ribbon')+'\n.satin-ribbon h2 { color: #1b2a96; }'),
js:cvJs('satin-ribbon',{vars:`  const LINKS = 90;
  const chain = Array.from({ length: LINKS }, () => ({ x: 0, y: 0 }));
  let started = false;`,
step:`    ctx.clearRect(0, 0, W, H);
    const tx = mouse.on ? mouse.x : W * (.5 + .3 * Math.sin(t * .9)), ty = mouse.on ? mouse.y : H * (.5 + .24 * Math.sin(t * 1.7));
    if (!started) { chain.forEach(c => { c.x = tx; c.y = ty; }); started = true; }
    const k = 1 - Math.exp(-dt * 16);
    chain[0].x += (tx - chain[0].x) * k;
    chain[0].y += (ty - chain[0].y) * k;
    const gap = 9 * size;
    for (let n = 1; n < LINKS; n++) {
      const a = chain[n - 1], b = chain[n];
      b.y += dt * 26;                                      // a little weight
      b.x += Math.sin(t * 2.2 + n * .16) * dt * 16;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      if (d > gap) { b.x = a.x + dx / d * gap; b.y = a.y + dy / d * gap; }
    }
    // Two edges that cross over each other make the twist
    const edge = chain.map((c, n) => {
      const a = chain[Math.max(0, n - 1)], b = chain[Math.min(LINKS - 1, n + 1)];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const turn = Math.cos(n * .13 - t * 1.5), w = 25 * size * Math.sin(Math.min(1, n / 9) * 1.57) * (1 - (n / LINKS) ** 3);
      return { x: c.x, y: c.y, nx: -dy / d * w * turn, ny: dx / d * w * turn, turn };
    });
    const strip = (from, to, ox, oy) => {
      ctx.beginPath();
      for (let n = from; n <= to; n++) ctx.lineTo(edge[n].x + edge[n].nx + ox, edge[n].y + edge[n].ny + oy);
      for (let n = to; n >= from; n--) ctx.lineTo(edge[n].x - edge[n].nx + ox, edge[n].y - edge[n].ny + oy);
      ctx.fill();
    };
    ctx.fillStyle = 'rgb(0 0 20 / .35)';
    strip(0, LINKS - 1, 14, 26);
    // One flat color per link, mixed from the face, the light and the shade
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), front = rgb(color), back = [36, 56, 216];
    for (let n = LINKS - 2; n >= 0; n--) {
      const e = edge[n], face = Math.abs(e.turn);
      const light = Math.max(0, face - .7) * 1.1, shade = .38 + face * .62;
      ctx.fillStyle = 'rgb(' + (e.turn > 0 ? front : back).map(v => Math.round(v * shade + (255 - v * shade) * light)) + ')';
      strip(n, Math.min(LINKS - 1, n + 2), 0, 0);
    }`})},
{id:'magnetic-ring',name:'Magnetic ring',color:'#ff8a66',desc:'A ring trails your pointer, stretches with speed, then snaps around buttons and pulls them closer.',look:'the normal cursor becomes a small dot with a larger outlined ring that lags behind and stretches in the direction of movement; near a link or button the ring snaps into the shape of that button, the button is pulled slightly toward the pointer, and the ring springs back when leaving',play:"const a=[...document.querySelectorAll('a')].map(e=>{const r=e.getBoundingClientRect();return[(r.left+r.width/2)/innerWidth,(r.top+r.height/2)/innerHeight]});sweep(6000,p=>{const pts=[[.12,.2],a[0],a[0],[.5,.2],a[1],a[1],[.7,.85],a[2],a[2],[.9,.2]],k=p*(pts.length-1),i=Math.min(pts.length-2,Math.floor(k)),f=(k-i)**2*(3-2*(k-i));return[pts[i][0]+(pts[i+1][0]-pts[i][0])*f+.012*Math.sin(p*60),pts[i][1]+(pts[i+1][1]-pts[i][1])*f]})",every:6400,
html:`<div class="magnetic-ring">
  <nav>
    <a href="#">Work</a>
    <a href="#">Studio</a>
    <a href="#">Say hello</a>
  </nav>
</div>`,css:o=>`.magnetic-ring {
  --color: ${o.color};
  --speed: ${o.speed};
  --size: ${o.size};
  position: relative;
  height: 100vh;
  display: grid;
  place-items: center;
  overflow: hidden;
  cursor: none;
  background: radial-gradient(circle at 30% 20%, #14209a, #02030f 65%);
}
.magnetic-ring nav { display: flex; flex-wrap: wrap; justify-content: center; gap: clamp(20px, 6vw, 80px); }
.magnetic-ring a {
  padding: .45em .8em;
  color: #fff;
  font: 700 clamp(22px, 4.6vw, 54px)/1.1 system-ui, sans-serif;
  letter-spacing: -.03em;
  text-decoration: none;
  cursor: none;
  will-change: transform;
}
.magnetic-ring .ring,
.magnetic-ring .dot {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
  opacity: 0;
  transition: opacity .25s;
}
.magnetic-ring.on .ring, .magnetic-ring.on .dot { opacity: 1; }
.magnetic-ring .ring { box-sizing: border-box; border: 2.5px solid var(--color); }
.magnetic-ring .dot { width: 8px; height: 8px; margin: -4px; border-radius: 9px; background: var(--color); }`,
js:`document.querySelectorAll('.magnetic-ring').forEach(box => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const speed = +css.getPropertyValue('--speed'), idle = 46 * css.getPropertyValue('--size');
  const ring = box.appendChild(document.createElement('div')), dot = box.appendChild(document.createElement('div'));
  ring.className = 'ring';
  dot.className = 'dot';
  const links = [...box.querySelectorAll('a, button')].map(el => ({ el, x: 0, y: 0, vx: 0, vy: 0 }));
  const now = { x: 0, y: 0, w: idle, h: idle, r: idle / 2 }, vel = { x: 0, y: 0, w: 0, h: 0, r: 0 };
  let mx = 0, my = 0, on = false, running = false, last = 0;

  function frame(ms) {
    const dt = Math.min(.03, (ms - last) / 1000) * speed;
    last = ms;
    const b = box.getBoundingClientRect();
    let goal = { x: mx, y: my, w: idle, h: idle, r: idle / 2 }, held = null, moving = 0;
    for (const l of links) {
      const r = l.el.getBoundingClientRect();
      const cx = r.left - b.left + r.width / 2 - l.x, cy = r.top - b.top + r.height / 2 - l.y;   // where it rests
      const dx = mx - cx, dy = my - cy;
      const near = on && Math.abs(dx) < r.width / 2 + 26 && Math.abs(dy) < r.height / 2 + 26;
      if (near) {
        held = l;
        goal = { x: cx + dx * .3, y: cy + dy * .3, w: r.width + 14, h: r.height + 10, r: 18 };
      }
      l.vx += ((near ? dx * .3 : 0) - l.x) * 220 * dt - l.vx * 15 * dt;
      l.vy += ((near ? dy * .3 : 0) - l.y) * 220 * dt - l.vy * 15 * dt;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      moving += Math.abs(l.vx) + Math.abs(l.vy);
      l.el.style.transform = 'translate(' + l.x + 'px,' + l.y + 'px)';
    }
    for (const n in goal) {   // springs, so the shape overshoots a little
      vel[n] += (goal[n] - now[n]) * 260 * dt - vel[n] * 21 * dt;
      now[n] += vel[n] * dt;
      moving += Math.abs(vel[n]);
    }
    const fast = held || calm ? 0 : Math.min(.5, Math.hypot(vel.x, vel.y) / 2600), a = Math.atan2(vel.y, vel.x);
    ring.style.width = now.w + 'px';
    ring.style.height = now.h + 'px';
    ring.style.borderRadius = Math.max(0, now.r) + 'px';
    ring.style.transform = 'translate(' + (now.x - now.w / 2) + 'px,' + (now.y - now.h / 2) + 'px)' + (fast ? ' rotate(' + a + 'rad) scale(' + (1 + fast) + ',' + (1 - fast * .6) + ')' : '');
    dot.style.transform = 'translate(' + mx + 'px,' + my + 'px) scale(' + (held ? .01 : 1) + ')';
    running = on || moving > 2;
    if (running) requestAnimationFrame(frame);
  }
  box.addEventListener('pointermove', e => {
    const b = box.getBoundingClientRect();
    mx = e.clientX - b.left;
    my = e.clientY - b.top;
    if (!on) { on = true; box.classList.add('on'); now.x = mx; now.y = my; }
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  });
  box.addEventListener('pointerleave', () => { on = false; box.classList.remove('on'); });
  box.addEventListener('click', e => { if (e.target.closest('a[href="#"]')) e.preventDefault(); });
});`},
{id:'night-torch',name:'Night torch',color:'#ffd9a8',desc:'The room is dark. Your pointer is a torch that finds the picture hidden inside.',look:'an almost black page where the pointer is a flashlight: a soft warm beam with a brighter core and faint rings reveals the hidden full-color picture, dust floats through the light, the beam lags slightly and flickers a little',play:WANDER,every:5400,
html:'<div class="night-torch">\n  <img src="photo-3.jpg" alt="Mountains at sunset">\n</div>',css:o=>cvCss('night-torch','#000')(o)+`
.night-torch { cursor: none; }
.night-torch img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: brightness(1.25);
  --r: calc(190px * var(--size));
  -webkit-mask: radial-gradient(circle var(--r) at var(--x, 50%) var(--y, 50%), #000 0 34%, rgb(0 0 0 / .82) 52%, rgb(0 0 0 / .3) 76%, rgb(0 0 0 / .06) 100%);
  mask: radial-gradient(circle var(--r) at var(--x, 50%) var(--y, 50%), #000 0 34%, rgb(0 0 0 / .82) 52%, rgb(0 0 0 / .3) 76%, rgb(0 0 0 / .06) 100%);
}`,
js:cvJs('night-torch',{vars:`  const img = box.querySelector('img');
  const dust = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), a: Math.random() * 7 }));
  let x = -1, y = 0;`,
step:`    const tx = mouse.on ? mouse.x : W * (.5 + .22 * Math.sin(t * .6)), ty = mouse.on ? mouse.y : H * (.5 + .16 * Math.sin(t * .9));
    if (x < 0) { x = tx; y = ty; }
    const k = 1 - Math.exp(-dt * 11);
    x += (tx - x) * k;
    y += (ty - y) * k;
    const flicker = 1 + Math.sin(t * 31) * .006 + Math.sin(t * 13.7) * .01, R = 190 * size * flicker;
    img.style.setProperty('--x', x + 'px');
    img.style.setProperty('--y', y + 'px');
    img.style.setProperty('--r', R + 'px');
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createRadialGradient(x, y, 0, x, y, R);
    beam.addColorStop(0, color + '55');
    beam.addColorStop(.32, color + '24');
    beam.addColorStop(.36, color + '30');
    beam.addColorStop(1, color + '00');
    ctx.fillStyle = beam;
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
    ctx.fillStyle = color;
    for (const d of dust) {
      d.x = (d.x + dt * (.006 + d.z * .012) + 1) % 1;
      d.y = (d.y + dt * Math.sin(t + d.a) * .008 + 1) % 1;
      const px = d.x * W, py = d.y * H, near = 1 - Math.hypot(px - x, py - y) / R;
      if (near <= 0) continue;
      ctx.globalAlpha = near * (.25 + d.z * .6);
      ctx.beginPath();
      ctx.arc(px, py, .6 + d.z * 1.7, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';`})},
{id:'welding-sparks',name:'Welding sparks',color:'#ff9a3d',desc:'White-hot sparks fly off your pointer, fall, and bounce along the floor.',look:'the pointer throws hundreds of white-hot sparks in the direction it moves; they fall with gravity as thin glowing streaks, bounce on the floor, split into smaller ones, and cool from white to the main color to dark red; the tip glows and lights the headline',play:WANDER,every:5400,
html:TITLE('welding-sparks','Hot metal'),css:cvCss('welding-sparks','linear-gradient(#01020a 60%, #0b1454)',HEAD('welding-sparks')+'\n.welding-sparks h2 { color: #131d6b; }'),
js:cvJs('welding-sparks',{vars:`  const sparks = [];
  const throwSpark = (x, y, vx, vy, life, kid) => sparks.length < 900 && sparks.push({ x, y, vx, vy, life, full: life, kid });
  let heat = 0;`,
step:`    ctx.clearRect(0, 0, W, H);
    const dx = mouse.x - mouse.px, dy = mouse.y - mouse.py, moved = Math.hypot(dx, dy);
    heat += ((mouse.on ? Math.min(1, .25 + moved / 14 + (mouse.down ? 1 : 0)) : 0) - heat) * Math.min(1, dt * 12);
    const count = mouse.on ? Math.min(26, moved * .7 + (mouse.down ? 9 : 1.2)) : 0;
    for (let n = 0; n < count; n++) {
      const a = Math.random() * 6.283, v = Math.random() ** 2 * 520 + 40, k = Math.random();
      throwSpark(mouse.px + dx * k, mouse.py + dy * k, Math.cos(a) * v + dx * 11, Math.sin(a) * v + dy * 11 - 130, .5 + Math.random() * 1.1, false);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const floor = H - 6;
    for (let n = sparks.length - 1; n >= 0; n--) {
      const s = sparks[n];
      s.life -= dt;
      if (s.life <= 0) { sparks[n] = sparks[sparks.length - 1]; sparks.pop(); continue; }
      s.vy += 1250 * dt;
      s.vx *= 1 - .7 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.y > floor && s.vy > 0) {
        s.y = floor;
        s.vy *= -.32 - Math.random() * .25;
        s.vx *= .75;
        if (!s.kid && s.vy < -110) for (let i = 0; i < 2; i++) throwSpark(s.x, s.y, s.vx + (Math.random() - .5) * 260, s.vy * (.4 + Math.random() * .7), s.life * .6, true);
      }
      const hot = s.life / s.full, w = (s.kid ? .9 : 1.7) * size * (.35 + hot);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * .026, s.y - s.vy * .026);
      ctx.globalAlpha = Math.min(1, hot * 1.4) * .3;
      ctx.strokeStyle = color;
      ctx.lineWidth = w * 4;
      ctx.stroke();
      ctx.globalAlpha = Math.min(1, hot * 1.8);
      ctx.strokeStyle = hot > .62 ? '#fff4d8' : hot > .25 ? color : '#a3261a';
      ctx.lineWidth = w;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (heat > .01) {
      const R = 210 * size * heat * (.9 + Math.random() * .2), g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, R);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(.035, '#fff4d8');
      g.addColorStop(.09, color + '88');
      g.addColorStop(.4, color + '1c');
      g.addColorStop(1, color + '00');
      ctx.fillStyle = g;
      ctx.fillRect(mouse.x - R, mouse.y - R, R * 2, R * 2);
    }
    ctx.globalCompositeOperation = 'source-over';`})},
{id:'liquid-invert',name:'Liquid invert',color:'#ff8a66',desc:'A blob of thick liquid follows you, splits into drops, and flips the colors it covers.',look:'a blob of thick liquid follows the pointer, stretching into a tail of drops that merge back together with gooey surface tension; everything under the liquid is shown in inverted colors: headline text turns dark on the main color',play:WANDER,every:5400,
html:TITLE('liquid-invert','Thick skin'),css:o=>`.liquid-invert {
  --color: ${o.color};
  --speed: ${o.speed};
  --size: ${o.size};
  position: relative;
  height: 100vh;
  overflow: hidden;
  cursor: none;
  color: #fff;
  background: linear-gradient(150deg, #0b1454, #02030f 75%);
}${HEAD('liquid-invert')}
.liquid-invert .liquid { position: absolute; inset: 0; pointer-events: none; color: #02030f; }
.liquid-invert svg { position: absolute; inset: 0; width: 100%; height: 100%; }`,
js:`document.querySelectorAll('.liquid-invert').forEach((box, id) => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const speed = +css.getPropertyValue('--speed'), size = +css.getPropertyValue('--size');
  const DROPS = 9, NS = 'http://www.w3.org/2000/svg';

  // The liquid is drawn once as color, and once as a stencil for the dark copy of the content
  const html = box.innerHTML;
  const circles = '<circle/>'.repeat(DROPS);
  box.insertAdjacentHTML('beforeend',
    '<svg aria-hidden="true"><defs><filter id="goo-' + id + '" filterUnits="userSpaceOnUse" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="' + 13 * size + '"/>' +
    '<feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 26 -11"/></filter>' +
    '<mask id="stencil-' + id + '" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><g filter="url(#goo-' + id + ')" fill="#fff">' + circles + '</g></mask></defs>' +
    '<g filter="url(#goo-' + id + ')" fill="var(--color)">' + circles + '</g>' +
    '<foreignObject width="100%" height="100%" mask="url(#stencil-' + id + ')"><div class="liquid" style="position:relative;height:100%">' + html + '</div></foreignObject></svg>');
  const all = [...box.querySelectorAll('circle')];
  const drops = Array.from({ length: DROPS }, (_, n) => ({ x: 0, y: 0, vx: 0, vy: 0, r: (62 - n * 5.2) * size, a: [all[n], all[n + DROPS]] }));

  let mx, my, on = false, visible = false, last = 0, time = 0;
  const move = e => {
    const r = box.getBoundingClientRect();
    mx = e.clientX - r.left;
    my = e.clientY - r.top;
    on = true;
  };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', e => {   // a press throws the drops outward
    move(e);
    drops.forEach((d, n) => { const a = n / DROPS * 6.283; d.vx += Math.cos(a) * 1500; d.vy += Math.sin(a) * 1500; });
  });
  box.addEventListener('pointerleave', () => on = false);

  function frame(ms) {
    if (!visible) return;
    const dt = Math.min(.03, (ms - last) / 1000) * speed;
    last = ms;
    time += dt;
    const W = box.clientWidth, H = box.clientHeight;
    const tx = on ? mx : W * (.5 + .28 * Math.sin(time * .8)), ty = on ? my : H * (.5 + .2 * Math.sin(time * 1.3));
    drops.forEach((d, n) => {
      const goal = n ? drops[n - 1] : { x: tx, y: ty };
      const pull = n ? 190 - n * 8 : 320, drag = n ? 17 : 24;
      d.vx += (goal.x - d.x) * pull * dt - d.vx * drag * dt;
      d.vy += (goal.y - d.y) * pull * dt - d.vy * drag * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      const r = d.r * (1 + .07 * Math.sin(time * 3 + n));
      d.a.forEach(c => { c.setAttribute('cx', d.x); c.setAttribute('cy', d.y); c.setAttribute('r', r); });
    });
    if (!calm || on) requestAnimationFrame(frame);
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !visible) {
      visible = true;
      drops.forEach(d => { if (!d.x) { d.x = box.clientWidth / 2; d.y = box.clientHeight / 2; } });
      requestAnimationFrame(frame);
    }
    visible = e.isIntersecting;
  }).observe(box);
});`},
{id:'photo-trail',name:'Photo trail',noColor:true,desc:'Move and pictures deal themselves out behind you like cards, then drop away.',look:'moving the pointer deals out photo cards along its path every 90 pixels; each pops in with a quick overshoot, tilts in the direction of travel, slides slightly along it, then shrinks and falls away after a moment',play:WANDER,every:5400,
html:`<div class="photo-trail">
  <h2>Move around</h2>
  <img src="photo-1.jpg" alt="">
  <img src="photo-2.jpg" alt="">
  <img src="photo-3.jpg" alt="">
</div>`,css:o=>`.photo-trail {
  --speed: ${o.speed};
  --size: ${o.size};
  position: relative;
  height: 100vh;
  overflow: hidden;
  color: #fff;
  background: linear-gradient(200deg, #0b1454, #02030f 70%);
}${HEAD('photo-trail')}
.photo-trail img { display: none; }
.photo-trail i {
  position: absolute;
  left: 0;
  top: 0;
  width: calc(clamp(110px, 21vw, 250px) * var(--size));
  aspect-ratio: 4 / 5;
  border-radius: 6px;
  background-size: 220%;
  box-shadow: 0 18px 40px rgb(0 0 0 / .55);
  pointer-events: none;
}`,
js:`document.querySelectorAll('.photo-trail').forEach(box => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const photos = [...box.querySelectorAll('img')].map(i => i.src);
  const speed = +getComputedStyle(box).getPropertyValue('--speed');
  const spots = ['20% 30%', '70% 25%', '50% 70%', '85% 60%', '10% 80%'];   // different crops of each photo
  let x = null, y = null, count = 0;

  function deal(px, py, dx, dy) {
    const card = document.createElement('i');
    card.style.backgroundImage = 'url("' + photos[count % photos.length] + '")';
    card.style.backgroundPosition = spots[count % spots.length];
    card.style.zIndex = ++count;
    box.append(card);
    const w = card.offsetWidth / 2, h = card.offsetHeight / 2;
    const tilt = Math.max(-16, Math.min(16, dx * .16)) + (Math.random() - .5) * 8;
    const at = (ex, ey, s, r) => 'translate(' + (px - w + ex) + 'px,' + (py - h + ey) + 'px) rotate(' + r + 'deg) scale(' + s + ')';
    card.animate([
      { transform: at(-dx * .5, -dy * .5, .2, tilt * 2.4), opacity: 0, easing: 'cubic-bezier(.2, 1.5, .4, 1)' },
      { transform: at(dx * .25, dy * .25, 1, tilt), opacity: 1, offset: .22, easing: 'linear' },
      { transform: at(dx * .4, dy * .4, 1, tilt), opacity: 1, offset: .6, easing: 'cubic-bezier(.6, 0, .9, .4)' },
      { transform: at(dx * .5, 260, .55, tilt * 3), opacity: 0 }
    ], { duration: 1500 / speed }).onfinish = () => card.remove();
  }
  box.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect(), nx = e.clientX - r.left, ny = e.clientY - r.top;
    if (x === null) { x = nx; y = ny; return; }
    const dx = nx - x, dy = ny - y;
    if (Math.hypot(dx, dy) < 90) return;
    x = nx;
    y = ny;
    deal(nx, ny, dx, dy);
  });
  box.addEventListener('pointerleave', () => x = null);
});`},
{id:'tesla-touch',name:'Tesla touch',level:'Advanced',color:'#8fa6ff',desc:'Metal posts sense your pointer and throw branching lightning at it.',look:'a ring of small metal posts around the edges; when the pointer comes near, jagged branching lightning in the main color jumps from the nearest posts to the pointer, flickering, with a white core and wide glow; posts light up when active and a press fires from all of them',play:WANDER+';hold(2600,260)',every:5400,
html:'<div class="tesla-touch"></div>',css:o=>cvCss('tesla-touch','radial-gradient(circle, #0a1147, #01020a 75%)')(o)+'\n.tesla-touch { cursor: none; }',
js:cvJs('tesla-touch',{vars:`  let posts = [];
  // Split a line in half again and again, pushing the middle sideways
  function bolt(x1, y1, x2, y2, rough, branches) {
    let pts = [[x1, y1], [x2, y2]];
    const kids = [];
    for (let off = Math.hypot(x2 - x1, y2 - y1) * rough; off > 3; off *= .52) {
      const next = [pts[0]];
      for (let n = 1; n < pts.length; n++) {
        const [ax, ay] = pts[n - 1], [bx, by] = pts[n], d = Math.hypot(bx - ax, by - ay) || 1, k = (Math.random() - .5) * 2 * off;
        const mx = (ax + bx) / 2 - (by - ay) / d * k, my = (ay + by) / 2 + (bx - ax) / d * k;
        next.push([mx, my], pts[n]);
        if (branches && off > 9 && Math.random() < .16) kids.push(...bolt(mx, my, mx + (bx - ax) * 1.3 + (Math.random() - .5) * off * 5, my + (by - ay) * 1.3 + (Math.random() - .5) * off * 5, .2, false));
      }
      pts = next;
    }
    return [pts, ...kids];
  }`,
resize:`    posts = [];
    const nx = Math.max(3, Math.round(W / 190)), ny = Math.max(2, Math.round(H / 190)), pad = 34;
    for (let n = 0; n <= nx; n++) for (const y of [pad, H - pad]) posts.push({ x: pad + (W - pad * 2) * n / nx, y, hot: 0 });
    for (let n = 1; n < ny; n++) for (const x of [pad, W - pad]) posts.push({ x, y: pad + (H - pad * 2) * n / ny, hot: 0 });`,
step:`    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgb(1 2 12 / .34)';                   // old bolts fade quickly
    ctx.clearRect(0, 0, W, H);
    const x = mouse.on ? mouse.x : W * (.5 + .3 * Math.sin(t * .7)), y = mouse.on ? mouse.y : H * (.5 + .26 * Math.sin(t * 1.1));
    const reach = Math.max(230, Math.min(W, H) * .8) * size;
    const lines = [];
    for (const p of posts) {
      const d = Math.hypot(p.x - x, p.y - y), near = mouse.down ? 1 : Math.max(0, 1 - d / reach);
      p.hot = Math.max(near ? .25 + near : 0, p.hot - dt * 4);
      if (near && Math.random() < .45 + near) bolt(p.x, p.y, x, y, .15, true).forEach((pts, n) => lines.push([pts, (n ? .4 : 1) * (.45 + near)]));
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineJoin = 'round';
    for (const [pts, power] of lines) {
      ctx.beginPath();
      pts.forEach(p => ctx.lineTo(p[0], p[1]));
      for (const [w, ink, a] of [[13, color, .1], [5, color, .32], [1.5, '#ffffff', .95]]) {
        ctx.strokeStyle = ink;
        ctx.globalAlpha = Math.min(1, a * power);
        ctx.lineWidth = w * size * (.5 + power * .5);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    const glow = (gx, gy, r, a) => {
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(.12, color);
      g.addColorStop(1, color + '00');
      ctx.globalAlpha = a;
      ctx.fillStyle = g;
      ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
      ctx.globalAlpha = 1;
    };
    glow(x, y, 46 * size * (lines.length ? 1 + Math.random() * .5 : .7), .9);
    for (const p of posts) {
      if (p.hot > .02) glow(p.x, p.y, 34, Math.min(1, p.hot));
      ctx.globalCompositeOperation = 'source-over';
      const g = ctx.createRadialGradient(p.x - 2, p.y - 3, 0, p.x, p.y, 8);
      g.addColorStop(0, '#dfe5ff');
      g.addColorStop(1, '#2a3580');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, 7);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
    }`})},
{id:'compass-field',name:'Compass field',color:'#ff8a66',desc:'Hundreds of tiny needles swing round to point at you, and wobble when you stop.',look:'a grid of hundreds of small compass needles, each half in the main color and half dark blue; they rotate with springy inertia to point at the pointer, nearer needles are larger and brighter, and a press sends a wave that spins them',play:WANDER+';hold(2400,120)',every:5400,
html:'<div class="compass-field"></div>',css:cvCss('compass-field','radial-gradient(circle at 50% 40%, #0b1454, #01020a 80%)'),
js:cvJs('compass-field',{vars:`  let needles = [], wave = null;`,
events:`  box.addEventListener('pointerdown', () => wave = { x: mouse.x, y: mouse.y, r: 0 });
`,
resize:`    const gap = 28 * size, nx = Math.ceil(W / gap), ny = Math.ceil(H / gap);
    needles = [];
    for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) needles.push({ x: (c + .5) * W / nx, y: (r + .5) * H / ny, a: Math.random() * .4, v: 0, loose: .8 + Math.random() * .5 });`,
step:`    ctx.clearRect(0, 0, W, H);
    const x = mouse.on ? mouse.x : W * (.5 + .34 * Math.sin(t * .6)), y = mouse.on ? mouse.y : H * (.5 + .3 * Math.sin(t * .95));
    if (wave) { wave.r += dt * 900; if (wave.r > W + H) wave = null; }
    const len = 12 * size;
    for (const n of needles) {
      const dx = x - n.x, dy = y - n.y, d = Math.hypot(dx, dy) || 1;
      const near = Math.exp(-d / (Math.min(W, H) * .32));
      let turn = Math.atan2(dy, dx) - n.a;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));     // the short way round
      if (wave && Math.abs(Math.hypot(n.x - wave.x, n.y - wave.y) - wave.r) < 26) n.v += 150 * dt * 10;
      n.v += turn * (34 + near * 130) * dt * n.loose;
      n.v *= Math.exp(-dt * 3.4);
      n.a += n.v * dt;
      const l = len * (.75 + near * .7), w = l * .21, c = Math.cos(n.a), s = Math.sin(n.a);
      ctx.globalAlpha = .3 + near * .9 + Math.min(.4, Math.abs(n.v) * .05);
      for (const [dir, ink] of [[1, color], [-1, '#3346e8']]) {
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.moveTo(n.x + c * l * dir, n.y + s * l * dir);
        ctx.lineTo(n.x - s * w, n.y + c * w);
        ctx.lineTo(n.x + s * w, n.y - c * w);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;`})},
{id:'sand-picture',name:'Sand picture',level:'Advanced',noColor:true,desc:'The picture is made of loose sand. Sweep it away and every grain finds its way home.',look:'a picture built from tens of thousands of tiny colored grains; the pointer sweeps grains away like a hand through sand with swirling momentum, leaving dark gaps, and the grains drift back to rebuild the picture; a press blasts a crater',play:WANDER+';hold(2400,150)',every:5400,
html:'<div class="sand-picture">\n  <img src="photo-1.jpg" alt="Dunes at dusk">\n</div>',css:o=>cvCss('sand-picture','#01020a')(o)+'\n.sand-picture img { width: 100%; height: 100%; object-fit: cover; }\n.sand-picture.ready img { visibility: hidden; }',
js:`// The picture must be on the same website as the page.
document.querySelectorAll('.sand-picture').forEach(async box => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const img = box.querySelector('img');
  await img.decode();
  const canvas = box.appendChild(document.createElement('canvas'));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const css = getComputedStyle(box);
  const speed = +css.getPropertyValue('--speed'), size = +css.getPropertyValue('--size');
  let W, H, count, step, hx, hy, x, y, vx, vy, ink, frame, pixels;

  function build() {
    W = canvas.width = box.clientWidth;
    H = canvas.height = box.clientHeight;
    if (!W || !H) return;
    const zoom = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * zoom, h = img.naturalHeight * zoom;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    const src = new Uint32Array(ctx.getImageData(0, 0, W, H).data.buffer);
    step = Math.max(2, Math.ceil(Math.sqrt(W * H / 70000)));   // at most about 70,000 grains
    const nx = Math.floor(W / step), ny = Math.floor(H / step);
    count = nx * ny;
    [hx, hy, x, y, vx, vy] = Array.from({ length: 6 }, () => new Float32Array(count));
    ink = new Uint32Array(count);
    for (let n = 0; n < count; n++) {
      x[n] = hx[n] = (n % nx) * step;
      y[n] = hy[n] = Math.floor(n / nx) * step;
      ink[n] = src[hy[n] * W + hx[n]];
    }
    frame = ctx.createImageData(W, H);
    pixels = new Uint32Array(frame.data.buffer);
    box.classList.add('ready');
  }

  let mx = -999, my = -999, px = -999, py = -999, blast = false;
  const move = e => {
    const r = box.getBoundingClientRect();
    mx = e.clientX - r.left;
    my = e.clientY - r.top;
    if (px < -900) { px = mx; py = my; }
  };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', e => { move(e); blast = true; });
  box.addEventListener('pointerleave', () => mx = my = px = py = -999);

  let last = 0, visible = false;
  function loop(ms) {
    if (!visible) return;
    const dt = Math.min(.033, (ms - last) / 1000) * speed;
    last = ms;
    requestAnimationFrame(loop);
    if (!count) return;
    const R = 48 * size, big = blast ? R * 3 : R, R2 = big * big;
    const dx = mx - px, dy = my - py, drag = Math.exp(-dt * 4.6);
    pixels.fill(0xff0a0201);
    for (let n = 0; n < count; n++) {
      const ex = x[n] - mx, ey = y[n] - my, d2 = ex * ex + ey * ey;
      if (d2 < R2) {
        const d = Math.sqrt(d2) + .01, k = 1 - d / big, f = k * (blast ? 900 : 95);
        vx[n] += ex / d * f + dx * k * 7 - ey / d * k * 30;
        vy[n] += ey / d * f + dy * k * 7 + ex / d * k * 30;
      }
      const gx = hx[n] - x[n], gy = hy[n] - y[n];
      if (gx || gy || vx[n] || vy[n]) {
        vx[n] = (vx[n] + gx * 17 * dt) * drag;
        vy[n] = (vy[n] + gy * 17 * dt) * drag;
        x[n] += vx[n] * dt;
        y[n] += vy[n] * dt;
        if (gx * gx + gy * gy < 1.2 && vx[n] * vx[n] + vy[n] * vy[n] < 90) { x[n] = hx[n]; y[n] = hy[n]; vx[n] = vy[n] = 0; }
      }
      const ix = x[n] | 0, iy = y[n] | 0;
      if (ix < 0 || iy < 0 || ix > W - step || iy > H - step) continue;
      const home = x[n] === hx[n], s = home ? step : Math.max(1, step - 1);   // moving grains are finer
      for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) pixels[(iy + b) * W + ix + a] = ink[n];
    }
    ctx.putImageData(frame, 0, 0);
    blast = false;
    px = mx;
    py = my;
  }
  new ResizeObserver(build).observe(box);
  build();
  new IntersectionObserver(([e]) => {   // rest while off screen
    if (e.isIntersecting && !visible) { visible = true; requestAnimationFrame(loop); }
    visible = e.isIntersecting;
  }).observe(box);
});`},
]);
