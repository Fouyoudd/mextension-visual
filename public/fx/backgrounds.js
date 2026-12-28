add('Backgrounds',[
bg('silk-folds','Silk folds',{color:'#ff8a66',back:'#0a1050',desc:'Heavy satin rolls slowly. Your pointer presses a dent into the cloth.',look:'heavy dark blue satin with slow rolling folds, soft shading and warm highlights in the main color along the ridges; the pointer pushes a smooth dent into the cloth'},`
float cloth(vec2 p, vec2 m) {
  float t = uTime * .22;
  float dent = exp(-dot(p - m, p - m) * 9.) * uOver;
  p = mat2(.82, -.57, .57, .82) * p * 1.5;
  p += .32 * vec2(noise(p * 1.1 + t), noise(p * 1.1 - t + 9.));
  float h = sin(p.x * 5.2 + 2.1 * sin(p.y * 1.4 + t) + t * 1.4);
  h += .5 * sin(p.x * 9.5 - p.y * 2.6 + 3. * noise(p * 1.3 - t) - t);
  h += .16 * sin(p.x * 21. + p.y * 5. + 5. * noise(p * 1.7 + t * .5));
  return h * .1 - dent * .22;
}
vec3 image(vec2 p, vec2 m) {
  float e = .004, h = cloth(p, m);
  vec3 n = normalize(vec3(h - cloth(p + vec2(e, 0), m), h - cloth(p + vec2(0, e), m), e * 1.5));
  vec3 light = normalize(vec3(-.55, .6, .55));
  float lit = max(dot(n, light), 0.);
  float shine = pow(max(dot(reflect(-light, n), vec3(0, 0, 1)), 0.), 7.);
  float rim = pow(1. - n.z, 2.5);
  vec3 c = mix(vec3(.008, .016, .13), vec3(.13, .22, 1.05), lit * lit);
  c += uColor * shine * 1.25;
  c += vec3(.12, .2, 1.) * rim * .22 * (.4 + lit);
  return c * (.95 + h * 1.5);
}`),
bg('polar-lights','Polar lights',{color:'#4dffc8',desc:'Curtains of light ripple over a dark ridge and lean toward your pointer.',look:'tall rippling aurora curtains in the main color fading to violet at the top, fine vertical rays, stars, and a black mountain ridge with a faint reflection of the glow; the curtains lean toward the pointer'},`
vec3 image(vec2 p, vec2 m) {
  float t = uTime * .16;
  vec3 c = mix(vec3(.012, .03, .11), vec3(.0, .004, .03), smoothstep(-.3, .5, p.y));
  vec2 g = p * 60.;
  float star = rnd(floor(g));
  c += step(.985, star) * smoothstep(.22, .0, length(fract(g) - .5)) * (.4 + .6 * sin(uTime * 2. + star * 900.)) * vec3(.8, .9, 1.);
  p.x -= m.x * uOver * (p.y + .3) * .35;
  for (int i = 0; i < 5; i++) {
    float k = float(i);
    float x = p.x * (1.1 + k * .16) + k * 3.7;
    float wave = noise(vec2(x * 1.3 + t, k * 5. + t * .6)) - .5;
    float fold = noise(vec2(x * 3.6 - t * 1.4, k * 9.)) - .5;
    float y = p.y + .2 - k * .045 - wave * .42 - fold * .12;
    float ray = .3 + .7 * noise(vec2((x + wave * .8) * 30., t * 3. + k)) * noise(vec2((x + fold) * 9., t * 2.));
    float glow = smoothstep(-.012, .035, y) * exp(-y * (4.6 - k * .35)) * ray;
    c += mix(uColor, vec3(.45, .16, 1.), smoothstep(.02, .48, y)) * glow * (.62 - k * .06);
    c += uColor * exp(-abs(y) * 60.) * ray * .32;
  }
  float ridge = -.34 + .13 * fbm(vec2(p.x * 2.3 + 4., 1.)) + .03 * noise(vec2(p.x * 22., 3.));
  return mix(c, vec3(.0, .004, .014) + uColor * .012, smoothstep(.003, -.003, p.y - ridge));
}`),
bg('living-map','Living map',{color:'#ff8a66',desc:'Contour lines of a landscape that keeps reshaping. A hill rises under your pointer.',look:'a dark blue topographic map with crisp thin contour lines in the main color, every fifth line bolder, subtle hill shading, slowly changing terrain; a hill rises under the pointer'},`
float land(vec2 p, vec2 m) {
  float t = uTime * .035;
  return fbm(p * 1.7 + vec2(t, -t) + .5 * noise(p * 1.2 - t * 2.)) + .3 * exp(-dot(p - m, p - m) * 16.) * uOver;
}
vec3 image(vec2 p, vec2 m) {
  float e = .002, h = land(p, m);
  vec2 slope = vec2(land(p + vec2(e, 0), m) - h, land(p + vec2(0, e), m) - h) / e;
  float level = h * 26.;
  float width = max(length(slope) * 26. / uRes.y / uSize, .0005);
  float line = abs(fract(level - .5) - .5) / width;
  float major = step(abs(mod(floor(level + .5), 5.)), .5);
  float ink = smoothstep(1.25 + major * .9, .35 + major * .7, line) * (.42 + major * .58);
  float shade = clamp(.5 + dot(slope, vec2(-.35, .4)) * .55, 0., 1.);
  vec3 c = mix(vec3(.004, .008, .045), vec3(.045, .085, .42), shade * smoothstep(.15, .85, h));
  return mix(c, uColor * (.55 + h * .75), ink);
}`),
{id:'gravity-well',name:'Gravity well',level:'Advanced',color:'#ff8a66',desc:'A glowing star bends a grid of space. Move it around and the lines sink with it.',look:'a tilted 3D grid of thin blue lines like the fabric of space, sinking into a deep smooth well around a glowing sphere in the main color that follows the pointer, with springy ripples when it moves fast',
html:'<div class="gravity-well"></div>',css:cvCss('gravity-well','radial-gradient(circle at 50% 30%, #0a1352, #01020c 75%)'),
js:cvJs('gravity-well',{vars:`  const COLS = 46, ROWS = 34;
  const star = { x: 0, z: 0, vx: 0, vz: 0 };
  const depth = new Float32Array(COLS * ROWS), pull = new Float32Array(COLS * ROWS);`,
step:`    ctx.clearRect(0, 0, W, H);
    // The star follows the pointer on a spring, or drifts by itself
    const tx = mouse.on ? (mouse.x / W - .5) * 2.1 : Math.sin(t * .5) * .75;
    const tz = mouse.on ? (mouse.y / H - .45) * 2 : Math.cos(t * .7) * .45;
    star.vx += (tx - star.vx * .55 - star.x) * dt * 14;
    star.vz += (tz - star.vz * .55 - star.z) * dt * 14;
    star.vx *= .94;
    star.vz *= .94;
    star.x += star.vx * dt * 3;
    star.z += star.vz * dt * 3;

    const scale = Math.max(W * .62, H * .8);
    const project = (x, y, z) => {
      const near = 2.35 - z * .85;
      return [W / 2 + x * scale / near * 1.75, H * .36 + (y + .5 + z * .42) * scale / near * .8, near];
    };
    const points = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      const x = (c / (COLS - 1) - .5) * 3.4, z = (r / (ROWS - 1) - .5) * 2.9;
      const d = Math.hypot(x - star.x, z - star.z);
      const want = .95 * size / (1 + d * d * 13);
      pull[i] = (pull[i] + (want - depth[i]) * dt * 150) * .86;
      depth[i] += pull[i] * dt * 6;
      points.push(project(x, depth[i], z));
    }
    // Lines get brighter where space is bent
    const stroke = (a, b) => {
      const deep = (depth[a] + depth[b]) / 2 / size;
      const p = points[a], q = points[b];
      ctx.strokeStyle = 'hsl(' + (232 - deep * 14) + ' 95% ' + (42 + deep * 34) + '% / ' + Math.min(1, .28 + deep * 1.1 + (2.8 - p[2]) * .12) + ')';
      ctx.lineWidth = .7 + deep * 1.3;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
      ctx.stroke();
    };
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      if (c < COLS - 1) stroke(i, i + 1);
      if (r < ROWS - 1) stroke(i, i + COLS);
    }
    // The star itself
    const [sx, sy, near] = project(star.x, .5 * size, star.z), rad = scale * .085 * size / near * 2.1;
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad * 4.5);
    glow.addColorStop(0, color + '99');
    glow.addColorStop(.35, color + '30');
    glow.addColorStop(1, color + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - rad * 5, sy - rad * 5, rad * 10, rad * 10);
    ctx.globalCompositeOperation = 'source-over';
    const ball = ctx.createRadialGradient(sx - rad * .3, sy - rad * .35, rad * .05, sx, sy, rad);
    ball.addColorStop(0, '#fff');
    ball.addColorStop(.35, color);
    ball.addColorStop(1, '#5a1420');
    ctx.fillStyle = ball;
    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, 7);
    ctx.fill();`}),play:'sweep(6000,p=>[.5+.36*Math.sin(p*6.283),.5+.28*Math.sin(p*12.566)])',every:6200},
{id:'star-warp',name:'Star warp',color:'#ff8a66',desc:'Fly through the stars. Your pointer steers, and holding down jumps to light speed.',look:'flying forward through thousands of stars with long motion streaks, mostly blue-white with some in the main color; the pointer steers the direction, holding down accelerates to light speed with a slight zoom, then eases back',
html:'<div class="star-warp"></div>',css:cvCss('star-warp','#01020c'),
js:cvJs('star-warp',{vars:`  const stars = Array.from({ length: 1300 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random(), warm: Math.random() < .16 }));
  let cx = 0, cy = 0, fast = .25;`,
step:`    ctx.fillStyle = '#01020c';
    ctx.fillRect(0, 0, W, H);
    const k = 1 - Math.exp(-dt * 3);
    cx += ((mouse.on ? mouse.x : W / 2) - cx) * k;
    cy += ((mouse.on ? mouse.y : H / 2) - cy) * k;
    fast += ((mouse.down ? 1.25 : .25) - fast) * k;
    const far = Math.max(W, H) * .6;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const s of stars) {
      const before = s.z + fast * (.09 + fast * .16);   // where the streak starts
      s.z -= dt * fast;
      if (s.z < .02) { s.z += .98; s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; continue; }
      const x = cx + s.x * far / s.z * .6, y = cy + s.y * far / s.z * .6;
      if (x < -200 || x > W + 200 || y < -200 || y > H + 200) { s.z = 1; continue; }
      ctx.globalAlpha = Math.min(1, (1 - s.z) * 1.5);
      ctx.strokeStyle = s.warm ? color : s.x > 0 ? '#ffffff' : '#7f93ff';
      ctx.lineWidth = (1 - s.z) * 2.6 * size + .3;
      ctx.beginPath();
      ctx.moveTo(cx + s.x * far / before * .6, cy + s.y * far / before * .6);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';`}),play:'sweep(5200,p=>[.5+.25*Math.sin(p*6.283),.5+.2*Math.cos(p*6.283)]);hold(1500,1900)',every:5400},
bg('mercury','Mercury',{color:'#ff8a66',desc:'Drops of liquid metal merge and split. One of them chases your pointer.',look:'several large drops of liquid chrome floating and merging like mercury, ray-marched in 3D with sharp studio reflections in dark blue, white and the main color, on black; one drop follows the pointer'},`
float blobs(vec3 q, vec2 m) {
  float t = uTime * .55, d = 9.;
  for (int i = 0; i < 5; i++) {
    float k = float(i);
    vec3 c = vec3(sin(t * (.6 + k * .11) + k * 2.4) * .62, cos(t * (.5 + k * .13) + k * 1.7) * .27, sin(t * .7 + k) * .18);
    float s = length(q - c) - (.15 + .035 * sin(k * 5.));
    float h = clamp(.5 + .5 * (s - d) / .17, 0., 1.);
    d = mix(s, d, h) - .17 * h * (1. - h);
  }
  float s = length(q - vec3(m, .06)) - .125 * uOver;
  float h = clamp(.5 + .5 * (s - d) / .2, 0., 1.);
  return mix(s, d, h) - .2 * h * (1. - h) * uOver;
}
vec3 room(vec3 r) {
  vec3 c = mix(vec3(.0, .004, .03), vec3(.05, .1, .62), smoothstep(-.7, .9, r.y));
  c += vec3(1.) * smoothstep(.56, .62, r.y) * smoothstep(.93, .87, r.y) * smoothstep(.75, .7, abs(r.x + .1));
  c += uColor * 1.15 * smoothstep(-.12, -.18, r.y) * smoothstep(-.52, -.42, r.y) * smoothstep(-.1, .3, r.x);
  c += vec3(.35, .5, 1.) * smoothstep(.78, .9, -r.x) * .9;
  return c;
}
vec3 image(vec2 p, vec2 m) {
  vec3 o = vec3(p, 1.), d = normalize(vec3(p * .25, -1.));
  float t = 0., s = 1.;
  for (int i = 0; i < 44; i++) { s = blobs(o + d * t, m); if (s < .001 || t > 2.) break; t += s * .9; }
  vec3 back = vec3(.004, .008, .04) + vec3(.02, .035, .2) * exp(-dot(p, p) * 2.5);
  if (s > .004) return back + vec3(.05, .09, .5) * exp(-s * 9.) * .25;
  vec3 q = o + d * t;
  vec2 e = vec2(.002, 0);
  vec3 n = normalize(vec3(blobs(q + e.xyy, m), blobs(q + e.yxy, m), blobs(q + e.yyx, m)) - s);
  float edge = pow(1. - max(dot(n, -d), 0.), 3.);
  return room(reflect(d, n)) * (.82 + edge) + vec3(.25, .35, 1.) * edge * .35;
}`),
bg('rainy-window','Rainy window',{color:'#ff8a66',desc:'City lights blur behind wet glass. Wipe the fog away with your pointer.',look:'raindrops sliding down a foggy window at night, each drop refracting blurred city lights in blue and the main color, leaving small trails; the pointer wipes the fog clear around it'},`
vec3 city(vec2 p, float blur) {
  vec3 c = mix(vec3(.03, .05, .26), vec3(.006, .012, .08), smoothstep(-.4, .5, p.y));
  c += vec3(.07, .13, .62) * exp(-pow((p.y + .12) * 3.2, 2.)) * (.55 + .45 * sin(p.x * 3. + 1.));
  for (int i = 0; i < 38; i++) {
    float k = float(i);
    vec2 at = vec2(rnd(vec2(k, 1.)) * 2.6 - 1.3, rnd(vec2(k, 7.)) * .8 - .46);
    float r = .022 + .045 * rnd(vec2(k, 3.));
    float disc = smoothstep(r + blur, r - blur * .6, length(p - at));
    vec3 tint = rnd(vec2(k, 5.)) < .42 ? uColor : mix(vec3(.18, .32, 1.), vec3(.75, .85, 1.), rnd(vec2(k, 8.)));
    c += tint * disc * (.34 + .5 * rnd(vec2(k, 9.))) * (.85 + .15 * sin(uTime * (1. + k * .1) + k));
  }
  return c;
}
vec2 drops(vec2 p, float scale) {   // x: height of the water, y: how clear the trail is
  p *= scale;
  p.y += uTime * .22;
  vec2 cell = vec2(2.2, 1.), id = floor(p * cell);
  p.y += rnd(vec2(id.x, 2.)) * 5.;
  id = floor(p * cell);
  vec2 q = fract(p * cell) - vec2(.5, 0.);
  float r = rnd(id + 3.), t = fract(uTime * .22 + r);
  float x = (r - .5) * .6 + sin(p.y * 9. + r * 40.) * .05;
  float y = (smoothstep(0., .82, t) * smoothstep(1., .82, t) - .5) * .86 + .5;
  vec2 to = (q - vec2(x, y)) / cell * vec2(1., .8);
  float drop = smoothstep(.115, .0, length(to));
  float trail = smoothstep(.1 * sqrt(max(1. - q.y, 0.)), .0, abs(q.x - x)) * smoothstep(-.02, .06, q.y - y) * (1. - q.y);
  vec2 bead = vec2(q.x - x, (fract(q.y * 7.) - .5) / 7.) / cell;
  drop += smoothstep(.035, .0, length(bead)) * trail * 1.3;
  return vec2(drop, trail);
}
vec2 water(vec2 p) {
  vec2 g = p * 26., id = floor(g);
  vec2 o = vec2(rnd(id), rnd(id + 5.)) - .5;
  float still = smoothstep(.26, .0, length(fract(g) - .5 - o * .6)) * step(.55, rnd(id + 9.)) * smoothstep(0., .25, fract(uTime * .07 + rnd(id + 2.)));
  vec2 a = drops(p, 1.7), b = drops(p * 1.1 + 5.3, 3.1);
  return vec2(a.x + b.x * .8 + still * .45, max(a.y, b.y));
}
vec3 image(vec2 p, vec2 m) {
  vec2 e = vec2(.0025, 0), w = water(p);
  vec2 n = vec2(water(p + e).x - w.x, water(p + e.yx).x - w.x);
  float wipe = smoothstep(.2, .06, length(p - m)) * uOver;
  float clear = clamp(max(max(w.y, smoothstep(.1, .35, w.x)), wipe), 0., 1.);
  vec3 c = city(p - n * vec2(.9, 1.3), mix(.075, .007, clear));
  c = mix(c + vec3(.022, .032, .09), c * 1.12, clear);
  return c + pow(max(dot(normalize(vec3(-n * 5., 1.)), normalize(vec3(-.5, .7, .5))), 0.), 22.) * .45 * smoothstep(.05, .3, w.x);
}`),
bg('dot-ocean','Dot ocean',{color:'#ff8a66',desc:'Thousands of dots swell like a sea seen from above. Your pointer drops rings into it.',look:'a tilted sea of thousands of round dots on near-black, moving in slow waves; dots grow and shift from dark blue to the main color on the crests; rings spread from the pointer'},`
float sea(vec2 q, vec2 m) {
  float t = uTime * .7;
  float h = sin(q.x * 2.1 + t) * .5 + sin(q.y * 2.7 - t * 1.2 + q.x) * .4 + (noise(q * .75 + t * .3) - .5) * 1.7;
  float d = length(q - m);
  return h + sin(d * 9. - uTime * 6.) * exp(-d * 1.1) * 1.3 * uOver;
}
vec3 image(vec2 p, vec2 m) {
  float horizon = .42;
  vec3 c = vec3(.004, .007, .035);
  float far = 1. / max(horizon - p.y, .02);
  vec2 q = vec2(p.x * far, far) * 1.9, mq = vec2(m.x, 1.) * 1.9 / max(horizon - m.y, .08);
  vec2 g = q * 7.5;
  vec3 sum = c;
  for (int j = 1; j >= -1; j--) for (int i = -1; i <= 1; i++) {
    vec2 id = floor(g) + vec2(i, j);
    vec2 at = (id + .5) / 7.5;
    float h = sea(at, mq);
    float z = at.y / 1.9;
    vec2 s = vec2(at.x / 1.9 / z, horizon - 1. / z + h * .045 / z);
    float r = (.017 + .019 * clamp(h * .55 + .35, 0., 1.5)) / z;
    float d = length(p - s);
    float a = smoothstep(r + 1.6 / uRes.y, r - 1.6 / uRes.y, d) * smoothstep(16., 5., z);
    vec3 tint = mix(vec3(.05, .09, .5), uColor, smoothstep(.1, 1.15, h));
    sum = mix(sum, mix(tint, vec3(1.), smoothstep(1.2, 2.2, h) * .6), a);
  }
  return sum;
}`),
{id:'ember-current',name:'Ember current',color:'#ff8a66',desc:'Glowing threads ride an invisible wind. Your pointer spins them into a whirlpool.',look:'about 1500 fine glowing particles carried by a smooth curl-noise wind, leaving long silky trails in blue and the main color on black; the pointer makes a whirlpool that spins them around it',
html:'<div class="ember-current"></div>',css:cvCss('ember-current','#01020c'),
js:cvJs('ember-current',{vars:`  const bits = Array.from({ length: 1500 }, () => ({ x: Math.random(), y: Math.random(), life: Math.random() * 5, hot: Math.random() }));`,
resize:`    ctx.fillStyle = '#01020c';
    ctx.fillRect(0, 0, W, H);
    ctx.lineCap = 'round';`,
step:`    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgb(1 2 12 / .055)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const zoom = 260 * size;
    // Three passes, one color each, keeps this fast
    ['#1c34ff', '#6f86ff', color].forEach((ink, n) => {
      ctx.strokeStyle = ink;
      ctx.globalAlpha = [.32, .26, .42][n];
      ctx.lineWidth = [1.1, .7, 1][n];
      ctx.beginPath();
      for (const b of bits) {
        if (Math.floor(b.hot * 3) !== n) continue;
        const px = b.x * W, py = b.y * H, u = px / zoom, v = py / zoom;
        const a = Math.sin(u * 1.7 + t * .23) * 1.6 + Math.cos(v * 2.1 - t * .19 + Math.sin(u * .9)) * 1.7 + Math.sin((u + v) * 3.1 + t * .3) * .55;
        let vx = Math.cos(a), vy = Math.sin(a);
        if (mouse.on) {
          const dx = px - mouse.x, dy = py - mouse.y, d = Math.hypot(dx, dy) + 1, near = Math.exp(-d / (130 * size)) * 3.4;
          vx += (-dy / d - dx / d * .35) * near;
          vy += (dx / d - dy / d * .35) * near;
        }
        const nx = px + vx * dt * 95, ny = py + vy * dt * 95;
        ctx.moveTo(px, py);
        ctx.lineTo(nx, ny);
        b.x = nx / W;
        b.y = ny / H;
        b.life -= dt;
        if (b.life < 0 || b.x < 0 || b.x > 1 || b.y < 0 || b.y > 1) {
          b.x = Math.random();
          b.y = Math.random();
          b.life = 2 + Math.random() * 4;
        }
      }
      ctx.stroke();
    });
    ctx.globalAlpha = 1;`}),play:'sweep(6000,p=>[.5+.3*Math.sin(p*6.283),.5+.22*Math.sin(p*12.566)])',every:6200},
bg('pool-light','Pool light',{color:'#8fd0ff',back:'#0a2a9a',desc:'Sunlight dances on the floor of a night pool. Move across it to make ripples.',look:'looking down into a deep blue tiled swimming pool, tiles bent by moving water, with sharp bright caustic light lines in the main color; circular ripples spread from the pointer'},`
vec2 spot(vec2 i) { return vec2(rnd(i), rnd(i + 17.)); }
float web(vec2 p, float t) {   // distance to the borders between moving cells
  vec2 g = floor(p), f = fract(p);
  float a = 9., b = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y);
    vec2 r = o + .5 + .42 * sin(t + 6.283 * spot(g + o)) - f;
    float d = dot(r, r);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return sqrt(b) - sqrt(a);
}
vec3 image(vec2 p, vec2 m) {
  float t = uTime * .8, d = length(p - m);
  vec2 bend = .045 * vec2(noise(p * 4. + t * .5), noise(p * 4. - t * .5 + 8.)) - .022;
  bend += normalize(p - m + .0001) * sin(d * 46. - uTime * 8.) * exp(-d * 5.) * .013 * uOver;
  vec2 q = p + bend, w = q * 4.6 + .7 * vec2(noise(q * 5. + t * .4), noise(q * 5. - t * .4));
  float light = pow(1. - smoothstep(0., .34, web(w, t)), 3.) + .55 * pow(1. - smoothstep(0., .3, web(w * 1.7 + 4., t * 1.2)), 3.);
  vec2 tile = fract(q * 7.), side = smoothstep(vec2(0.), vec2(.05), tile) * smoothstep(vec2(1.), vec2(.95), tile);
  float grout = side.x * side.y;
  vec3 c = mix(vec3(.02, .06, .32), vec3(.03, .13, .62) * (.82 + .3 * rnd(floor(q * 7.))), grout);
  c *= 1.15 - length(p) * .55;
  return c + uColor * light * (.4 + .35 * grout) * (1. - length(p) * .35);
}`),
]);
