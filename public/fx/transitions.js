add('Transitions',[
tr('shockwave','Shockwave',1500,{color:'#ff8a66',desc:'A ring of force bends the whole picture as it spreads from your click, leaving the next one behind.',look:'a circular shockwave expands from the click point, strongly bending the picture like a lens with slight red and blue splitting and a thin glowing crest in the main color; the next picture is revealed inside the ring'},`
vec4 image(vec2 uv) {
  vec2 ratio = vec2(uRes.x / uRes.y, 1.), d = (uv - uClick) * ratio;
  float dist = length(d), w = .2 * uSize;
  float far = length(max(uClick, 1. - uClick) * ratio);
  float e = p * p * (1.6 - .6 * p), front = e * (far + w * 2.4) - w;
  float x = (dist - front) / w;
  float push = exp(-x * x * 2.2) * sin(x * 2.6 + .5) * (1. - p * .55);
  vec2 dir = d / max(dist, .0001) / ratio, off = dir * push * .13 * uSize;
  vec4 a = vec4(from(uv - off * 1.25).r, from(uv - off).g, from(uv - off * .75).b, 1.);
  vec4 b = vec4(to(uv - off * 1.25).r, to(uv - off).g, to(uv - off * .75).b, 1.);
  vec4 c = mix(b, a, smoothstep(-.12, .12, x));
  float crest = exp(-x * x * 60.) + .22 * exp(-x * x * 5.);
  return c + vec4(uColor * crest * (1. - p) * 1.1, 0.);
}`),
tr('burn-through','Burn through',2300,{color:'#ff7a33',desc:'The picture catches fire where you click and burns away like paper.',look:'the old picture burns away like paper from the click point: an irregular ragged hole grows, with a thin white-hot line, a glowing edge in the main color, a dark charred border and a faint heat haze'},`
vec4 image(vec2 uv) {
  if (p <= 0.) return from(uv);
  vec2 q = (uv - uClick) * vec2(uRes.x / uRes.y, 1.);
  float far = length(max(uClick, 1. - uClick) * vec2(uRes.x / uRes.y, 1.));
  float rough = fbm(q * 4.5 / uSize + uSeed) * .62 + fbm(q * 17. / uSize - uSeed) * .16;
  float edge = length(q) / far * .72 + rough - .38;
  float x = edge - p * (1.95 - .2 * p) + .38;      // below 0 is burnt away
  float haze = smoothstep(.2, .0, x) * smoothstep(-.02, .02, x);
  vec4 a = from(uv + haze * .012 * vec2(noise(q * 20. + p * 30.) - .5, noise(q * 20. - p * 30.) - .5));
  a.rgb *= smoothstep(.0, .17, x) * .95 + .05;
  a.rgb = mix(a.rgb, vec3(.03, .012, .008), smoothstep(.085, .02, x));
  float flicker = .65 + .7 * noise(q * 30. + vec2(p * 40., -p * 60.));
  float hot = smoothstep(.055, .0, x), white = smoothstep(.02, .0, x);
  a.rgb += uColor * hot * hot * 2.1 * flicker + vec3(1., .85, .5) * white * 1.3 * flicker;
  float spark = step(.988, rnd(floor(q * 90.) + floor(p * 26.))) * smoothstep(.3, .05, x) * step(0., x);
  a.rgb += uColor * spark * 1.6;
  vec4 b = to(uv);
  b.rgb += uColor * .55 * smoothstep(-.09, .0, x) * step(.001, p);
  return mix(b, a, smoothstep(-.004, .004, x));
}`),
tr('page-curl','Page curl',1500,{color:'#ffd9cb',desc:'The picture rolls up from the corner like a real sheet of paper, with shading and a shadow.',look:'the old picture curls up from the bottom right corner and rolls away diagonally like a real sheet of paper around a cylinder, showing a pale paper back tinted by the main color with a faint mirrored print, cylinder shading and a soft shadow on the next picture'},`
vec4 back(vec2 uv, float shade) {
  vec3 print = from(uv).rgb;
  return vec4(mix(uColor, print, .16) * shade, 1.);
}
bool inside(vec2 uv) { return uv.x >= 0. && uv.x <= 1. && uv.y >= 0. && uv.y <= 1.; }
vec4 image(vec2 uv) {
  vec2 ratio = vec2(uRes.x / uRes.y, 1.);
  vec2 dir = normalize(vec2(1., -.42)), q = uv * ratio;
  float R = .13 * uSize, PI = 3.14159;
  float high = ratio.x * dir.x, low = dir.y;
  float e = p * p * (3. - 2. * p);
  float fold = mix(high + .001, low - PI * R * .5 - .16, e);   // where the sheet leaves the table
  float x = dot(q, dir) - fold;
  vec4 c = to(uv);
  if (x > 0.) c.rgb *= 1. - .55 * exp(-max(x - R * .75, 0.) * 7.) * smoothstep(0., .05, p);
  if (x <= 0.) c = from(uv);
  if (x > 0. && x < R) {               // on the cylinder
    float a = asin(x / R);
    vec2 front = (q + dir * (a * R - x)) / ratio;
    vec2 behind = (q + dir * ((PI - a) * R - x)) / ratio;
    if (inside(front)) c = vec4(from(front).rgb * (.35 + .65 * cos(a)), 1.);
    if (inside(behind)) c = back(behind, .55 + .5 * cos(a * .9) * (.6 + .4 * sin(a)));
  } else if (x <= 0.) {                // the part lying back over the sheet
    vec2 behind = (q + dir * (PI * R - x * 2.)) / ratio;
    if (inside(behind)) c = back(behind, 1.04 - .1 * exp(x * 9.));
    else {
      vec2 edge = max(behind - 1., -behind) * ratio;
      c.rgb *= 1. - .4 * exp(-max(max(edge.x, edge.y), 0.) * 16.) * step(-R * 9., x);
    }
  }
  return c;
}`),
tr('melt-down','Melt down',2000,{noColor:true,desc:'The picture turns to liquid and drips off the screen.',look:'the old picture melts: it runs down in thick drips of different lengths with rounded shiny ends, stretching the pixels above them, and uncovers the next picture from the top'},`
float drip(float x) {
  float n = noise(vec2(x * 5.5 / uSize, uSeed)) * .8 + noise(vec2(x * 13. / uSize, uSeed + 5.)) * .2;
  return n * n;
}
vec4 image(vec2 uv) {
  float x = uv.x * uRes.x / uRes.y;
  x += .012 * sin(uv.y * 9. + p * 5.);
  float slow = drip(x), top = 1. - uv.y;            // 0 at the top
  float e = p * p;
  float line = e * (2.5 - slow * 2.6 * (1. - e)) - .02;   // how far this column has slid
  float d = top - line;
  if (d < 0.) {
    vec4 c = to(uv);
    c.rgb *= 1. - .45 * exp(d * 22.) * smoothstep(0., .06, p);
    return c;
  }
  float stretch = line * exp(-d * 2.2) + line * .25;
  float lean = drip(x + .01) - drip(x - .01);
  vec4 c = from(uv + vec2(lean * exp(-d * 9.) * .12, stretch));
  float round = exp(-d * 24.) * smoothstep(0., .05, p);
  c.rgb *= 1. - round * .45;
  float gloss = exp(-pow((d - .028) * 90., 2.)) * smoothstep(.0, .08, p) * (.35 + .65 * smoothstep(-.1, .1, lean));
  return c + gloss * .5;
}`),
{id:'shatter-glass',name:'Shattered glass',level:'Advanced',noColor:true,desc:'Click to smash the picture. The pieces crack, tip and fall away in 3D.',look:'the old picture cracks from the click point into sharp radial glass pieces, holds for a split second with thin white crack lines, then the pieces burst toward the viewer, spin in 3D and fall out of frame, nearest pieces first',
html:PHOTOS('shatter-glass'),css:o=>trCss('shatter-glass',1700)(o)+`
.shatter-glass { perspective: 900px; }
.shatter-glass i {
  position: absolute;
  background-repeat: no-repeat;
  backface-visibility: hidden;
  pointer-events: none;
  will-change: transform;
}`,
js:`document.querySelectorAll('.shatter-glass').forEach(box => {
  const photos = [...box.querySelectorAll('img')];
  const css = getComputedStyle(box);
  let now = 0, busy = false;

  async function smash(cx, cy) {
    if (busy) return;
    busy = true;
    const old = photos[now];
    now = (now + 1) % photos.length;
    const show = () => photos.forEach((p, n) => p.style.display = n === now ? 'block' : 'none');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { show(); busy = false; return; }

    const time = +css.getPropertyValue('--time'), size = +css.getPropertyValue('--size');
    const W = box.clientWidth, H = box.clientHeight;
    const zoom = Math.max(W / old.naturalWidth, H / old.naturalHeight);
    const bw = old.naturalWidth * zoom, bh = old.naturalHeight * zoom;
    const far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.15;

    // Rings and spokes around the click, a little crooked, make the pieces
    const SPOKES = Math.round(15 / size), rings = [0, .07, .17, .32, .55, 1].map(r => r * far);
    const grid = rings.map((r, n) => Array.from({ length: SPOKES }, (_, s) => {
      const a = (s + (Math.random() - .5) * .62 + n * .22) / SPOKES * Math.PI * 2;
      const k = n && n < rings.length - 1 ? r * (.78 + Math.random() * .44) : r;
      return [cx + Math.cos(a) * k, cy + Math.sin(a) * k];
    }));
    const bits = [];
    const piece = pts => {
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const x0 = Math.max(-20, Math.min(...xs)), x1 = Math.min(W + 20, Math.max(...xs));
      const y0 = Math.max(-20, Math.min(...ys)), y1 = Math.min(H + 20, Math.max(...ys));
      if (x1 - x0 < 1 || y1 - y0 < 1) return;
      const el = document.createElement('i');
      const mx = xs.reduce((a, b) => a + b) / pts.length, my = ys.reduce((a, b) => a + b) / pts.length;
      el.style.cssText = 'left:' + x0 + 'px;top:' + y0 + 'px;width:' + (x1 - x0) + 'px;height:' + (y1 - y0) + 'px;' +
        'background-size:' + bw + 'px ' + bh + 'px;background-position:' + ((W - bw) / 2 - x0) + 'px ' + ((H - bh) / 2 - y0) + 'px;' +
        'clip-path:polygon(' + pts.map(p => (p[0] - x0) + 'px ' + (p[1] - y0) + 'px').join(',') + ')';
      const shine = Math.random() * .3;
      el.style.backgroundImage = 'linear-gradient(' + Math.random() * 360 + 'deg, rgb(255 255 255 / ' + shine + '), transparent 60%), url("' + old.src + '")';
      el.style.backgroundSize = 'auto, ' + bw + 'px ' + bh + 'px';
      el.style.backgroundPosition = '0 0, ' + ((W - bw) / 2 - x0) + 'px ' + ((H - bh) / 2 - y0) + 'px';
      bits.push({ el, mx, my, d: Math.hypot(mx - cx, my - cy) / far });
    };
    for (let n = 0; n < rings.length - 1; n++) for (let s = 0; s < SPOKES; s++) {
      const t = (s + 1) % SPOKES, a = grid[n][s], b = grid[n][t], c = grid[n + 1][t], d = grid[n + 1][s];
      if (!n) piece([a, c, d]);
      else if (Math.random() < .5) { piece([a, b, c]); piece([a, c, d]); }
      else piece([a, b, c, d]);
    }
    box.append(...bits.map(b => b.el));
    show();

    await Promise.all(bits.map(({ el, mx, my, d }) => {
      const spin = () => (Math.random() - .5) * 2;
      const out = 1.2 - d, dx = (mx - cx) * (.35 + out * .7) + spin() * 40, dy = (my - cy) * .4;
      const turn = 'rotate3d(' + spin() + ',' + spin() + ',' + spin() * .4 + ',';
      return el.animate([
        { transform: 'none', easing: 'ease-out' },
        { transform: 'translate3d(' + (mx - cx) * .012 + 'px,' + (my - cy) * .012 + 'px,' + out * 22 + 'px) ' + turn + '3deg)', offset: .13, easing: 'cubic-bezier(.3, 0, .8, .6)' },
        { transform: 'translate3d(' + dx + 'px,' + (dy + H * 1.25) + 'px,' + (out * 330 + spin() * 90) + 'px) ' + turn + (180 + Math.random() * 260) + 'deg)' }
      ], { duration: time * (.72 + Math.random() * .28), delay: d * time * .22, fill: 'both' }).finished;
    }));
    bits.forEach(b => b.el.remove());
    busy = false;
  }

  box.addEventListener('click', e => {
    const r = box.getBoundingClientRect();
    smash(e.clientX - r.left, e.clientY - r.top);
  });
  box.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    smash(box.clientWidth / 2, box.clientHeight / 2);
  });
});`,play:'tap(...near(.3,.7))',every:3300},
tr('signal-loss','Signal loss',1100,{color:'#ff8a66',desc:'The signal tears into blocks and split colors, then locks on to the next picture.',look:'a harsh digital glitch: the picture tears into horizontal slices and blocks that jump sideways with red and blue splitting, scan lines and flashes of the main color, blocks switch to the next picture at random moments, then it snaps clean'},`
vec4 image(vec2 uv) {
  float power = sin(p * 3.14159);
  power = pow(power, .7);
  float beat = floor(p * 17.) + uSeed;
  vec2 big = floor(uv * vec2(5., 11.) / uSize), small = floor(uv * vec2(26., 42.) / uSize);
  float slice = rnd(vec2(floor(uv.y * 24. / uSize), beat)), block = rnd(big + beat), fine = rnd(small + beat * 1.7);
  float jump = (slice - .5) * step(.62, slice) * .5 + (block - .5) * step(.72, block) * .35;
  vec2 q = uv + vec2(jump * power, (rnd(big.yx + beat) - .5) * step(.86, block) * .2 * power);
  q.x += sin(uv.y * 160. + p * 70.) * .0035 * power;
  float turn = step(rnd(big * 1.3 + uSeed) * .5 + slice * .22 + .14, p);   // when this block switches
  float split = (.004 + .035 * step(.55, block)) * power;
  vec3 c;
  c.r = mix(from(q + vec2(split, 0.)), to(q + vec2(split, 0.)), turn).r;
  c.g = mix(from(q), to(q), turn).g;
  c.b = mix(from(q - vec2(split, 0.)), to(q - vec2(split, 0.)), turn).b;
  c = mix(c, uColor * (.35 + fine), step(.955, block) * power);
  c = mix(c, 1. - c, step(.975, fine) * power);
  c += (rnd(uv * uRes + beat) - .5) * .22 * power;
  return vec4(c * (1. - .28 * power * step(.5, fract(uv.y * uRes.y / 5.))), 1.);
}`),
{id:'turning-columns',name:'Turning columns',noColor:true,desc:'The picture is really on tall 3D pillars. They spin one after another from where you click.',look:'the picture is painted on a row of tall 3D box pillars; each one turns 90 degrees in perspective to show its next face, starting at the click point and spreading outward, with the faces darkening as they turn and a slight push back in depth',
html:PHOTOS('turning-columns'),css:o=>trCss('turning-columns',1100)(o)+`
.turning-columns { perspective: 1300px; }
.turning-columns .column {
  position: absolute;
  top: 0;
  height: 100%;
  transform-style: preserve-3d;
  will-change: transform;
}
.turning-columns .column i {
  position: absolute;
  inset: 0;
  background-repeat: no-repeat;
  backface-visibility: hidden;
}`,
js:`document.querySelectorAll('.turning-columns').forEach(box => {
  const photos = [...box.querySelectorAll('img')];
  const css = getComputedStyle(box);
  let now = 0, busy = false;

  async function turn(cx) {
    if (busy) return;
    busy = true;
    const old = photos[now];
    now = (now + 1) % photos.length;
    const next = photos[now];
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const time = +css.getPropertyValue('--time');
      const W = box.clientWidth, H = box.clientHeight;
      const count = Math.max(3, Math.round(W / (105 * css.getPropertyValue('--size'))));
      const w = W / count, half = w / 2;
      const paint = (el, img, x) => {
        const zoom = Math.max(W / img.naturalWidth, H / img.naturalHeight);
        const bw = img.naturalWidth * zoom, bh = img.naturalHeight * zoom;
        el.style.backgroundImage = 'url("' + img.src + '")';
        el.style.backgroundSize = bw + 'px ' + bh + 'px';
        el.style.backgroundPosition = ((W - bw) / 2 - x) + 'px ' + (H - bh) / 2 + 'px';
      };
      const jobs = [], columns = [];
      for (let n = 0; n < count; n++) {
        const col = document.createElement('div'), a = document.createElement('i'), b = document.createElement('i');
        const side = n * w + half < cx ? -1 : 1;
        col.className = 'column';
        col.style.left = n * w - .3 + 'px';
        col.style.width = w + .6 + 'px';
        paint(a, old, n * w);
        paint(b, next, n * w);
        a.style.transform = 'translateZ(' + half + 'px)';
        b.style.transform = 'rotateY(' + 90 * side + 'deg) translateZ(' + half + 'px)';
        col.append(a, b);
        columns.push(col);
        const set = {
          duration: time * .72,
          delay: Math.abs(n * w + half - cx) / W * time * .75,
          easing: 'cubic-bezier(.7, 0, .2, 1)',
          fill: 'both'
        };
        jobs.push(col.animate([
          { transform: 'translateZ(' + -half + 'px)' },
          { transform: 'translateZ(' + -half * 4.5 + 'px) rotateY(' + -45 * side + 'deg)' },
          { transform: 'translateZ(' + -half + 'px) rotateY(' + -90 * side + 'deg)' }
        ], set).finished);
        a.animate({ filter: ['brightness(1)', 'brightness(.15)'] }, set);
        b.animate({ filter: ['brightness(.15)', 'brightness(1)'] }, set);
      }
      photos.forEach(p => p.style.display = 'none');
      box.append(...columns);
      await Promise.all(jobs);
      next.style.display = 'block';
      columns.forEach(c => c.remove());
    }
    photos.forEach(p => p.style.display = p === next ? 'block' : 'none');
    busy = false;
  }

  box.addEventListener('click', e => turn(e.clientX - box.getBoundingClientRect().left));
  box.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    turn(box.clientWidth / 2);
  });
});`,play:'tap(...near(.1,.9))',every:3000},
tr('whirlpool','Whirlpool',1700,{color:'#0b1590',desc:'Everything swirls down a drain at your click, and the next picture spins back out.',look:'the picture twists into a deep spiral around the click point and gets sucked into a dark hole in the main color, then the next picture unwinds out of the same spiral'},`
vec4 image(vec2 uv) {
  vec2 ratio = vec2(uRes.x / uRes.y, 1.), d = (uv - uClick) * ratio;
  float r = length(d), power = pow(sin(p * 3.14159), 1.6);
  float a = power * 9. * uSize * exp(-r * 2.1) * (p < .5 ? 1. : -1.);
  d = mat2(cos(a), sin(a), -sin(a), cos(a)) * d;
  d *= 1. + power * (.35 + .5 * exp(-r * 5.));
  vec2 q = uClick + d / ratio;
  q = abs(mod(q + 1., 2.) - 1.);                    // mirror at the borders
  vec4 c = mix(from(q), to(q), smoothstep(.44, .56, p + (.5 - r) * .06));
  float arm = .5 + .5 * sin(atan(d.y, d.x) * 3. + r * 9.);
  c.rgb *= 1. - power * .35 * arm * exp(-r * 1.6);
  float hole = smoothstep(.34 * power, .02, r) * power;
  return vec4(mix(c.rgb, uColor * .16, hole), 1.);
}`),
tr('hyper-zoom','Hyper zoom',1300,{color:'#ff8a66',desc:'Dive straight through the picture at your click and burst out into the next one.',look:'the camera dives into the click point with strong radial motion blur and color fringing at the edges, a brief flash in the main color hides the cut, and the next picture rushes in from close up and settles with a tiny overshoot'},`
vec4 image(vec2 uv) {
  float e = p < .5 ? 8. * p * p * p * p : 1. - 8. * pow(1. - p, 4.);   // slow, very fast, slow
  float speed = pow(1. - abs(p * 2. - 1.), 3.);
  float cut = step(.5, p);
  float zoom = mix(1. - .86 * e * 2., 1. + (1. - e) * 5., cut);
  zoom = max(zoom, .1);
  vec2 d = uv - uClick;
  vec3 sum = vec3(0.);
  float total = 0., start = fract(sin(dot(gl_FragCoord.xy, vec2(12.98, 78.2))) * 43758.5);
  for (int i = 0; i < 26; i++) {
    float k = (float(i) + start) / 26.;
    float s = zoom * (1. - speed * .62 * uSize * k);
    vec2 q = uClick + d * s;
    q = abs(mod(q + 1., 2.) - 1.);
    vec3 tint = clamp(vec3(1.5 - k * 2., 1. - abs(k * 2. - 1.) * .5, k * 2. - .5), 0., 1.);
    tint = mix(vec3(1.), tint * 1.7, speed * .55);
    sum += mix(from(q), to(q), cut).rgb * tint;
    total += 1.;
  }
  vec3 c = sum / total;
  float r = length(d * vec2(uRes.x / uRes.y, 1.));
  c += uColor * pow(speed, 3.) * exp(-r * 3.2) * 1.5;
  return vec4(c, 1.);
}`),
tr('light-smear','Light smear',1500,{color:'#ff8a66',desc:'A bright line sweeps across and drags the pixels into long streaks of light.',look:'a thin bright vertical line in the main color sweeps from left to right; in front of it the old picture is stretched into long horizontal streaks of uneven length, behind it the next picture is already sharp with a short fading trail'},`
vec4 image(vec2 uv) {
  float e = p * p * (3. - 2. * p);
  float row = noise(vec2(uv.y * 60., uSeed)) * .6 + noise(vec2(uv.y * 210., uSeed + 3.)) * .4;
  float line = e * 1.5 - .25 + (row - .5) * .035;
  float x = uv.x - line, reach = (.1 + .62 * row * row) * uSize * sin(p * 3.14159);
  float seam = exp(-pow(x * 150., 2.)) + .3 * exp(-abs(x) * 28.);
  vec3 c;
  if (x > 0.) {                                   // the line drags these pixels along
    float k = clamp(x / max(reach, .0001), 0., 1.);
    c = from(vec2(line + x * pow(k, 2.5), uv.y)).rgb;
    c *= 1. + (1. - k) * (.75 + row * .8) * step(.001, reach);
  } else {
    float k = clamp(-x / max(reach * .45, .0001), 0., 1.);
    c = mix(to(vec2(line, uv.y)).rgb * 1.2, to(uv).rgb, smoothstep(0., 1., k));
  }
  c += uColor * seam * 1.3 * smoothstep(0., .08, p) * smoothstep(1., .92, p);
  return vec4(c, 1.);
}`),
]);
