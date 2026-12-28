/* Builders that write the copyable code. FX holds every effect in the library. */
const FX=[];
const add=(cat,list)=>list.forEach(e=>FX.push({level:'Easy',color:'#ff8a66',every:4200,...e,cat}));
const NOISE=`
float rnd(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0., amp = .5;
  for (int i = 0; i < 5; i++) { sum += amp * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; amp *= .5; }
  return sum;
}`;
const helpers=f=>/noise\(|fbm\(|rnd\(/.test(f)?NOISE:'';
const T='\x60';

/* A background drawn by a small program on the graphics card.
   shade: GLSL with vec3 image(vec2 p, vec2 m). p is the spot, m the pointer; the middle is 0,0 and the height is 1. */
const bgCss=(name,back)=>o=>`.${name} {
  --color: ${o.color};
  --speed: ${o.speed};
  --size: ${o.size};
  position: relative;
  height: 100vh;
  overflow: hidden;
  background: ${back};
}
.${name} canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}`;
const bgJs=(name,shade)=>`(() => {
const SHADER = ${T}
precision highp float;
uniform vec2 uRes, uMouse;
uniform float uTime, uSize, uOver;
uniform vec3 uColor;
${helpers(shade)}
${shade.trim()}
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y / uSize;
  vec2 m = (uMouse - .5) * vec2(uRes.x / uRes.y, 1.) / uSize;
  vec3 c = image(p, m);
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 160.;
  gl_FragColor = vec4(c, 1.);
}${T};

document.querySelectorAll('.${name}').forEach(box => {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { antialias: false });
  if (!gl) return;   // old device: the plain CSS background stays
  box.prepend(canvas);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const get = name => css.getPropertyValue(name).trim();

  const program = gl.createProgram();
  const part = (type, code) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  };
  part(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0, 1); }');
  part(gl.FRAGMENT_SHADER, SHADER);
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = name => gl.getUniformLocation(program, name);
  const hex = parseInt(get('--color').slice(1), 16);
  gl.uniform3f(u('uColor'), (hex >> 16) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255);
  gl.uniform1f(u('uSize'), +get('--size'));
  const uTime = u('uTime'), uMouse = u('uMouse'), uOver = u('uOver'), uRes = u('uRes');

  // The pointer is followed smoothly
  let x = .5, y = .5, tx = .5, ty = .5, over = 0, toOver = 0;
  box.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width;
    ty = 1 - (e.clientY - r.top) / r.height;
    toOver = 1;
  });
  box.addEventListener('pointerleave', () => toOver = 0);

  let time = 20, last = 0, visible = false;
  function draw() {
    gl.uniform1f(uTime, time);
    gl.uniform2f(uMouse, x, y);
    gl.uniform1f(uOver, over);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(ms) {
    if (!visible) return;
    const dt = Math.min(.05, (ms - last) / 1000);
    last = ms;
    time += dt * get('--speed');
    const k = 1 - Math.exp(-dt * 7);
    x += (tx - x) * k;
    y += (ty - y) * k;
    over += (toOver - over) * k;
    draw();
    requestAnimationFrame(loop);
  }
  new ResizeObserver(() => {
    const sharp = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.max(1, box.clientWidth * sharp);
    canvas.height = Math.max(1, box.clientHeight * sharp);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    draw();
  }).observe(box);
  if (!calm) new IntersectionObserver(([e]) => {   // rest while off screen
    if (e.isIntersecting && !visible) { visible = true; requestAnimationFrame(loop); }
    visible = e.isIntersecting;
  }).observe(box);
});
})();`;
const bg=(id,name,o,shade)=>({id,name,html:`<div class="${id}"></div>`,css:bgCss(id,o.back||'#02030f'),js:bgJs(id,shade),play:'sweep(6000,p=>[.5+.36*Math.sin(p*6.283),.5+.28*Math.sin(p*12.566)])',every:6200,level:'Advanced',...o});

/* Shared frame for effects that draw on a 2D canvas */
const cvCss=(name,back,extra='')=>o=>`.${name} {
  --color: ${o.color};
  --speed: ${o.speed};
  --size: ${o.size};
  position: relative;
  height: 100vh;
  overflow: hidden;
  background: ${back};
}
.${name} canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}${extra}`;
/* setup: runs once with ctx, W, H and get(). step(dt, t): draws one frame. */
const cvJs=(name,{vars='',resize='',step,events=''})=>`document.querySelectorAll('.${name}').forEach(box => {
  const canvas = box.appendChild(document.createElement('canvas'));
  const ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(box);
  const color = css.getPropertyValue('--color').trim();
  const speed = +css.getPropertyValue('--speed'), size = +css.getPropertyValue('--size');
  const mouse = { x: 0, y: 0, px: 0, py: 0, on: false, down: false };
  let W = 0, H = 0;
${vars}

  const move = e => {
    const r = box.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    if (!mouse.on) { mouse.px = mouse.x; mouse.py = mouse.y; }
    mouse.on = true;
  };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', e => { move(e); mouse.down = true; });
  box.addEventListener('pointerup', () => mouse.down = false);
  box.addEventListener('pointerleave', () => mouse.on = mouse.down = false);
${events}
  function resize() {
    const sharp = Math.min(devicePixelRatio, 2);
    W = box.clientWidth;
    H = box.clientHeight;
    canvas.width = W * sharp;
    canvas.height = H * sharp;
    ctx.scale(sharp, sharp);
${resize}
  }

  function step(dt, t) {
${step}
  }

  let last = 0, visible = false;
  function loop(ms) {
    if (!visible) return;
    const dt = Math.min(.04, (ms - last) / 1000);
    last = ms;
    if (W) step(dt * speed, ms / 1000 * speed);
    mouse.px = mouse.x;
    mouse.py = mouse.y;
    requestAnimationFrame(loop);
  }
  new ResizeObserver(() => { resize(); if (W) step(.016, 1); }).observe(box);
  if (!calm) new IntersectionObserver(([e]) => {   // rest while off screen
    if (e.isIntersecting && !visible) { visible = true; requestAnimationFrame(loop); }
    visible = e.isIntersecting;
  }).observe(box);
});`;

/* A transition between pictures, drawn on the graphics card.
   shade: GLSL with vec4 image(vec2 uv). from(uv) and to(uv) read the two pictures; p runs 0 to 1. */
const PHOTOS=n=>`<div class="${n}" tabindex="0" role="button" aria-label="Next picture">
  <img src="photo-1.jpg" alt="Dunes at dusk">
  <img src="photo-2.jpg" alt="Night sea">
  <img src="photo-3.jpg" alt="Mountains at sunset">
</div>`;
const trCss=(name,time)=>o=>`.${name} {
  --color: ${o.color};
  --time: ${Math.round(time/o.speed)};   /* milliseconds */
  --size: ${o.size};
  position: relative;
  height: 100vh;
  overflow: hidden;
  cursor: pointer;
  background: #000;
}
.${name} img,
.${name} canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.${name} img:not(:first-child) { display: none; }`;
const trJs=(name,shade)=>`// The pictures must be on the same website as the page.
(() => {
const SHADER = ${T}
precision highp float;
uniform sampler2D uFrom, uTo;
uniform vec2 uRes, uClick, uFitFrom, uFitTo;
uniform float p, uSize, uSeed;
uniform vec3 uColor;
vec4 from(vec2 uv) { return texture2D(uFrom, (clamp(uv, 0., 1.) - .5) * uFitFrom + .5); }
vec4 to(vec2 uv) { return texture2D(uTo, (clamp(uv, 0., 1.) - .5) * uFitTo + .5); }
${helpers(shade)}
${shade.trim()}
void main() { gl_FragColor = vec4(image(gl_FragCoord.xy / uRes).rgb, 1.); }${T};

document.querySelectorAll('.${name}').forEach(async box => {
  const photos = [...box.querySelectorAll('img')];
  await Promise.all(photos.map(i => i.decode().catch(() => {})));
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { antialias: false });
  const css = getComputedStyle(box);
  const get = name => css.getPropertyValue(name).trim();
  let now = 0, busy = false;

  if (!gl) {   // old device: just switch the picture
    box.addEventListener('click', () => {
      photos[now].style.display = 'none';
      now = (now + 1) % photos.length;
      photos[now].style.display = 'block';
    });
    return;
  }

  const program = gl.createProgram();
  const part = (type, code) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  };
  part(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0, 1); }');
  part(gl.FRAGMENT_SHADER, SHADER);
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = name => gl.getUniformLocation(program, name);

  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const textures = photos.map(img => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  });
  const hex = parseInt(get('--color').slice(1), 16);
  gl.uniform3f(u('uColor'), (hex >> 16) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255);
  gl.uniform1f(u('uSize'), +get('--size'));
  gl.uniform1i(u('uTo'), 1);
  const uP = u('p');

  function draw(next, progress) {
    const fit = (name, img) => {   // same result as object-fit: cover
      const a = canvas.width / canvas.height, b = img.naturalWidth / img.naturalHeight;
      gl.uniform2f(u(name), Math.min(1, a / b), Math.min(1, b / a));
    };
    fit('uFitFrom', photos[now]);
    fit('uFitTo', photos[next]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, textures[now]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, textures[next]);
    gl.uniform1f(uP, progress);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function change(x = .5, y = .5) {
    if (busy) return;
    busy = true;
    const next = (now + 1) % photos.length;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const time = calm ? 1 : +get('--time');
    gl.uniform2f(u('uClick'), x, 1 - y);
    gl.uniform1f(u('uSeed'), Math.random() * 90);
    let start = 0;
    requestAnimationFrame(function frame(ms) {
      start = start || ms;
      const t = Math.min(1, (ms - start) / time);
      if (t < 1) {
        draw(next, t);
        requestAnimationFrame(frame);
      } else {
        now = next;
        draw(now, 0);
        busy = false;
      }
    });
  }

  box.append(canvas);
  new ResizeObserver(() => {
    const sharp = Math.min(devicePixelRatio, 2);
    canvas.width = Math.max(1, box.clientWidth * sharp);
    canvas.height = Math.max(1, box.clientHeight * sharp);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u('uRes'), canvas.width, canvas.height);
    if (!busy) draw(now, 0);
  }).observe(box);
  box.addEventListener('click', e => {
    const r = box.getBoundingClientRect();
    change((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });
  box.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    change();
  });
});
})();`;
const tr=(id,name,time,o,shade)=>({id,name,html:PHOTOS(id),css:trCss(id,time),js:trJs(id,shade),play:'tap(...near(.3,.7))',every:time+1300,level:'Advanced',...o});
