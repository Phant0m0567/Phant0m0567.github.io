(() => {
'use strict';
const TAU = Math.PI * 2;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH = matchMedia('(pointer: coarse)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = v => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
const smoothRange = (a, b, v) => smooth((v - a) / (b - a));
const mk = (tag, cls = '', text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

function stardust(getColor) {
  if (REDUCED) return () => {};
  const cv = mk('canvas');
  cv.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none';
  document.body.append(cv);
  const ctx = cv.getContext('2d');
  let parts = [], raf = 0, w = 0, h = 0, last = performance.now(), prev = { time: 0, x: NaN, y: NaN };
  const resize = () => {
    const d = Math.min(1.5, Math.max(1, devicePixelRatio || 1));
    w = innerWidth; h = innerHeight;
    cv.width = Math.floor(w * d); cv.height = Math.floor(h * d);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  const emit = (x, y, t, o = {}) => {
    const dist = o.distance ?? Math.hypot(x - prev.x, y - prev.y);
    if (!o.force && t - prev.time < 6 && dist < 1) return;
    prev = { time: t, x, y };
    const k = Math.pow(clamp(dist / 90, 0, 1), 0.24), dx = o.directionX ?? 0, dy = o.directionY ?? 0;
    const count = Math.round(22 * (0.25 + k)), spread = 4.5 * (1 + 2.2 * k);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU, r = Math.random() * spread, q = Math.random(), push = 6 * q * k;
      parts.push({ age: 0, alpha: (0.35 + 0.9 * Math.random()) * k, endX: x + Math.cos(a) * r - dx * push, endY: y + Math.sin(a) * r - dy * push,
        size: (0.75 + 1.8 * Math.random()) * (0.75 + q * k), startX: x, startY: y, x, y });
    }
    if (parts.length > 900) parts.splice(0, parts.length - 900);
  };
  const move = e => {
    const t = performance.now(), p = prev, x = e.clientX, y = e.clientY;
    const d = Number.isFinite(p.x) && Number.isFinite(p.y) ? Math.hypot(x - p.x, y - p.y) : 0;
    const ux = d > 0 ? (x - p.x) / d : 0, uy = d > 0 ? (y - p.y) / d : 0;
    if (d > 8) {
      const n = Math.min(10, Math.floor(d / 8));
      for (let s = 1; s <= n; s++) { const f = s / n; emit(p.x + (x - p.x) * f, p.y + (y - p.y) * f, t, { directionX: ux, directionY: uy, distance: d, force: true }); }
      return;
    }
    emit(x, y, t, { directionX: ux, directionY: uy, distance: d });
  };
  const frame = t => {
    const dt = Math.min(34, t - last); last = t;
    ctx.clearRect(0, 0, w, h);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;
      if (p.age > 820 || p.size <= 0.08) { parts.splice(i, 1); continue; }
      const q = Math.min(1, p.age / 820) - 1, e = q * q * q + 1;
      p.x = p.startX + (p.endX - p.startX) * e;
      p.y = p.startY + (p.endY - p.startY) * e;
      p.size *= Math.pow(0.965, dt / 16.67);
      const life = p.age / 820;
      ctx.globalAlpha = Math.max(0, (1 - life) * (1 - life)) * p.alpha;
      ctx.fillStyle = getColor();
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size / 2, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    raf = requestAnimationFrame(frame);
  };
  const touchStart = e => { prev = { time: 0, x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const touchMove = e => move(e.touches[0]);
  const events = [['resize', resize], ['pointermove', move], ['touchstart', touchStart], ['touchmove', touchMove]];
  resize();
  events.forEach(([name, fn]) => addEventListener(name, fn, { passive: true }));
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); events.forEach(([name, fn]) => removeEventListener(name, fn)); cv.remove(); };
}

function shootingStar(getColor) {
  if (REDUCED) return () => {};
  const cv = mk('canvas');
  cv.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none';
  document.body.append(cv);
  const ctx = cv.getContext('2d');
  let w = 0, h = 0, raf = 0, last = performance.now(), trail = [], sparks = [];
  const resize = () => {
    const d = Math.min(1.5, Math.max(1, devicePixelRatio || 1));
    w = innerWidth; h = innerHeight;
    cv.width = Math.floor(w * d); cv.height = Math.floor(h * d);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  const star = (x, y, r) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
  };
  const move = e => {
    const t = performance.now(), x = e.clientX, y = e.clientY, p = trail[trail.length - 1];
    const d = p ? Math.hypot(x - p.x, y - p.y) : 0;
    trail.push({ x, y, t });
    if (d > 2 && sparks.length < 260) {
      const n = Math.min(6, Math.ceil(d / 10));
      for (let i = 0; i < n; i++) {
        const f = Math.random();
        sparks.push({ x: p.x + (x - p.x) * f + (Math.random() - 0.5) * 10, y: p.y + (y - p.y) * f + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 0.04, vy: 0.015 + Math.random() * 0.05, r: 2 + Math.random() * 3.5, age: 0, life: 500 + Math.random() * 600, tw: Math.random() * TAU });
      }
    }
  };
  const frame = t => {
    const dt = Math.min(34, t - last); last = t;
    ctx.clearRect(0, 0, w, h);
    while (trail.length && t - trail[0].t > 420) trail.shift();
    const color = getColor();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.shadowColor = color;
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], b = trail[i], k = i / trail.length, fade = 1 - (t - b.t) / 420;
      ctx.globalAlpha = Math.max(0, k * fade);
      ctx.lineWidth = 0.8 + 6 * k * k * fade;
      ctx.shadowBlur = 14 * k;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    const head = trail[trail.length - 1];
    if (head) {
      ctx.globalAlpha = Math.max(0, 1 - (t - head.t) / 420);
      ctx.shadowBlur = 22;
      ctx.beginPath(); ctx.arc(head.x, head.y, 4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(head.x, head.y, 2, 0, TAU); ctx.fill();
      ctx.fillStyle = color;
    }
    ctx.shadowBlur = 8;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.age += dt;
      if (s.age > s.life) { sparks.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      const life = s.age / s.life;
      ctx.globalAlpha = (1 - life) * (0.55 + 0.45 * Math.sin(s.tw + s.age / 70));
      star(s.x, s.y, s.r * (1 - life * 0.6));
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    raf = requestAnimationFrame(frame);
  };
  const touchStart = () => { trail = []; };
  const touchMove = e => move(e.touches[0]);
  const events = [['resize', resize], ['pointermove', move], ['touchstart', touchStart], ['touchmove', touchMove]];
  resize();
  events.forEach(([name, fn]) => addEventListener(name, fn, { passive: true }));
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); events.forEach(([name, fn]) => removeEventListener(name, fn)); cv.remove(); };
}

const PERM = new Uint8Array(512), GCOS = new Float32Array(256), GSIN = new Float32Array(256);
{
  const p = Array.from({ length: 256 }, (_, i) => i);
  let s = 1337;
  for (let a = 255; a > 0; a--) { const n = (s = 16807 * s % 0x7fffffff) % (a + 1); [p[a], p[n]] = [p[n], p[a]]; }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
  for (let i = 0; i < 256; i++) { GCOS[i] = Math.cos(i / 256 * TAU); GSIN[i] = Math.sin(i / 256 * TAU); }
}
const gnoise = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y), X = ix & 255, Y = iy & 255, fx = x - ix, fy = y - iy;
  const A = PERM[X + PERM[Y]], B = PERM[X + 1 + PERM[Y]], C = PERM[X + PERM[Y + 1]], D = PERM[X + 1 + PERM[Y + 1]];
  const m = GCOS[A] * fx + GSIN[A] * fy, p = GCOS[B] * (fx - 1) + GSIN[B] * fy, g = GCOS[C] * fx + GSIN[C] * (fy - 1), q = GCOS[D] * (fx - 1) + GSIN[D] * (fy - 1);
  const u = fx * fx * fx * (fx * (6 * fx - 15) + 10), M = m + (p - m) * u;
  return (M + fy * fy * fy * (fy * (6 * fy - 15) + 10) * (g + (q - g) * u - M)) * 1.41;
};

const VS_LINE = `
in vec4 iSpan;
in vec4 iRail;
in vec4 iPow;
in vec4 iTag;
uniform vec2 uScreen;
out vec2 fPos;
flat out vec4 fSpan;
flat out vec4 fRail;
flat out vec4 fPow;
flat out vec4 fTag;
void main() {
  vec2 a = iSpan.xy;
  vec2 seg = iSpan.zw - a;
  float segLen = length(seg);
  vec2 fwd = segLen > 1e-4 ? seg / segLen : vec2(1.0, 0.0);
  vec2 nrm = vec2(-fwd.y, fwd.x);
  float margin = max(iPow.z, iPow.w) * 7.0 + max(iRail.z, iRail.w) * 1.3 + 2.0;
  vec2 pos = a + fwd * mix(-margin, segLen + margin, position.x * 0.5 + 0.5) + nrm * position.y * margin;
  gl_Position = vec4(pos.x / uScreen.x * 2.0 - 1.0, 1.0 - pos.y / uScreen.y * 2.0, 0.0, 1.0);
  fPos = pos;
  fSpan = iSpan;
  fRail = iRail;
  fPow = iPow;
  fTag = vec4(iTag.xy, 0.0, 0.0);
}`;
const FS_LINE = `
precision highp float;
precision highp int;
uniform float uClock;
in vec2 fPos;
flat in vec4 fSpan;
flat in vec4 fRail;
flat in vec4 fPow;
flat in vec4 fTag;
out vec4 outColor;
uint bitmix(uint v) {
  v ^= v >> 16u; v *= 0x7feb352du; v ^= v >> 15u; v *= 0x846ca68bu; v ^= v >> 16u;
  return v;
}
vec2 cornerGrad(ivec2 cell, uint key) {
  uint hv = bitmix(uint(cell.x & 1023) * 0x8da6b343u + uint(cell.y & 1023) * 0xd8163841u + key * 0xcb1ab31fu);
  return vec2(float(hv & 65535u), float(hv >> 16u)) / 32767.5 - 1.0;
}
float dnoise(vec2 q, uint key, out float deriv) {
  vec2 base = floor(q);
  vec2 fr = q - base;
  vec2 sm = fr * fr * fr * (fr * (fr * 6.0 - 15.0) + 10.0);
  vec2 ds = 30.0 * fr * fr * (fr * (fr - 2.0) + 1.0);
  ivec2 cell = ivec2(base);
  vec2 g00 = cornerGrad(cell, key);
  vec2 g10 = cornerGrad(cell + ivec2(1, 0), key);
  vec2 g01 = cornerGrad(cell + ivec2(0, 1), key);
  vec2 g11 = cornerGrad(cell + ivec2(1, 1), key);
  float n00 = dot(g00, fr);
  float n10 = dot(g10, fr - vec2(1.0, 0.0));
  float n01 = dot(g01, fr - vec2(0.0, 1.0));
  float n11 = dot(g11, fr - vec2(1.0));
  float twist = n00 - n10 - n01 + n11;
  deriv = g00.x + sm.x * (g10.x - g00.x) + sm.y * (g01.x - g00.x) + sm.x * sm.y * (g00.x - g10.x - g01.x + g11.x) + ds.x * (n10 - n00 + sm.y * twist);
  return n00 + sm.x * (n10 - n00) + sm.y * (n01 - n00) + sm.x * sm.y * twist;
}
void main() {
  vec2 p0 = fSpan.xy;
  vec2 seg = fSpan.zw - p0;
  float segLen = length(seg);
  vec2 fwd = segLen > 1e-4 ? seg / segLen : vec2(1.0, 0.0);
  vec2 delta = fPos - p0;
  float ax = dot(delta, fwd);
  float off = dot(delta, vec2(-fwd.y, fwd.x));
  float along = segLen > 1e-4 ? ax / segLen : 0.0;
  float kc = clamp(along, 0.0, 1.0);
  float phase = mix(fRail.x, fRail.y, along);
  float ratio = segLen > 1e-4 ? (fRail.y - fRail.x) / segLen : 1.0;
  float bend = mix(fRail.z, fRail.w, kc);
  uint salt = uint(fTag.y + 0.5);
  float dA;
  float dB;
  float nA = dnoise(vec2(phase * 0.125, uClock * 4.75), salt, dA);
  float nB = dnoise(vec2(phase * 0.25 + 17.0, uClock * 6.75 + 5.0), salt + 1u, dB);
  float shift = (nA + nB * 0.35) * bend;
  float tilt = (dA * 0.125 + dB * 0.0875) * bend * ratio;
  float perp = (off - shift) * inversesqrt(1.0 + tilt * tilt);
  float past = max(-ax, 0.0) + max(ax - segLen, 0.0);
  float dist = length(vec2(past, perp));
  float wd = mix(fPow.z, fPow.w, kc);
  float en = mix(fPow.x, fPow.y, kc);
  float radial = length(delta - seg * kc);
  float beam = (exp(-dist * dist / (wd * wd * 0.5)) + exp(-radial / (wd * 2.2)) * 0.6 * smoothstep(wd * 7.0, wd * 3.8, radial)) * en;
  float core = exp(-dist * dist / (wd * wd * 0.16)) * en;
  float chan = fTag.x;
  outColor = vec4(chan < 0.5 ? beam : 0.0, chan > 0.5 && chan < 1.5 ? beam : 0.0, chan > 1.5 ? beam : 0.0, core);
}`;
const VS_GLOW = `
in vec4 iSpan;
in vec4 iPow;
in vec4 iTag;
uniform vec2 uScreen;
uniform float uSoft;
uniform float uBroad;
out vec2 fPos;
flat out vec4 fSpan;
flat out vec4 fPow;
flat out vec4 fTag;
void main() {
  vec2 a = iSpan.xy;
  vec2 seg = iSpan.zw - a;
  float segLen = length(seg);
  vec2 fwd = segLen > 1e-4 ? seg / segLen : vec2(1.0, 0.0);
  vec2 nrm = vec2(-fwd.y, fwd.x);
  float range = iTag.y > 0.0 ? uSoft * 3.2 : 0.0;
  float margin = (uBroad > 0.5 ? range : max(max(iPow.z, iPow.w) * 20.0, range)) + 2.0;
  if (uBroad > 0.5 && iTag.y <= 0.0) margin = 0.0;
  vec2 pos = a + fwd * mix(-margin, segLen + margin, position.x * 0.5 + 0.5) + nrm * position.y * margin;
  gl_Position = vec4(pos.x / uScreen.x * 2.0 - 1.0, 1.0 - pos.y / uScreen.y * 2.0, 0.0, 1.0);
  fPos = pos;
  fSpan = iSpan;
  fPow = iPow;
  fTag = vec4(iTag.xy, 0.0, 0.0);
}`;
const FS_GLOW = `
precision highp float;
uniform float uSoft;
uniform float uBroad;
in vec2 fPos;
flat in vec4 fSpan;
flat in vec4 fPow;
flat in vec4 fTag;
out vec4 outColor;
void main() {
  vec2 p0 = fSpan.xy;
  vec2 seg = fSpan.zw - p0;
  vec2 delta = fPos - p0;
  float kc = clamp(dot(delta, seg) / max(dot(seg, seg), 1e-6), 0.0, 1.0);
  float dist = length(delta - seg * kc);
  float wd = mix(fPow.z, fPow.w, kc);
  float en = mix(fPow.x, fPow.y, kc);
  float flare = exp(-dist * dist / (2.0 * uSoft * uSoft)) * smoothstep(uSoft * 3.2, uSoft * 1.9, dist) * fTag.y * en;
  float mist = exp(-dist / (wd * 4.5)) * smoothstep(wd * 20.0, wd * 12.0, dist) * 0.6 * fTag.x * en;
  outColor = uBroad > 0.5 ? vec4(flare, 0.0, 0.0, 0.0) : vec4(mist, flare, 0.0, 0.0);
}`;
const VS_FULL = `
out vec2 fUv;
void main() {
  fUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
const FS_BLUR = `
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uTexel;
in vec2 fUv;
out vec4 outColor;
void main() {
  vec4 acc = texture(uSrc, fUv) * 0.2270270270;
  acc += (texture(uSrc, fUv + uTexel * 1.3846153846) + texture(uSrc, fUv - uTexel * 1.3846153846)) * 0.3162162162;
  acc += (texture(uSrc, fUv + uTexel * 3.2307692308) + texture(uSrc, fUv - uTexel * 3.2307692308)) * 0.0702702703;
  outColor = acc;
}`;
const FS_COMP = `
precision highp float;
uniform sampler2D uBolt;
uniform sampler2D uAura;
uniform sampler2D uFar;
uniform vec3 uInner;
uniform vec3 uTint;
uniform vec3 uOuter;
uniform vec3 uShade;
uniform float uAuraMix;
uniform float uExposure;
uniform float uBlend;
in vec2 fUv;
out vec4 outColor;
void main() {
  vec4 beam = texture(uBolt, fUv);
  vec2 auraRG = texture(uAura, fUv).rg;
  float far = texture(uFar, fUv).r;
  float mass = beam.r + beam.g;
  float mist = auraRG.r * uAuraMix;
  float flare = (auraRG.g * 0.34 + far * 0.17) * uAuraMix;
  float dither = (fract(fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) * 52.9829189) - 0.5) * (1.0 / 255.0);
  if (uBlend < 0.5) {
    vec3 rgb = uInner * mass + uTint * beam.b + uOuter * (mist + flare);
    float power = mass + beam.b + mist + flare;
    float alpha = 1.0 - exp(-power * uExposure);
    vec3 col = 1.0 - exp(-rgb * uExposure);
    alpha = clamp(alpha + dither, 0.0, 1.0);
    outColor = vec4(clamp(col + dither, 0.0, alpha), alpha);
  } else {
    float film = (mist + flare) * 0.3;
    vec3 hue = (uInner * mass + uTint * beam.b + uOuter * film) / max(mass + beam.b + film, 1e-4);
    hue = mix(hue, uShade, clamp(beam.a, 0.0, 1.0) * 0.55);
    float power = beam.a * 0.9 + (mass + beam.b) * 0.4 + film;
    float alpha = clamp(1.0 - exp(-power * uExposure) + dither, 0.0, 1.0);
    outColor = vec4(hue * alpha, alpha);
  }
}`;

const colorCache = new Map();
function parseColor(str) {
  const t = str.trim(), hit = colorCache.get(t);
  if (hit) return hit;
  let out = [0, 0, 0, 0];
  const r = t.replace('#', '');
  if (/^(?:[0-9a-f]{3}){1,2}$/i.test(r)) {
    const e = r.length === 3 ? r.replace(/./g, c => c + c) : r;
    out = [parseInt(e.slice(0, 2), 16) / 255, parseInt(e.slice(2, 4), 16) / 255, parseInt(e.slice(4, 6), 16) / 255, 1];
  } else {
    const c = mk('canvas'); c.width = c.height = 1;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = 'rgba(0, 0, 0, 0)'; x.fillStyle = t; x.fillRect(0, 0, 1, 1);
    const d = x.getImageData(0, 0, 1, 1).data, a = d[3] / 255;
    if (a > 0) out = [d[0] / 255 / a, d[1] / 255 / a, d[2] / 255 / a, a];
  }
  colorCache.set(t, out);
  return out;
}

function lightningTrail(getColor) {
  const OPT = { aura: 1, curve: 10, forks: 0.5, jitter: 1.5, lag: 0.03, power: 1, rate: 1, res: 2, shimmer: 0.5, sparks: 0.5, tail: 0.55, threads: 3, width: 1.5 };
  const reduced = REDUCED, STEP = 1 / 240, MAX = 12288;

  const root = mk('div');
  root.style.cssText = 'pointer-events:none;position:fixed;inset:0;z-index:9999;overflow:hidden';
  const canvas = mk('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
  root.append(canvas);
  document.body.append(root);
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) { root.remove(); return () => {}; }
  const floatRT = !!gl.getExtension('EXT_color_buffer_float');

  const VPRE = '#version 300 es\nprecision highp float;\nprecision highp int;\nin vec3 position;\nin vec2 uv;\n';
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VPRE + vs], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp sampler2D;\n' + fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  const buffer = (target, data, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, usage); return b; };
  const posBuf = buffer(gl.ARRAY_BUFFER, new Float32Array([-1, 1, 0, 1, 1, 0, -1, -1, 0, 1, -1, 0]));
  const uvBuf = buffer(gl.ARRAY_BUFFER, new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]));
  const idxBuf = buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 2, 1, 2, 3, 1]));
  const vao = (P, inst) => {
    const v = gl.createVertexArray();
    gl.bindVertexArray(v);
    const attr = (name, b, size, div) => {
      const loc = gl.getAttribLocation(P.p, name);
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(loc, div);
    };
    attr('position', posBuf, 3, 0);
    attr('uv', uvBuf, 2, 0);
    const bufs = inst.map(([name, arr]) => { const b = buffer(gl.ARRAY_BUFFER, arr.byteLength, gl.DYNAMIC_DRAW); attr(name, b, 4, 1); return [b, arr]; });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bindVertexArray(null);
    return { v, bufs };
  };
  const upload = (bufs, count) => { for (const [b, arr] of bufs) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr, 0, 4 * count); } };
  const makeRT = (w, h) => {
    w = Math.max(1, w); h = Math.max(1, h);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, floatRT ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, floatRT ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex, fb, w, h };
  };
  const freeRT = r => { if (r) { gl.deleteTexture(r.tex); gl.deleteFramebuffer(r.fb); } };
  const bindTarget = rt => { gl.bindFramebuffer(gl.FRAMEBUFFER, rt ? rt.fb : null); gl.viewport(0, 0, rt ? rt.w : canvas.width, rt ? rt.h : canvas.height); };
  const clear = () => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
  const bindTex = (unit, rt, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, rt.tex); gl.uniform1i(loc, unit); };

  const lSeg = new Float32Array(4 * MAX), lTrack = new Float32Array(4 * MAX), lLevel = new Float32Array(4 * MAX), lMeta = new Float32Array(4 * MAX);
  const gSeg = new Float32Array(4 * MAX), gLevel = new Float32Array(4 * MAX), gMeta = new Float32Array(4 * MAX);
  let P_LINE, P_GLOW, P_BLUR, P_COMP;
  try {
    P_LINE = prog(VS_LINE, FS_LINE); P_GLOW = prog(VS_GLOW, FS_GLOW); P_BLUR = prog(VS_FULL, FS_BLUR); P_COMP = prog(VS_FULL, FS_COMP);
  } catch { root.remove(); return () => {}; }
  const V_LINE = vao(P_LINE, [['iSpan', lSeg], ['iRail', lTrack], ['iPow', lLevel], ['iTag', lMeta]]);
  const V_GLOW = vao(P_GLOW, [['iSpan', gSeg], ['iPow', gLevel], ['iTag', gMeta]]);
  const V_BLUR = vao(P_BLUR, []), V_COMP = vao(P_COMP, []);

  let rtLine = null, rtGlow = null, rtWide = null, rtTmp = null;
  let W = 0, H = 0, pr = 1, sizeKey = '', raf = 0, lastT = 0, dead = false;
  let simT = 0, noiseT = 0, lineN = 0, glowN = 0, pathLen = 0, idle = 0, flash = 0, seed = 1, n = 0;
  let minX = 0, minY = 0, maxX = 0, maxY = 0;
  const trail = [], branches = [], charges = [], bursts = [];
  const F64 = () => new Float64Array(2048);
  const sx = F64(), sy = F64(), nx = F64(), ny = F64(), sd = F64(), su = F64(), se = F64(), sg = F64(), hx = F64(), hy = F64();
  const fol = { gain: 0, pace: 0, ready: false, vx: 0, vy: 0, x: 0, y: 0 };
  const ptr = { fresh: true, inside: false, leftAt: 0, seen: false, x: 0, y: 0 };
  const nextSeed = () => (seed = 48271 * seed % 0x7fffffff) % 997;

  const resize = () => {
    const r = root.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    const p = Math.max(0.5, Math.min(devicePixelRatio || 1, Math.max(OPT.res, 0.5), Math.sqrt(45e5 / (w * h))));
    const key = `${w}x${h}@${p.toFixed(3)}`;
    if (key === sizeKey) return false;
    sizeKey = key; W = w; H = h; pr = p;
    canvas.width = Math.floor(W * pr); canvas.height = Math.floor(H * pr);
    [rtLine, rtGlow, rtWide, rtTmp].forEach(freeRT);
    rtLine = makeRT(Math.round(W * pr), Math.round(H * pr));
    rtGlow = makeRT(Math.ceil(0.5 * W), Math.ceil(0.5 * H));
    rtWide = makeRT(Math.ceil(0.125 * W), Math.ceil(0.125 * H));
    rtTmp = makeRT(rtGlow.w, rtGlow.h);
    return true;
  };
  const grow = (x1, y1, x2, y2) => { minX = Math.min(minX, x1, x2); minY = Math.min(minY, y1, y2); maxX = Math.max(maxX, x1, x2); maxY = Math.max(maxY, y1, y2); };
  const pushLine = (x1, y1, x2, y2, u0, u1, a0, a1, e0, e1, w0, w1, group, sd_) => {
    if (lineN >= MAX || e0 <= 0.004 && e1 <= 0.004) return;
    const k = 4 * lineN;
    lSeg[k] = x1; lSeg[k + 1] = y1; lSeg[k + 2] = x2; lSeg[k + 3] = y2;
    lTrack[k] = u0; lTrack[k + 1] = u1; lTrack[k + 2] = a0; lTrack[k + 3] = a1;
    lLevel[k] = e0; lLevel[k + 1] = e1; lLevel[k + 2] = Math.max(w0, 0.2); lLevel[k + 3] = Math.max(w1, 0.2);
    lMeta[k] = group; lMeta[k + 1] = sd_; lMeta[k + 2] = 0; lMeta[k + 3] = 0;
    lineN++; grow(x1, y1, x2, y2);
  };
  const pushGlow = (x1, y1, x2, y2, e0, e1, w0, w1, haze, bloom) => {
    if (glowN >= MAX || e0 <= 0.004 && e1 <= 0.004) return;
    const k = 4 * glowN;
    gSeg[k] = x1; gSeg[k + 1] = y1; gSeg[k + 2] = x2; gSeg[k + 3] = y2;
    gLevel[k] = e0; gLevel[k + 1] = e1; gLevel[k + 2] = Math.max(w0, 0.2); gLevel[k + 3] = Math.max(w1, 0.2);
    gMeta[k] = haze; gMeta[k + 1] = bloom; gMeta[k + 2] = 0; gMeta[k + 3] = 0;
    glowN++; grow(x1, y1, x2, y2);
  };
  const bolt = (x1, y1, x2, y2, bow, bs, energy, width, group, haze, bloom, taper, time) => {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 2 || energy < 0.01) return;
    const px = -dy / len, py = dx / len, steps = Math.max(4, Math.min(48, Math.ceil(len / 3)));
    const amp = 0.3 * clamp(OPT.curve, 0, 60) + 0.05 * len, crk = 2.2 * clamp(OPT.jitter, 0, 3) * 0.8, scale = Math.max(0.3 * len, 14), u0 = bs % 97 * 41;
    let ax = x1, ay = y1, au = u0, aa = 0, ae = energy, aw = width, bx = x1, by = y1, be = energy;
    for (let i = 1; i <= steps; i++) {
      const f = i / steps, d = f * len, ramp = smooth(d / 12), arc = bow * Math.sin(Math.PI * f);
      const off = arc + (gnoise(d / scale + 3.1 * bs, 1.4 * time + bs) + 0.4 * gnoise(d / (0.42 * scale) + 5.3 * bs + 19, 2.5 * time - bs)) * amp * ramp;
      const cx = x1 + dx * f + px * off, cy = y1 + dy * f + py * off, ce = energy * (1 - taper * f), cw = width * (1 - 0.35 * f), ca = crk * ramp, cu = u0 + d;
      pushLine(ax, ay, cx, cy, au, cu, aa, ca, ae, ce, aw, cw, group, bs);
      if (haze > 0) pushGlow(ax, ay, cx, cy, ae, ce, aw, cw, haze, 0);
      if (bloom > 0 && (i % 3 === 0 || i === steps)) {
        const qx = x1 + dx * f + px * arc, qy = y1 + dy * f + py * arc;
        pushGlow(bx, by, qx, qy, be, ce, width, width, 0, bloom);
        bx = qx; by = qy; be = ce;
      }
      ax = cx; ay = cy; au = cu; aa = ca; ae = ce; aw = cw;
    }
  };
  const addPoint = (x, y, speed, t) => {
    const l = trail[trail.length - 1];
    if (l && Math.hypot(x - l.x, y - l.y) < 0.75) return;
    if (l) pathLen += Math.hypot(x - l.x, y - l.y);
    trail.push({ speed, t, x, y });
  };
  const resetFollower = (x, y) => { Object.assign(fol, { x, y, vx: 0, vy: 0, pace: 0, ready: true }); trail.length = 0; };
  const stepFollower = (tx, ty, dt) => {
    const k = 2 / clamp(OPT.lag, 0.005, 0.4);
    let done = 0;
    while (dt - done > 1e-6) {
      const h = Math.min(STEP, dt - done);
      done += h;
      fol.vx += (k * k * (tx - fol.x) - 2 * k * fol.vx) * h;
      fol.vy += (k * k * (ty - fol.y) - 2 * k * fol.vy) * h;
      fol.x += fol.vx * h; fol.y += fol.vy * h;
      fol.pace += (Math.hypot(fol.vx, fol.vy) - fol.pace) * (1 - Math.exp(-h / 0.09));
      addPoint(fol.x, fol.y, fol.pace, simT - dt + done);
    }
  };

  const sample = (life, gain) => {
    n = 0;
    if (trail.length < 2 || gain <= 0.001) return;
    const fade = t => 1 - smooth(((simT - t) / life - 0.2) / 0.8);
    const head = trail[trail.length - 1];
    sx[0] = head.x; sy[0] = head.y; sd[0] = 0; su[0] = pathLen;
    se[0] = gain * fade(head.t) * (0.72 + 0.28 * smooth(head.speed / 900));
    n = 1;
    let next = pathLen % 3, walked = 0;
    if (next < 0.5) next += 3;
    for (let k = trail.length - 1; k > 0 && n < 2048; k--) {
      const a = trail[k], b = trail[k - 1], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
      if (len < 1e-6) continue;
      while (next <= walked + len && n < 2048) {
        const f = (next - walked) / len, sp = a.speed + (b.speed - a.speed) * f;
        sx[n] = a.x + dx * f; sy[n] = a.y + dy * f; sd[n] = next; su[n] = pathLen - next;
        se[n] = fade(a.t + (b.t - a.t) * f) * (0.72 + 0.28 * smooth(sp / 900)) * gain;
        n++; next += 3;
      }
      walked += len;
    }
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = sx[b] - sx[a], dy = sy[b] - sy[a], l = Math.hypot(dx, dy) || 1;
      nx[i] = -dy / l; ny[i] = dx / l;
    }
    const k1 = Math.exp(-3 / 18), k2 = Math.exp(-0.075);
    for (let i = 1; i < n; i++) se[i] += (se[i - 1] - se[i]) * k1;
    for (let i = n - 2; i >= 0; i--) se[i] += (se[i + 1] - se[i]) * k1;
    const tail = smooth(sd[n - 1] / 90);
    for (let i = 0; i < n; i++) sg[i] = se[i];
    for (let i = 1; i < n; i++) sg[i] += (sg[i - 1] - sg[i]) * k2;
    for (let i = n - 2; i >= 0; i--) sg[i] += (sg[i + 1] - sg[i]) * k2;
    for (let i = 0; i < n; i++) sg[i] *= tail;
  };

  const build = dt => {
    lineN = 0; glowN = 0; minX = minY = Infinity; maxX = maxY = -Infinity;
    const life = clamp(OPT.tail, 0.05, 3);
    while (trail.length && simT - trail[0].t > life) trail.shift();
    const th = clamp(OPT.width, 0.3, 8), bend = clamp(OPT.curve, 0, 60), crackle = clamp(OPT.jitter, 0, 3);
    const flick = reduced ? 0 : clamp(OPT.shimmer, 0, 1), time = noiseT, wrap = 8192 * Math.floor(pathLen / 8192), gain = fol.gain;
    sample(life, gain);

    const strands = Math.round(clamp(OPT.threads, 1, 4));
    for (let s = 0; s < strands && n > 1; s++) {
      const main = s === 0, wob = main ? 0.7 : 0.6 + 0.2 * s, st = time * (1 + 0.19 * s), ss = 7 * s + 3;
      const flk = 1 - 0.3 * flick * (0.5 + 0.5 * gnoise(15 * st, 2.3 * s + 50)), crk = 2.2 * crackle * wob;
      let px = 0, py = 0, pu = 0, pa = 0, pe = 0, pw = 0;
      for (let i = 0; i < n; i++) {
        const u = su[i], ramp = smooth(sd[i] / 20);
        const off = (gnoise(u / 140 + 13.1 * ss, 0.73 * st + 5.7 * ss) * bend + gnoise(u / 46 + 7.3 * ss + 31.7, 2.1 * st - 2.9 * ss) * bend * 0.4) * wob * ramp;
        const x = sx[i] + nx[i] * off, y = sy[i] + ny[i] * off;
        const pulse = clamp(0.5 + 0.5 * gnoise(u / 64 + 5.1 * s, 2.25 * st + 3.3 * s), 0, 1);
        const vis = main ? 1 : 0.3 + 0.45 * smoothRange(-0.35, 0.28, gnoise(u / 110 + 3.7 * s + 90, 0.53 * st + s));
        const e = se[i] * vis * flk * (0.7 + 0.6 * pulse), w = th * (main ? 1 : 0.5) * (0.5 + pulse), a = crk * ramp;
        if (main) { hx[i] = x; hy[i] = y; }
        if (i > 0) {
          pushLine(px, py, x, y, pu - wrap, u - wrap, pa, a, pe, e, pw, w, main ? 0 : 1, ss);
          pushGlow(px, py, x, y, pe, e, pw, w, main ? 1 : 0.55, 0);
        }
        px = x; py = y; pu = u; pa = a; pe = e; pw = w;
      }
    }
    for (let i = 0; i < n - 1; i += 3) { const j = Math.min(i + 3, n - 1); pushGlow(sx[i], sy[i], sx[j], sy[j], sg[i], sg[j], th, th, 0, 1); }

    const bp = clamp(OPT.forks, 0, 1);
    if (n > 16 && bp > 0 && !reduced && Math.random() < dt * bp * 8) {
      const i = 6 + Math.floor(Math.random() * (n - 8));
      if (se[i] > 0.2) {
        branches.push({ t0: simT, arc: (Math.random() - 0.5) * 14, ttl: 0.16 + 0.26 * Math.random(), len: 16 + 34 * Math.random(), key: nextSeed(), rot: (Math.random() < 0.5 ? -1 : 1) * (0.45 + 0.6 * Math.random()), at: su[i] });
        if (branches.length > 10) branches.shift();
      }
    }
    for (let k = branches.length - 1; k >= 0; k--) {
      const b = branches[k], age = simT - b.t0, i = n > 2 ? 1 + Math.round((su[1] - b.at) / 3) : -1;
      if (age > b.ttl || i < 1 || i >= n - 1) { branches.splice(k, 1); continue; }
      const ox = hx[i], oy = hy[i], tx = hx[i + 1] - hx[i - 1], ty = hy[i + 1] - hy[i - 1], tl = Math.hypot(tx, ty) || 1;
      const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = tx / tl * c - ty / tl * s, dy = tx / tl * s + ty / tl * c;
      const fade = Math.pow(Math.sin(Math.PI * (age / b.ttl)), 0.7), reach = b.len * (0.6 + 0.4 * Math.min(se[i], 1));
      bolt(ox, oy, ox + dx * reach, oy + dy * reach, b.arc, b.key, fade * se[i] * 0.85, 0.7 * th, 2, 0.5, 0, 0.8, time);
    }

    const ch = clamp(OPT.sparks, 0, 1);
    if (ch > 0 && fol.ready && gain > 0.3 && !reduced && Math.random() < dt * ch * 9 * (0.35 + 0.65 * (1 - smooth(Math.hypot(fol.vx, fol.vy) / 500)))) {
      charges.push({ dir: Math.random() * TAU, t0: simT, arc: (Math.random() - 0.5) * 10, ttl: 0.12 + 0.18 * Math.random(), len: (9 + 16 * Math.random()) * (0.6 + 0.7 * ch), key: nextSeed() });
      if (charges.length > 8) charges.shift();
    }
    for (let k = charges.length - 1; k >= 0; k--) {
      const c = charges[k], age = simT - c.t0;
      if (age > c.ttl || !fol.ready) { charges.splice(k, 1); continue; }
      const f = Math.pow(Math.sin(Math.PI * (age / c.ttl)), 0.8);
      bolt(fol.x, fol.y, fol.x + Math.cos(c.dir) * c.len, fol.y + Math.sin(c.dir) * c.len, c.arc, c.key, f * ch * gain, 0.65 * th, 2, 0.45, 0, 0.85, time);
    }

    flash = 0;
    for (let k = bursts.length - 1; k >= 0; k--) {
      const b = bursts[k], age = simT - b.t0;
      if (age > 0.9) { bursts.splice(k, 1); continue; }
      const f = smooth(age / 0.03) * Math.exp(-age / 0.22), grow_ = 1 - Math.exp(-age / 0.05);
      flash = Math.max(flash, f);
      for (let j = 0; j < b.rays; j++) {
        const a = 31 * b.key + 7 * j, ang = j / b.rays * TAU + 0.6 * gnoise(0.37 * a, 0.5);
        const r = b.len * (0.6 + 0.4 * (0.5 + 0.5 * gnoise(0.61 * a, 1.5))) * grow_;
        const ex = b.x + Math.cos(ang) * r, ey = b.y + Math.sin(ang) * r, bow = gnoise(0.83 * a, 2.5) * r * 0.22;
        bolt(b.x, b.y, ex, ey, bow, a % 997, f, 1.05 * th, 0, 1, 1, 0.7, time);
        if (j % 2 === 0 && r > 30) {
          const t = 0.45 + 0.2 * (0.5 + 0.5 * gnoise(0.29 * a, 3.5)), o = bow * Math.sin(Math.PI * t);
          const fx = b.x + (ex - b.x) * t - (ey - b.y) / r * o, fy = b.y + (ey - b.y) * t + (ex - b.x) / r * o;
          const pa = ang + (j % 4 === 0 ? 0.75 : -0.75), pl = 0.35 * r;
          bolt(fx, fy, fx + Math.cos(pa) * pl, fy + Math.sin(pa) * pl, 0.3 * bow, (a + 5) % 997, 0.8 * f, 0.7 * th, 2, 0.5, 0, 0.85, time);
        }
      }
    }
  };

  const tint = (c, w, m = 1) => [(c[0] + (1 - c[0]) * w) * m, (c[1] + (1 - c[1]) * w) * m, (c[2] + (1 - c[2]) * w) * m];
  const glowPass = (sigma, wide) => {
    gl.useProgram(P_GLOW.p);
    gl.uniform2f(P_GLOW.u.uScreen, W, H); gl.uniform1f(P_GLOW.u.uSoft, sigma); gl.uniform1f(P_GLOW.u.uBroad, wide);
    gl.bindVertexArray(V_GLOW.v);
    gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, glowN);
  };
  const blur = (src, dst, x, y) => {
    bindTarget(dst);
    gl.useProgram(P_BLUR.p);
    bindTex(0, src, P_BLUR.u.uSrc);
    gl.uniform2f(P_BLUR.u.uTexel, x, y);
    gl.bindVertexArray(V_BLUR.v);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  };
  const draw = () => {
    if (!rtLine) return;
    const isGlow = true;
    canvas.style.mixBlendMode = isGlow ? 'screen' : 'normal';
    const s = parseColor(getColor() || '#7B5CFF');
    const core = tint(s, isGlow ? 0.6 : 0), accent = tint(s, isGlow ? 0.4 : 0), halo = tint(s, isGlow ? 0 : 0.45), deep = tint(s, 0, 0.72);
    const fl = 1 + 0.42 * clamp(reduced ? 0 : OPT.shimmer, 0, 1) * gnoise(5.25 * noiseT, 7.5);
    if (lineN) upload(V_LINE.bufs, lineN);
    if (glowN) upload(V_GLOW.bufs, glowN);

    gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
    bindTarget(rtLine); clear();
    if (lineN) {
      gl.useProgram(P_LINE.p);
      gl.uniform2f(P_LINE.u.uScreen, W, H); gl.uniform1f(P_LINE.u.uClock, noiseT % 4096);
      gl.bindVertexArray(V_LINE.v);
      gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, lineN);
    }
    bindTarget(rtGlow); clear();
    if (glowN) {
      glowPass(16, 0);
      gl.disable(gl.BLEND);
      blur(rtGlow, rtTmp, 1 / rtGlow.w, 0);
      blur(rtTmp, rtGlow, 0, 1 / rtGlow.h);
      gl.enable(gl.BLEND);
    }
    bindTarget(rtWide); clear();
    if (glowN) glowPass(44, 1);
    gl.disable(gl.BLEND);

    bindTarget(null); clear();
    if (lineN + glowN === 0) return;
    const x0 = clamp(Math.floor(minX - 164.8), 0, W), y0 = clamp(Math.floor(minY - 164.8), 0, H);
    const x1 = clamp(Math.ceil(maxX + 164.8), 0, W), y1 = clamp(Math.ceil(maxY + 164.8), 0, H);
    if (x1 <= x0 || y1 <= y0) return;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(Math.round(x0 * pr), Math.round((H - y1) * pr), Math.round((x1 - x0) * pr), Math.round((y1 - y0) * pr));
    const u = P_COMP.u;
    gl.useProgram(P_COMP.p);
    bindTex(0, rtLine, u.uBolt); bindTex(1, rtGlow, u.uAura); bindTex(2, rtWide, u.uFar);
    gl.uniform3fv(u.uInner, core); gl.uniform3fv(u.uTint, accent); gl.uniform3fv(u.uOuter, halo); gl.uniform3fv(u.uShade, deep);
    gl.uniform1f(u.uAuraMix, clamp(OPT.aura, 0, 2) * (isGlow ? 1 : 0.5));
    gl.uniform1f(u.uExposure, 1.4 * clamp(OPT.power, 0, 3) * fl * (1 + 0.3 * flash));
    gl.uniform1f(u.uBlend, isGlow ? 0 : 1);
    gl.bindVertexArray(V_COMP.v);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.SCISSOR_TEST);
  };

  const kick = () => { if (!dead && !raf) raf = requestAnimationFrame(frame); };
  function frame(t) {
    raf = 0;
    if (dead) return;
    const dt = lastT ? clamp((t - lastT) / 1000, 0, 1 / 15) : 1 / 60;
    lastT = t;
    simT += dt;
    noiseT += dt * clamp(OPT.rate, 0, 5) * (reduced ? 0.15 : 1);
    if (ptr.inside) { fol.gain = 1; if (!fol.ready) resetFollower(ptr.x, ptr.y); stepFollower(ptr.x, ptr.y, dt); }
    else { fol.ready = false; fol.gain = Math.max(0, fol.gain - dt / 0.2); }
    build(dt);
    draw();
    idle = lineN > 0 ? 0 : idle + dt;
    const active = ptr.inside && Math.hypot(fol.vx, fol.vy) > 0.5 || lineN > 0 || bursts.length > 0 || trail.length > 1;
    if (active || idle < 0.2) kick();
  }

  const leave = () => { if (ptr.inside) { ptr.inside = false; ptr.fresh = true; ptr.leftAt = performance.now(); fol.ready = false; kick(); } };
  const point = (cx, cy) => {
    const r = root.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
    if (!(x >= 0 && y >= 0 && x <= r.width && y <= r.height)) { leave(); return; }
    const jump = Math.hypot(x - ptr.x, y - ptr.y) > Math.max(240, 0.35 * Math.min(r.width, r.height));
    if (!ptr.inside || ptr.fresh || jump) { ptr.inside = true; ptr.seen = true; ptr.fresh = false; resetFollower(x, y); }
    ptr.x = x; ptr.y = y;
    kick();
  };
  const onMove = e => { if (e.pointerType !== 'touch') point(e.clientX, e.clientY); };
  const onDown = e => {
    if (reduced || e.button > 0) return;
    const r = root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) return;
    bursts.push({ t0: simT, rays: 6 + Math.floor(3 * Math.random()), len: 85 + 45 * Math.random(), key: nextSeed(), x, y });
    if (bursts.length > 5) bursts.shift();
    kick();
  };
  const onTouchStart = e => { const t = e.touches[0]; if (t) { ptr.fresh = true; point(t.clientX, t.clientY); } };
  const onTouchMove = e => { const t = e.touches[0]; if (t) point(t.clientX, t.clientY); };
  const events = [['pointermove', onMove], ['pointerdown', onDown], ['touchstart', onTouchStart], ['touchmove', onTouchMove], ['touchend', leave], ['touchcancel', leave], ['blur', leave]];
  events.forEach(([k, f]) => addEventListener(k, f, { passive: true }));
  document.documentElement.addEventListener('mouseleave', leave);
  const ro = new ResizeObserver(() => { if (resize()) { lastT = 0; kick(); } });
  ro.observe(root);
  resize();
  kick();

  return () => {
    dead = true;
    if (raf) cancelAnimationFrame(raf);
    events.forEach(([k, f]) => removeEventListener(k, f));
    document.documentElement.removeEventListener('mouseleave', leave);
    ro.disconnect();
    [rtLine, rtGlow, rtWide, rtTmp].forEach(freeRT);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    root.remove();
  };
}

function electricBorder(getTargets, getColor, chaos = 0.12, speed = 1) {
  const items = new Map();
  const lite = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 768;
  const octaves = lite ? 5 : 6, sample = lite ? 6 : 3, frameGap = lite ? 32 : 15;
  const hash = x => 43758.5453 * Math.sin(12.9898 * x) % 1;
  const noise = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const a = hash(ix + 57 * iy), b = hash(ix + 1 + 57 * iy), c = hash(ix + (iy + 1) * 57), d = hash(ix + 1 + (iy + 1) * 57);
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
  };
  const fbm = (x, time, sd) => {
    let o = 0, a = chaos, f = 10;
    for (let i = 1; i < octaves; i++) { a *= 0.7; f *= 1.6; o += a * noise(f * x + 100 * sd, time * f * 0.3); }
    return o;
  };
  const arcPt = (cx, cy, r, start, sweep, p) => { const a = start + p * sweep; return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }; };
  const roundRectPt = (p, l, t, w, h, r) => {
    const sw = w - 2 * r, sh = h - 2 * r, q = Math.PI * r / 2, o = p * (2 * sw + 2 * sh + 4 * q);
    let u = 0;
    if (o <= sw) return { x: l + r + o, y: t };
    if (o <= (u += sw) + q) return arcPt(l + w - r, t + r, r, -Math.PI / 2, Math.PI / 2, (o - u) / q);
    if (o <= (u += q) + sh) return { x: l + w, y: t + r + (o - u) };
    if (o <= (u += sh) + q) return arcPt(l + w - r, t + h - r, r, 0, Math.PI / 2, (o - u) / q);
    if (o <= (u += q) + sw) return { x: l + w - r - (o - u), y: t + h };
    if (o <= (u += sw) + q) return arcPt(l + r, t + h - r, r, Math.PI / 2, Math.PI / 2, (o - u) / q);
    if (o <= (u += q) + sh) return { x: l, y: t + h - r - (o - u) };
    return arcPt(l + r, t + r, r, Math.PI, Math.PI / 2, (o - (u += sh)) / q);
  };
  let time = 0, last = 0, raf = 0, drawn = 0;
  const frame = now => {
    time += (last ? (now - last) / 1000 : 0) * speed;
    last = now;
    const draw = now - drawn >= frameGap;
    if (draw) drawn = now;
    const d = Math.min(devicePixelRatio || 1, lite ? 1.5 : 2), color = getColor();
    const page = document.documentElement.clientWidth;
    const boxes = [];
    if (draw) items.forEach((it, t) => { if (t.isConnected && t.offsetWidth) boxes.push({ t, it, rect: t.getBoundingClientRect() }); });
    items.forEach((it, t) => {
      if (!t.isConnected) { it.cv.remove(); items.delete(t); return; }
      const w = t.offsetWidth, h = t.offsetHeight;
      if (!w || !h) { it.cv.style.display = 'none'; return; }
      const view = t.getBoundingClientRect();
      const offscreen = view.bottom < -80 || view.top > innerHeight + 80;
      const cs = getComputedStyle(t), [ox, oy] = cs.transformOrigin.split(' ').map(parseFloat), st = it.cv.style;
      st.display = '';
      st.left = (t.offsetLeft - 60) + 'px';
      st.top = (t.offsetTop - 60) + 'px';
      st.transform = cs.transform === 'none' ? '' : cs.transform;
      st.transformOrigin = `${ox + 60}px ${oy + 60}px`;
      st.translate = cs.translate;
      st.rotate = cs.rotate;
      st.scale = cs.scale;
      st.opacity = cs.opacity;
      if (w !== it.w || h !== it.h) {
        it.w = w; it.h = h;
        it.r = parseFloat(getComputedStyle(t).borderTopLeftRadius) || 0;
        const bw = Math.ceil((w + 120) / 64) * 64, bh = Math.ceil((h + 120) / 64) * 64;
        if (bw !== it.bw || bh !== it.bh) {
          it.bw = bw; it.bh = bh;
          it.cv.width = bw * d; it.cv.height = bh * d;
          it.cv.style.height = bh + 'px';
        }
      }
      const grow = Math.max(1, view.width / w);
      st.width = Math.max(0, Math.min(it.bw, (page - view.left - view.width / 2) / (grow * grow) + w / 2 + 57)) + 'px';
      if (offscreen || !draw || +cs.opacity === 0) return;
      const ctx = it.ctx, r = Math.min(it.r, Math.min(w, h) / 2), steps = Math.floor((2 * (w + h) + 2 * Math.PI * r) / sample);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, it.bw, it.bh);
      ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const p = i / steps, pt = roundRectPt(p, 60, 60, w, h, r);
        const x = pt.x + 60 * fbm(8 * p, time, 0), y = pt.y + 60 * fbm(8 * p, time, 1);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      const sx = view.width ? w / view.width : 1, sy = view.height ? h / view.height : 1;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      boxes.forEach((b) => {
        if (b.t !== t && (b.t.contains(t) || t.contains(b.t))) return;
        const own = b.t === t;
        const x = own ? 60 : 60 + (b.rect.left - view.left) * sx, y = own ? 60 : 60 + (b.rect.top - view.top) * sy;
        const bw = own ? w : b.rect.width * sx, bh = own ? h : b.rect.height * sy;
        if (x > it.bw || y > it.bh || x + bw < 0 || y + bh < 0) return;
        const br = Math.min(own ? r : b.it.r || 0, bw / 2, bh / 2);
        ctx.moveTo(x + bw, y);
        if (ctx.roundRect) ctx.roundRect(x, y, bw, bh, br); else ctx.rect(x, y, bw, bh);
      });
      ctx.fill();
      ctx.restore();
    });
    raf = items.size ? requestAnimationFrame(frame) : 0;
  };
  return (root = document) => {
    for (const t of getTargets(root)) {
      if (items.has(t) || !t.parentElement) continue;
      if (getComputedStyle(t.parentElement).position === 'static') t.parentElement.style.position = 'relative';
      const cv = mk('canvas', 'zyo_border_electric');
      cv.setAttribute('aria-hidden', 'true');
      cv.style.cssText = 'position:absolute;z-index:0;pointer-events:none;max-width:none;object-fit:cover;object-position:0 0;display:none';
      if (getComputedStyle(t).position === 'static') t.style.position = 'relative';
      if (getComputedStyle(t).zIndex === 'auto') t.style.zIndex = '1';
      t.before(cv);
      items.set(t, { cv, ctx: cv.getContext('2d'), w: 0, h: 0, r: 0 });
    }
    if (!raf && items.size) raf = requestAnimationFrame(frame);
  };
}

const EASE = { linear: 'linear', easeOut: 'cubic-bezier(0,0,.58,1)', easeInOut: 'cubic-bezier(.42,0,.58,1)' };
const TF = { x: v => `translateX(${v}px)`, y: v => `translateY(${v}px)`, scale: v => `scale(${v})`, scaleX: v => `scaleX(${v})`, skewY: v => `skewY(${v}deg)`, rotate: v => `rotate(${v}deg)` };
function motion(node, frames, { duration, delay = 0, times, ease = 'easeInOut', repeat = Infinity, repeatDelay = 0, reverse = false }) {
  const total = duration + repeatDelay;
  for (const [prop, vals] of Object.entries(frames)) {
    const off = times && times.length === vals.length ? times : vals.map((_, i) => i / (vals.length - 1));
    const css = TF[prop] ? 'transform' : prop;
    const kf = vals.map((v, i) => ({ offset: off[i] * duration / total, [css]: TF[prop] ? TF[prop](v) : v, easing: EASE[ease] }));
    if (repeatDelay) kf.push({ offset: 1, [css]: kf[kf.length - 1][css] });
    node.animate(kf, { duration: total * 1000, delay: delay * 1000, iterations: repeat === Infinity ? Infinity : repeat + 1,
      direction: reverse ? 'alternate' : 'normal', fill: 'both', composite: TF[prop] ? 'add' : 'replace' });
  }
}
const layer = (host, text, css) => { const s = mk('span', '', text); s.style.cssText = css; host.append(s); return s; };
const STAR_PATH = 'M9.82531 0.843845C10.0553 0.215178 10.9446 0.215178 11.1746 0.843845L11.8618 2.72026C12.4006 4.19229 12.3916 6.39157 13.5 7.5C14.6084 8.60843 16.8077 8.59935 18.2797 9.13822L20.1561 9.82534C20.7858 10.0553 20.7858 10.9447 20.1561 11.1747L18.2797 11.8618C16.8077 12.4007 14.6084 12.3916 13.5 13.5C12.3916 14.6084 12.4006 16.8077 11.8618 18.2798L11.1746 20.1562C10.9446 20.7858 10.0553 20.7858 9.82531 20.1562L9.13819 18.2798C8.59932 16.8077 8.60843 14.6084 7.5 13.5C6.39157 12.3916 4.19225 12.4007 2.72023 11.8618L0.843814 11.1747C0.215148 10.9447 0.215148 10.0553 0.843814 9.82534L2.72023 9.13822C4.19225 8.59935 6.39157 8.60843 7.5 7.5C8.60843 6.39157 8.59932 4.19229 9.13819 2.72026L9.82531 0.843845Z';

const NAME_FX = {
  lightning(host, text) {
    layer(host, text, 'position:relative;z-index:10');
    const img = new Image();
    img.src = './template/img/effect/lightning.gif';
    img.alt = '';
    img.style.cssText = 'position:absolute;inset:0;z-index:20;width:100%;height:100%;object-fit:cover;pointer-events:none';
    host.append(img);
  },
  glitch(host, text) {
    const main = layer(host, text, 'position:relative;z-index:20;display:inline-block');
    const green = layer(host, text, 'position:absolute;inset:0;color:#00e571;-webkit-text-fill-color:#00e571;filter:blur(.5px)');
    const purple = layer(host, text, 'position:absolute;inset:0;color:#8b00ff;-webkit-text-fill-color:#8b00ff');
    motion(main, { scaleX: [1, 2, 1], skewY: [0, -40, 0] }, { duration: 0.05, ease: 'linear', repeatDelay: 2 });
    motion(green, { opacity: [0.3, 0.9, 0.4, 0.8, 0.3], x: [-2, 4, -3, 1.5, -2], y: [-2, 4, -3, 1.5, -2] }, { duration: 0.5, ease: 'linear', reverse: true, times: [0, 0.2, 0.5, 0.8, 1] });
    motion(purple, { opacity: [0.4, 0.8, 0.3, 0.9, 0.4], x: [0, 1, -1.5, 1.5, -1, 0], y: [0, -1, 1.5, -0.5, 0] }, { duration: 0.8, ease: 'linear', reverse: true, times: [0, 0.3, 0.6, 0.8, 1] });
  },
  stars(host, text, color) {
    host.style.overflow = 'visible';
    layer(host, text, 'position:relative;z-index:10');
    const count = Math.max(3, Math.min(8, Math.ceil(text.length / 3)));
    const spawn = () => {
      const r = 18 * Math.random(), q = 100 * Math.random();
      const [left, top] = [[q, -10 + r], [100 - r + 10, q], [q, 100 - r + 10], [-10 + r, q]][Math.floor(4 * Math.random())];
      const size = 4 + 3.5 * Math.random(), rot = 60 + 80 * Math.random(), op = 0.55 + 0.35 * Math.random();
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      svg.setAttribute('viewBox', '0 0 21 21');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = `position:absolute;z-index:20;pointer-events:none;left:${left}%;top:${top}%;width:${size}px;height:${size}px;filter:drop-shadow(0 0 4px ${color}) drop-shadow(0 0 8px ${color})`;
      path.setAttribute('d', STAR_PATH);
      path.setAttribute('fill', color);
      svg.append(path);
      host.append(svg);
      motion(svg, { opacity: [0, op, 0], rotate: [rot, rot + 35, rot + 70], scale: [0.2, 0.85, 0.15] }, { delay: 0.35 * Math.random(), duration: 0.75 + 0.45 * Math.random(), ease: 'easeOut', repeat: 0 });
      return svg;
    };
    const stars = Array.from({ length: count }, spawn);
    const iv = setInterval(() => {
      if (!host.isConnected) { clearInterval(iv); return; }
      const i = Math.floor(Math.random() * stars.length);
      stars[i].remove();
      stars[i] = spawn();
    }, 900);
  },
  distort(host, text) {
    const id = 'zyo-sq-' + Math.random().toString(36).slice(2);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'pointer-events:none;position:absolute;width:0;height:0;overflow:hidden';
    const defs = document.createElementNS(ns, 'defs');
    for (let i = 0; i < 5; i++) {
      const filter = document.createElementNS(ns, 'filter');
      const turb = document.createElementNS(ns, 'feTurbulence');
      const disp = document.createElementNS(ns, 'feDisplacementMap');
      filter.id = `${id}-${i}`;
      turb.setAttribute('baseFrequency', '0.02'); turb.setAttribute('numOctaves', '3'); turb.setAttribute('result', 'noise'); turb.setAttribute('seed', i);
      disp.setAttribute('in', 'SourceGraphic'); disp.setAttribute('in2', 'noise'); disp.setAttribute('scale', i % 2 ? 8 : 6);
      filter.append(turb, disp);
      defs.append(filter);
    }
    svg.append(defs);
    host.append(svg, text);
    const t0 = performance.now();
    const tick = t => {
      if (!host.isConnected) return;
      host.style.filter = `url(#${id}-${Math.floor((t - t0) / 80) % 5})`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  },
  fuzzy(host, text, color) {
    host.style.verticalAlign = 'baseline';
    host.style.lineHeight = '1';
    const ghost = layer(host, text, 'visibility:hidden;display:inline-block;white-space:nowrap');
    ghost.setAttribute('aria-hidden', 'true');
    const cv = mk('canvas');
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', text);
    cv.style.cssText = 'pointer-events:none;position:absolute;top:50%;left:50%;max-width:none;transform:translate(-50%,-50%)';
    host.append(cv);
    const ctx = cv.getContext('2d');
    const fontOf = cs => cs.font || [cs.fontStyle, cs.fontVariant, cs.fontWeight, cs.fontSize, cs.fontFamily].join(' ');
    const setup = () => {
      const cs = getComputedStyle(ghost), dpr = Math.min(devicePixelRatio || 1, 2), font = fontOf(cs), fs = parseFloat(cs.fontSize) || 30;
      const ls = parseFloat(cs.letterSpacing), spacing = Number.isFinite(ls) ? ls : 0;
      const m = mk('canvas').getContext('2d');
      m.font = font; m.textBaseline = 'alphabetic';
      const chars = [...text], met = m.measureText(text);
      let width = 0;
      if (spacing !== 0 && chars.length) { for (const c of chars) width += m.measureText(c).width + spacing; width -= spacing; }
      else width = (met.actualBoundingBoxLeft || 0) + (met.actualBoundingBoxRight || met.width);
      const left = met.actualBoundingBoxLeft || 0, asc = met.actualBoundingBoxAscent || fs, desc = met.actualBoundingBoxDescent || 0.2 * fs;
      const ow = Math.max(1, Math.ceil(width + 10)), oh = Math.max(1, Math.ceil(asc + desc + 2));
      const off = mk('canvas');
      off.width = Math.ceil(ow * dpr); off.height = Math.ceil(oh * dpr);
      const oc = off.getContext('2d');
      oc.setTransform(dpr, 0, 0, dpr, 0, 0); oc.font = font; oc.textAlign = 'left'; oc.textBaseline = 'alphabetic'; oc.fillStyle = color;
      if (spacing !== 0 && chars.length) { let x = 5; for (const c of chars) { oc.fillText(c, x, asc + 1); x += m.measureText(c).width + spacing; } }
      else oc.fillText(text, 5 - left, asc + 1);
      const w = Math.ceil(ow + 46), h = Math.ceil(oh + 12);
      cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr);
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      return { w, h, dpr, off, ow, oh };
    };
    let st = setup();
    document.fonts.load(fontOf(getComputedStyle(ghost)), text).catch(() => document.fonts.ready).then(() => { st = setup(); });
    const ro = new ResizeObserver(() => { st = setup(); });
    ro.observe(ghost);
    const loop = () => {
      if (!host.isConnected) { ro.disconnect(); return; }
      ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      ctx.clearRect(0, 0, st.w, st.h);
      ctx.imageSmoothingEnabled = false;
      for (let a = 0; a < st.oh; a++) {
        const dx = Math.floor((Math.random() - 0.5) * 6);
        ctx.drawImage(st.off, 0, a * st.dpr, st.off.width, st.dpr, 23 + dx, 6 + a, st.ow, 1);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },
};

const fxCoverUp = () => {
  const o = document.querySelector('.overlay_audio');
  return !!o && o.style.opacity !== '0' && getComputedStyle(o).display !== 'none';
};
const fxSeen = host => {
  if (fxCoverUp() || host.closest('[data-zyo-entrance-pending]')) return false;
  const reveal = host.closest('.reveal');
  if (reveal && !reveal.classList.contains('active')) return false;
  const r = host.getBoundingClientRect();
  return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
};
const fxReady = (host, cb) => {
  const go = () => setTimeout(cb, 250);
  if (fxSeen(host)) { go(); return; }
  const iv = setInterval(() => {
    if (!host.isConnected) { clearInterval(iv); return; }
    if (fxSeen(host)) { clearInterval(iv); go(); }
  }, 60);
};
const FX_BASE = document.currentScript?.src || location.href;
const techText = intro => (host, text, color) => {
  host.textContent = text;
  const cs = getComputedStyle(host);
  const fontSize = parseFloat(cs.fontSize) || 16;
  const glow = cs.textShadow && cs.textShadow !== 'none' ? cs.textShadow.split(/,(?![^(]*\))/).map(v => `drop-shadow(${v.trim()})`).join(' ') : 'none';
  host.style.color = 'transparent';
  host.style.textShadow = 'none';
  fxReady(host, () => {
    if (!host.isConnected) return;
    import(new URL('bg-effects/tech-text.js?v=20261211-tt1', FX_BASE).href).then(m => {
      if (!host.isConnected) return;
      const pad = Math.max(28, fontSize * 0.7);
      const { root } = m.mountComponent(m.default, host, {
        text,
        intro,
        introDuration: intro === 'type' ? clamp(text.length * 0.12, 0.9, 2) : 1.6,
        fontFamily: cs.fontFamily,
        fontWeight: cs.fontWeight,
        fontSize,
        letterSpacing: (parseFloat(cs.letterSpacing) || 0) / fontSize,
        color,
        accentColor: color,
        sweep: false,
      });
      root.setAttribute('aria-hidden', 'true');
      root.style.cssText = `position:absolute;left:${-pad}px;top:${-pad}px;width:calc(100% + ${pad * 2}px);height:calc(100% + ${pad * 2}px);touch-action:pan-y;user-select:none;filter:${glow}`;
      root.firstChild.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none;transform:none';
    }, () => { host.style.color = ''; host.style.textShadow = ''; });
  });
};
Object.assign(NAME_FX, {
  'pixel-type': techText('type'),
  'pixel-build': techText('assemble'),
  squiggly(host, text) {
    host.textContent = text;
    if (REDUCED) return;
    if (!document.getElementById('zyoSquiggle0')) {
      const box = mk('div');
      box.innerHTML = '<svg width="0" height="0" aria-hidden="true" style="position:absolute">' + [0, 1, 2, 3, 4].map(i =>
        `<filter id="zyoSquiggle${i}" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence baseFrequency="0.02" numOctaves="3" seed="${i}"/><feDisplacementMap in="SourceGraphic" scale="${i % 2 ? 7 : 5}"/></filter>`).join('') + '</svg>';
      document.body.append(box.firstChild);
    }
    host.animate([0, 1, 2, 3, 4, 0].map(i => ({ filter: `url(#zyoSquiggle${i})` })), { duration: 500, iterations: Infinity, easing: 'steps(1)' });
  },
  flicker(host, text) {
    host.textContent = text;
    if (REDUCED) return;
    host.animate([[0, 1], [.18, 1], [.19, .25], [.21, 1], [.23, .4], [.25, 1], [.62, 1], [.63, .15], [.66, .9], [.68, .3], [.72, 1], [1, 1]]
      .map(([offset, opacity]) => ({ offset, opacity })), { duration: 3600, iterations: Infinity });
  },
});

function nameEffect(el, kind) {
  const run = NAME_FX[kind];
  const text = el ? el.textContent.trim() : '';
  if (!run || !text) return;
  const color = getComputedStyle(el).color;
  const host = mk('span');
  host.style.cssText = 'position:relative;display:inline-block';
  el.textContent = '';
  el.append(host);
  run(host, text, color);
}

const HEART_PATH = 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';
const STAR5_PATH = 'M12 2l2.94 6.56 7.06.7-5.3 4.78 1.52 6.96L12 17.4 5.78 21l1.52-6.96L2 9.26l7.06-.7z';
const PETAL_PATH = 'M12 2C15.5 5.5 16.5 11 12 22C7.5 11 8.5 5.5 12 2Z';
const rand = (a, b) => a + Math.random() * (b - a);
let clickRoot = null, burstHost = null;

const clickLayer = () => {
  if (burstHost) return burstHost;
  if (!clickRoot || !clickRoot.isConnected) {
    clickRoot = mk('div');
    clickRoot.setAttribute('aria-hidden', 'true');
    clickRoot.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden';
    document.body.append(clickRoot);
  }
  return clickRoot;
};
const svgIcon = (path, size, color) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24');
  s.style.cssText = `display:block;width:${size}px;height:${size}px;filter:drop-shadow(0 0 5px color-mix(in oklab, ${color} 32%, transparent))`;
  p.setAttribute('d', path);
  p.setAttribute('fill', color);
  s.append(p);
  return s;
};
const particle = (x, y, child, css = '') => {
  const n = mk('div');
  n.style.cssText = `position:absolute;left:${x}px;top:${y}px;${css}`;
  if (child) n.append(child);
  clickLayer().append(n);
  return n;
};
const fly = (n, frames, opts) => n.animate(frames, { fill: 'forwards', ...opts }).finished.then(() => n.remove(), () => n.remove());

const drawBurst = (stage, now) => {
  const { canvas, ctx } = stage, w = canvas.clientWidth, h = canvas.clientHeight;
  const d = Math.max(1, devicePixelRatio || 1);
  if (canvas.width !== Math.floor(w * d) || canvas.height !== Math.floor(h * d)) {
    canvas.width = Math.floor(w * d);
    canvas.height = Math.floor(h * d);
  }
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.clearRect(0, 0, w, h);
  stage.items = stage.items.filter((s) => {
    const t = (now - s.start) / s.duration;
    if (t >= 1) return false;
    ctx.save();
    s.draw(ctx, Math.max(0, t));
    ctx.restore();
    return true;
  });
  stage.raf = stage.items.length ? requestAnimationFrame((next) => drawBurst(stage, next)) : 0;
  if (!stage.raf) ctx.clearRect(0, 0, w, h);
};
const canvasBurst = (items) => {
  const layer = clickLayer();
  let stage = layer.zyoBurst;
  if (!stage || !stage.canvas.isConnected) {
    const canvas = mk('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    layer.append(canvas);
    stage = layer.zyoBurst = { canvas, ctx: canvas.getContext('2d'), items: [], raf: 0 };
  }
  const start = performance.now();
  items.forEach((item) => { item.start = start; stage.items.push(item); });
  if (!stage.raf) stage.raf = requestAnimationFrame((now) => drawBurst(stage, now));
};
const shade = (color, k) => `rgb(${parseColor(color).slice(0, 3).map(v => Math.round((k < 0 ? v * (1 + k) : v + (1 - v) * k) * 255)).join(',')})`;
const jag = (a, b, sway, depth, pts) => {
  if (!depth) { pts.push(b); return; }
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, o = rand(-sway, sway);
  const m = [(a[0] + b[0]) / 2 - dy / len * o, (a[1] + b[1]) / 2 + dx / len * o];
  jag(a, m, sway / 2, depth - 1, pts);
  jag(m, b, sway / 2, depth - 1, pts);
};
const jagged = (a, b) => { const pts = [a]; jag(a, b, Math.hypot(b[0] - a[0], b[1] - a[1]) * .2, 4, pts); return pts; };

const CLICK_EFFECTS = {
  sparkle(x, y, color) {
    canvasBurst(Array.from({ length: 8 }, (_, i) => {
      const angle = TAU * i / 8;
      return {
        duration: 400,
        draw(ctx, t) {
          const e = 1 - (1 - t) * (1 - t), r = 16 * e, len = 9.5 * (1 - e);
          ctx.lineWidth = 2;
          ctx.strokeStyle = color;
          ctx.beginPath();
          ctx.moveTo(x + r * Math.cos(angle), y + r * Math.sin(angle));
          ctx.lineTo(x + (r + len) * Math.cos(angle), y + (r + len) * Math.sin(angle));
          ctx.stroke();
        },
      };
    }));
  },
  'heart-pop'(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 + rand(0, 16)) * Math.PI / 180, dist = rand(44, 84), rot = rand(-28, 28), sc = rand(0.72, 1.18);
      const n = particle(x, y, svgIcon(HEART_PATH, 16, color));
      fly(n, [
        { opacity: 0, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(0.2)` },
        { opacity: 1, offset: 0.2 },
        { opacity: 0, transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist}px)) rotate(${rot + 45}deg) scale(${sc})` },
      ], { duration: 820, easing: 'cubic-bezier(0.18, 0.95, 0.32, 1)' });
    }
  },
  'heart-crack'(x, y, color) {
    const seam = '50% -40%, 50% 0, 42% 22%, 57% 40%, 44% 58%, 55% 76%, 48% 100%, 48% 140%';
    const back = '48% 140%, 48% 100%, 55% 76%, 44% 58%, 57% 40%, 42% 22%, 50% 0, 50% -40%';
    [[`polygon(-40% -40%, ${seam}, -40% 140%)`, -1], [`polygon(${back}, 140% -40%, 140% 140%)`, 1]].forEach(([clip, dir]) => {
      const n = particle(x, y, svgIcon(HEART_PATH, 34, color), `clip-path:${clip};transform-origin:50% 80%`);
      fly(n, [
        { opacity: 0, transform: 'translate(-50%, -50%) scale(0.4)' },
        { opacity: 1, transform: 'translate(-50%, -50%) scale(1.12)', offset: 0.16 },
        { transform: 'translate(-50%, -50%) scale(1)', offset: 0.28 },
        { transform: `translate(calc(-50% + ${dir}px), -50%) scale(1)`, offset: 0.36 },
        { transform: `translate(calc(-50% - ${dir}px), -50%) scale(1)`, offset: 0.42 },
        { opacity: 1, transform: `translate(calc(-50% + ${dir * 4}px), -50%) rotate(${dir * 6}deg)`, offset: 0.52 },
        { opacity: 0, transform: `translate(calc(-50% + ${dir * 14}px), calc(-50% + 40px)) rotate(${dir * 24}deg)` },
      ], { duration: 980, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' });
    });
    for (let i = 0; i < 4; i++) {
      const a = rand(-150, -30) * Math.PI / 180, dist = rand(14, 30);
      const n = particle(x, y, null, `width:${rand(2, 4)}px;height:${rand(2, 4)}px;border-radius:1px;background:${color};opacity:0`);
      fly(n, [
        { opacity: 0, transform: 'translate(-50%, -50%)' },
        { opacity: 0, transform: 'translate(-50%, -50%)', offset: 0.48 },
        { opacity: 1, transform: 'translate(-50%, -50%)', offset: 0.5 },
        { opacity: 0, transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist + 18}px)) rotate(${rand(90, 270)}deg)` },
      ], { duration: 980, easing: 'cubic-bezier(0.3, 0.5, 0.6, 1)' });
    }
  },
  ripple(x, y, color) {
    [[0, 2, 6.5], [90, 1.5, 4.5]].forEach(([delay, border, size]) => {
      const n = particle(x, y, null, `width:12px;height:12px;border-radius:50%;border:${border}px solid ${color};box-shadow:0 0 10px color-mix(in srgb, ${color} 35%, transparent);opacity:0`);
      fly(n, [
        { opacity: 0.9, transform: 'translate(-50%, -50%) scale(0.4)' },
        { opacity: 0, transform: `translate(-50%, -50%) scale(${size})` },
      ], { duration: 650, delay, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    });
  },
  'star-burst'(x, y, color) {
    for (let i = 0; i < 6; i++) {
      const a = (60 * i + rand(-12, 12) - 90) * Math.PI / 180, dist = rand(38, 70), spin = rand(90, 200) * (Math.random() < 0.5 ? -1 : 1);
      const n = particle(x, y, svgIcon(STAR5_PATH, rand(11, 17), color));
      fly(n, [
        { opacity: 0, transform: 'translate(-50%, -50%) rotate(0deg) scale(0.2)' },
        { opacity: 1, transform: `translate(calc(-50% + ${Math.cos(a) * dist * 0.6}px), calc(-50% + ${Math.sin(a) * dist * 0.6}px)) rotate(${spin * 0.5}deg) scale(1)`, offset: 0.45 },
        { opacity: 0, transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist}px)) rotate(${spin}deg) scale(0.3)` },
      ], { duration: 750, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
  },
  confetti(x, y, color) {
    const tones = [0, .5, -.2, .8].map(k => shade(color, k));
    canvasBurst(Array.from({ length: 34 }, (_, i) => {
      const a = rand(0, TAU), v = rand(110, 400), vx = Math.cos(a) * v, vy = Math.sin(a) * v - rand(60, 200);
      const size = rand(5, 9), spin = rand(-7, 7), flip = rand(7, 15), phase = rand(0, TAU), duration = rand(1300, 2100), kind = i % 6, tone = tones[i % 4];
      return {
        duration,
        draw(ctx, t) {
          const s = t * duration / 1000, k = (1 - Math.exp(-3.2 * s)) / 3.2;
          ctx.translate(x + vx * k + Math.sin(s * flip * .5 + phase) * 7 * Math.min(1, s), y + vy * k + 130 * (s - k));
          ctx.rotate(a + spin * k);
          ctx.globalAlpha = t < .7 ? 1 : (1 - t) / .3;
          ctx.fillStyle = ctx.strokeStyle = tone;
          if (kind === 0) {
            ctx.lineWidth = 1.8; ctx.lineCap = ctx.lineJoin = 'round';
            strokeLine(ctx, Array.from({ length: 10 }, (_, p) => [p * size * .34 - size * 1.5, Math.sin(p * 1.5 + s * 14 + phase) * size * .38]));
            return;
          }
          if (kind === 1) { fillDot(ctx, 0, 0, size * .32); return; }
          ctx.scale(1, Math.cos(s * flip + phase));
          if (kind === 2) { ctx.beginPath(); ctx.moveTo(0, -size * .6); ctx.lineTo(size * .55, size * .45); ctx.lineTo(-size * .55, size * .45); ctx.fill(); return; }
          ctx.fillRect(-size / 2, -size * .32, size, size * .64);
        },
      };
    }));
  },
};

Object.assign(CLICK_EFFECTS, {
  lightning(x, y, color) {
    const soft = shade(color, .35), count = 6 + Math.floor(rand(0, 3)), seed = rand(0, 90), clock = rand(0, 50);
    const rays = Array.from({ length: count }, (_, j) => ({
      ang: j / count * TAU + rand(-.3, .3), len: rand(85, 130) * rand(.6, 1), bow: rand(-.22, .22), key: seed + j * 7.3,
      fork: j % 2 === 0, forkAng: j % 4 === 0 ? .75 : -.75, forkAt: rand(.45, .65),
    }));
    const path = (x1, y1, x2, y2, bow, key, time) => {
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), px = -dy / len, py = dx / len, steps = Math.max(4, Math.min(48, Math.ceil(len / 3)));
      const amp = 3 + .05 * len, scale = Math.max(.3 * len, 14);
      return Array.from({ length: steps + 1 }, (_, i) => {
        const f = i / steps, d = f * len, ramp = smooth(d / 12);
        const off = bow * len * Math.sin(Math.PI * f) + (gnoise(d / scale + 3.1 * key, 1.4 * time + key) + .4 * gnoise(d / (.42 * scale) + 5.3 * key + 19, 2.5 * time - key)) * amp * ramp;
        return [x1 + dx * f + px * off, y1 + dy * f + py * off];
      });
    };
    const stroke = (ctx, pts, alpha, k) => [[color, .2, 10], [soft, .8, 3.2], ['#ffffff', 1, 1.4]].forEach(([c, a, w]) => {
      ctx.strokeStyle = c; ctx.globalAlpha = Math.min(1, a * alpha); ctx.lineWidth = w * k;
      strokeLine(ctx, pts);
    });
    timedBurst(.8, (ctx, s) => {
      const f = smooth(s / .03) * Math.exp(-s / .22), grow = 1 - Math.exp(-s / .05), time = clock + s;
      if (f < .01) return;
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = ctx.lineJoin = 'round';
      const flash = ctx.createRadialGradient(x, y, 0, x, y, 60);
      flash.addColorStop(0, '#ffffff'); flash.addColorStop(.25, soft); flash.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = .55 * f; ctx.fillStyle = flash; fillDot(ctx, x, y, 60);
      rays.forEach(q => {
        const r = q.len * grow, ex = x + Math.cos(q.ang) * r, ey = y + Math.sin(q.ang) * r;
        stroke(ctx, path(x, y, ex, ey, q.bow, q.key, time), f, 1);
        if (q.fork && r > 30) {
          const o = q.bow * r * Math.sin(Math.PI * q.forkAt), fx = x + (ex - x) * q.forkAt - (ey - y) / r * o, fy = y + (ey - y) * q.forkAt + (ex - x) / r * o, a = q.ang + q.forkAng, l = .35 * r;
          stroke(ctx, path(fx, fy, fx + Math.cos(a) * l, fy + Math.sin(a) * l, q.bow * .3, q.key + 5, time), .8 * f, .7);
        }
      });
    });
  },
  fireworks(x, y, color) {
    const tones = [color, shade(color, .55), '#ffffff'];
    const rays = Array.from({ length: 40 }, (_, i) => {
      const outer = i < 26, a = TAU * i / (outer ? 26 : 14) + rand(-.09, .09) + (outer ? 0 : .2), v = (outer ? 340 : 195) * rand(.9, 1.1);
      const vx = Math.cos(a) * v, vy = Math.sin(a) * v, size = outer ? rand(1.6, 2.4) : rand(1.2, 1.9), duration = rand(1000, 1400), phase = rand(0, TAU), tone = tones[i % 3], clear = `rgba(${parseColor(tone).slice(0, 3).map(v => Math.round(v * 255)).join(',')},0)`;
      const pos = (s) => { const k = (1 - Math.exp(-3.6 * s)) / 3.6; return [x + vx * k, y + vy * k + 45 * s * s]; };
      return {
        duration,
        draw(ctx, t) {
          const s = t * duration / 1000, alpha = t < .55 ? 1 : (1 - (t - .55) / .45) * (.6 + .4 * Math.sin(s * 34 + phase));
          ctx.globalCompositeOperation = 'lighter';
          const trail = Array.from({ length: 9 }, (_, j) => pos(Math.max(0, s - j * .022)));
          const [hx, hy] = trail[0], [ex, ey] = trail[8], len = Math.hypot(hx - ex, hy - ey);
          if (len > .5) {
            const nx = (hy - ey) / len * size / 2, ny = (ex - hx) / len * size / 2;
            const fade = ctx.createLinearGradient(hx, hy, ex, ey);
            fade.addColorStop(0, tone); fade.addColorStop(1, clear);
            ctx.fillStyle = fade; ctx.globalAlpha = Math.max(0, alpha);
            ctx.beginPath();
            trail.forEach(([tx, ty], j) => ctx.lineTo(tx + nx * (1 - j / 12), ty + ny * (1 - j / 12)));
            for (let j = 8; j >= 0; j--) ctx.lineTo(trail[j][0] - nx * (1 - j / 12), trail[j][1] - ny * (1 - j / 12));
            ctx.fill();
          }
          const [px, py] = pos(s);
          ctx.fillStyle = tone; ctx.globalAlpha = Math.max(0, alpha) * .2; fillDot(ctx, px, py, size * 3.4);
          ctx.fillStyle = t < .16 ? '#ffffff' : tone; ctx.globalAlpha = Math.max(0, alpha); fillDot(ctx, px, py, size * (1.15 - .45 * t));
          if (outer && i % 3 === 0 && t > .68) {
            ctx.fillStyle = '#ffffff'; ctx.globalAlpha = (1 - t) * 3;
            for (let j = 0; j < 3; j++) fillDot(ctx, px + rand(-9, 9), py + rand(-9, 9), .9);
          }
        },
      };
    });
    const glitter = Array.from({ length: 16 }, () => ({ a: rand(0, TAU), d: rand(30, 96), at: rand(.3, .65), life: rand(.35, .7), r: rand(.9, 1.8) }));
    canvasBurst([...rays, {
      duration: 1400,
      draw(ctx, t) {
        const s = t * 1.4;
        ctx.globalCompositeOperation = 'lighter';
        if (s < .36) {
          const p = s / .36;
          ctx.strokeStyle = color; ctx.lineWidth = 4 * (1 - p); ctx.globalAlpha = .55 * (1 - p);
          ctx.beginPath(); ctx.arc(x, y, 40 * out(p), 0, TAU); ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.globalAlpha = Math.max(0, 1 - s / .24); fillDot(ctx, x, y, 13 * (1 - p));
        }
        ctx.fillStyle = '#ffffff';
        glitter.forEach(g => {
          const q = (s - g.at) / g.life;
          if (q <= 0 || q >= 1) return;
          ctx.globalAlpha = Math.sin(Math.PI * q) * (.6 + .4 * Math.sin(s * 40 + g.a));
          fillDot(ctx, x + Math.cos(g.a) * g.d, y + Math.sin(g.a) * g.d * .8 + 30 * q, g.r);
        });
      },
    }]);
  },
  petals(x, y, color) {
    const at = (px, py, r, sc) => `translate(calc(-50% + ${px}px), calc(-50% + ${py}px)) rotate(${r}deg) scale(${sc})`;
    for (let i = 0; i < 9; i++) {
      const a = TAU * i / 9 + rand(-0.3, 0.3), dist = rand(28, 58), dx = Math.cos(a) * dist, dy = Math.sin(a) * dist;
      const fall = rand(60, 110), sway = rand(-26, 26), rot = rand(-220, 220);
      const n = particle(x, y, svgIcon(PETAL_PATH, rand(9, 14), color));
      fly(n, [
        { opacity: 0, transform: at(0, 0, 0, 0.3) },
        { opacity: 1, transform: at(dx * 0.75, dy * 0.75, rot * 0.2, 1), offset: 0.2 },
        { opacity: 0.9, transform: at(dx + sway, dy + fall * 0.4, rot * 0.6, 1), offset: 0.55 },
        { opacity: 0, transform: at(dx - sway * 0.5, dy + fall, rot, 0.9) },
      ], { duration: 1300, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' });
    }
  },
  bubbles(x, y, color) {
    for (let i = 0; i < 7; i++) {
      const size = rand(6, 16), dx = rand(-45, 45), rise = rand(50, 110);
      const n = particle(x, y, null, `width:${size}px;height:${size}px;border-radius:50%;border:1.5px solid ${color};background:radial-gradient(circle at 30% 30%, rgba(255,255,255,.6) 0 18%, transparent 24%), color-mix(in srgb, ${color} 14%, transparent);opacity:0`);
      fly(n, [
        { opacity: 0, transform: 'translate(-50%, -50%) scale(0.3)' },
        { opacity: 1, transform: `translate(calc(-50% + ${dx * 0.15}px), calc(-50% - ${rise * 0.15}px)) scale(1)`, offset: 0.15 },
        { opacity: 1, transform: `translate(calc(-50% + ${dx * 0.8}px), calc(-50% - ${rise * 0.8}px)) scale(1)`, offset: 0.82 },
        { opacity: 0, transform: `translate(calc(-50% + ${dx}px), calc(-50% - ${rise}px)) scale(1.7)` },
      ], { duration: rand(900, 1150), delay: rand(0, 90), easing: 'cubic-bezier(0.3, 0.6, 0.4, 1)' });
    }
  },
  'particle-fall'(x, y, color) {
    canvasBurst(Array.from({ length: 26 }, (_, i) => {
      const vx = rand(-70, 70), vy = rand(-150, -40), size = rand(1.2, 2.8), duration = rand(1100, 1600), phase = rand(0, TAU);
      const tint = i % 5 === 0 ? '#ffffff' : color;
      return {
        duration,
        draw(ctx, t) {
          const sec = t * duration / 1000, k = (1 - Math.exp(-2.2 * sec)) / 2.2;
          const px = x + vx * k + Math.sin(sec * 7 + phase) * 4, py = y + vy * k + 260 * sec * sec;
          ctx.globalAlpha = (1 - t) * (0.65 + 0.35 * Math.sin(sec * 18 + phase));
          ctx.fillStyle = tint;
          ctx.shadowColor = tint;
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.arc(px, py, size * (1 - t * 0.4), 0, TAU);
          ctx.fill();
        },
      };
    }));
  },
  pixel(x, y, color) {
    for (let i = 0; i < 12; i++) {
      const a = TAU * i / 12, dist = rand(28, 52), dx = Math.round(Math.cos(a) * dist / 4) * 4, dy = Math.round(Math.sin(a) * dist / 4) * 4, size = i % 3 === 0 ? 6 : 4;
      const n = particle(x, y, null, `width:${size}px;height:${size}px;background:${i % 4 === 0 ? '#fff' : color}`);
      fly(n, [
        { opacity: 1, transform: 'translate(-50%, -50%)' },
        { opacity: 1, transform: `translate(calc(-50% + ${dx * 0.6}px), calc(-50% + ${dy * 0.6}px))`, offset: 0.5 },
        { opacity: 0, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))` },
      ], { duration: 520, easing: 'steps(6, end)' });
    }
  },
});

const out = p => 1 - Math.pow(1 - p, 3);
const fillDot = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fill(); };
const strokeLine = (ctx, pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };
const timedBurst = (seconds, draw) => canvasBurst([{ duration: seconds * 1000, draw: (ctx, t) => draw(ctx, t * seconds) }]);

function cursorStage({ move, draw, down, up }) {
  if (REDUCED) return () => {};
  const cv = mk('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9999;pointer-events:none;transition:opacity .3s';
  document.body.append(cv);
  const ctx = cv.getContext('2d'), p = { x: NaN, y: NaN };
  let raf = 0, last = performance.now(), inside = false;
  const resize = () => {
    const d = Math.min(2, Math.max(1, devicePixelRatio || 1));
    cv.width = Math.floor(innerWidth * d); cv.height = Math.floor(innerHeight * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  const track = e => {
    const x = e.clientX, y = e.clientY;
    move?.(x, y, inside ? p.x : x, inside ? p.y : y);
    p.x = x; p.y = y; inside = true;
  };
  const press = e => { if (e.button) return; track(e); down?.(p); };
  const release = () => up?.(p);
  const leave = e => { if (!e.relatedTarget) inside = false; };
  const mouse = fn => e => { if (e.pointerType !== 'touch') fn(e); };
  let timer = 0, from = null;
  const touchStart = e => {
    clearTimeout(timer); cv.style.opacity = 1; inside = false;
    from = e.touches[0];
    track(from);
  };
  const touchMove = e => track(e.touches[0]);
  const touchEnd = e => {
    if (e.touches.length) return;
    if (e.type === 'touchend' && Math.hypot(p.x - from?.clientX, p.y - from?.clientY) < 10) { down?.(p); up?.(p); }
    timer = setTimeout(() => { cv.style.opacity = 0; timer = setTimeout(() => { inside = false; }, 300); }, 700);
  };
  const frame = t => {
    const dt = Math.min(.034, Math.max(0, (t - last) / 1000)); last = t;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (Number.isFinite(p.x)) { ctx.save(); draw(ctx, dt, p, inside, t / 1000); ctx.restore(); }
    raf = requestAnimationFrame(frame);
  };
  const events = [['resize', resize], ['pointermove', mouse(track)], ['dragover', track], ['pointerdown', mouse(press)], ['pointerup', mouse(release)], ['pointercancel', mouse(release)], ['pointerout', mouse(leave)], ['blur', release],
    ['touchstart', touchStart], ['touchmove', touchMove], ['touchend', touchEnd], ['touchcancel', touchEnd]];
  events.forEach(([name, fn]) => addEventListener(name, fn, { capture: true, passive: true }));
  resize();
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); clearTimeout(timer); events.forEach(([name, fn]) => removeEventListener(name, fn, { capture: true })); cv.remove(); };
}

function overClickable(x, y) {
  const el = document.elementFromPoint(x, y);
  return !!el && (!!el.closest('a[href], button, [role="button"], [role="tab"], summary, label, select, input, textarea, [onclick]') || getComputedStyle(el).cursor.endsWith('pointer'));
}

function ripples(ctx, list, dt, x, y, from, to) {
  for (let i = list.length - 1; i >= 0; i--) {
    const q = (list[i] += dt) / .4;
    if (q >= 1) { list.splice(i, 1); continue; }
    ctx.globalAlpha = (1 - q) * .6; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, from + (to - from) * out(q), 0, TAU); ctx.stroke();
  }
}

function taper(ctx, [ax, ay], ar, [bx, by], br) {
  const d = Math.hypot(bx - ax, by - ay);
  if (d <= ar - br) { ctx.moveTo(ax + ar, ay); ctx.arc(ax, ay, ar, 0, TAU); return; }
  const way = Math.atan2(by - ay, bx - ax), side = Math.acos((ar - br) / d);
  ctx.moveTo(ax + Math.cos(way + side) * ar, ay + Math.sin(way + side) * ar);
  ctx.arc(ax, ay, ar, way + side, way - side + TAU);
  ctx.arc(bx, by, br, way - side, way + side);
  ctx.closePath();
}

function spline(points, steps) {
  const line = [];
  for (let j = 0; j < points.length - 1; j++) {
    const a = points[j - 1] || points[j], b = points[j], c = points[j + 1], d = points[j + 2] || c;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      line.push([0, 1].map(k => b[k] + .5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * b[k] - 3 * c[k] + d[k] - a[k])))));
    }
  }
  line.push(points[points.length - 1]);
  return line;
}

function orbitCursor(getColor) {
  const tails = [[], [], []], rings = [];
  const base = TOUCH ? 34 : 20;
  let cx, cy, radius = base, speed = 0, spin = 0, held = false, tint, rgb;
  return cursorStage({
    down() { held = true; },
    up() { if (!held) return; held = false; speed = 520; rings.push(0); },
    draw(ctx, dt, p, inside) {
      cx ??= p.x; cy ??= p.y;
      const k = Math.min(1, dt * 14); cx += (p.x - cx) * k; cy += (p.y - cy) * k;
      speed += ((held ? 8 : base) - radius) * 170 * dt; speed *= Math.pow(.0005, dt); radius += speed * dt;
      spin += dt * (held ? 14 : 5);
      if (!inside) { tails.forEach(tail => { tail.length = 0; }); return; }
      if (tint !== getColor()) { tint = getColor(); rgb = parseColor(tint).slice(0, 3).map(v => Math.round(v * 255)).join(); }
      ctx.globalAlpha = 1;
      tails.forEach((tail, i) => {
        const a = spin + TAU * i / 3;
        tail.unshift([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius]); tail.length = Math.min(tail.length, 16);
        const gap = tail.reduce((sum, [x, y], j) => j ? sum + Math.hypot(x - tail[j - 1][0], y - tail[j - 1][1]) : 0, 0) / (tail.length - 1 || 1);
        const span = clamp(19 - 2 * gap, 6, 16), bend = clamp(4 / gap, 1, 2), shown = tail.slice(0, Math.ceil(span));
        const [hx, hy] = shown[0], dist = shown.map(([x, y]) => Math.hypot(x - hx, y - hy)), far = Math.max(...dist);
        let paint = `rgb(${rgb})`;
        if (far > 1) {
          paint = ctx.createRadialGradient(hx, hy, 0, hx, hy, far);
          let at = -1;
          dist.forEach((d, j) => { if (d > at) { at = d; paint.addColorStop(d / far, `rgba(${rgb},${1 - Math.min(1, j / span) ** bend})`); } });
        }
        ctx.fillStyle = paint; ctx.beginPath();
        const line = spline(shown, 4), width = j => 3.5 * (1 - .8 * Math.min(1, j / 4 / span));
        for (let j = 0; j < line.length - 1; j++) taper(ctx, line[j], width(j), line[j + 1], width(j + 1));
        ctx.fill();
      });
      ctx.fillStyle = ctx.strokeStyle = tint;
      for (let i = rings.length - 1; i >= 0; i--) {
        const q = (rings[i] += dt) / .45;
        if (q >= 1) { rings.splice(i, 1); continue; }
        ctx.globalAlpha = 1 - q; ctx.lineWidth = 2.5 * (1 - q) + .5;
        for (let k2 = 0; k2 < 3; k2++) { const a = TAU * k2 / 3 + q * 2.4; ctx.beginPath(); ctx.arc(cx, cy, 14 + out(q) * 48, a, a + 1.2); ctx.stroke(); }
      }
      ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; fillDot(ctx, p.x, p.y, held ? 4 : 2.5);
    },
  });
}

function reticleCursor(getColor) {
  const rings = [];
  const base = TOUCH ? 30 : 15;
  let cx, cy, size = base, turn = 0, spin = .8, held = false;
  return cursorStage({
    down() { held = true; },
    up() { if (!held) return; held = false; rings.push(0); },
    draw(ctx, dt, p, inside) {
      cx ??= p.x; cy ??= p.y;
      const over = inside && overClickable(p.x, p.y);
      const gap = Math.hypot(p.x - cx, p.y - cy), k = Math.min(1, dt * (held ? 24 : 11));
      cx += (p.x - cx) * k; cy += (p.y - cy) * k;
      size += ((held ? 10 : base * (over ? 1.45 : 1) + Math.min(gap * .5, 18)) - size) * Math.min(1, dt * 14);
      spin += ((held ? 0 : .8 + Math.min(gap, 40) * .12) - spin) * Math.min(1, dt * 6);
      turn += dt * spin;
      if (held) { turn -= Math.round(turn / (TAU / 4)) * (TAU / 4); turn -= turn * Math.min(1, dt * 20); }
      if (!inside) return;
      const color = getColor(), arm = Math.min(7, size * .5);
      ctx.lineCap = 'round'; ctx.lineWidth = 2; ctx.strokeStyle = color;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(turn);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) strokeLine(ctx, [[sx * size, sy * (size - arm)], [sx * size, sy * size], [sx * (size - arm), sy * size]]);
      ctx.restore();
      ripples(ctx, rings, dt, p.x, p.y, 8, 34);
      ctx.globalAlpha = 1; ctx.fillStyle = held ? color : '#fff'; fillDot(ctx, p.x, p.y, held ? 3.5 : 2.5);
    },
  });
}

function ringCursor(getColor) {
  if (REDUCED) return () => {};
  const rest = TOUCH ? 32 : 18, rings = [];
  let cx, cy, ring = rest, dot = 4, held = false;
  const hideNative = mk('style', '', '*:not(input, textarea) { cursor: none !important; }');
  if (!getComputedStyle(document.body).cursor.startsWith('url')) document.head.append(hideNative);
  const stop = cursorStage({
    down() { held = true; },
    up() { if (!held) return; held = false; rings.push(0); },
    draw(ctx, dt, p, inside) {
      cx ??= p.x; cy ??= p.y;
      const over = inside && overClickable(p.x, p.y), k = Math.min(1, dt * 11), ease = Math.min(1, dt * 14);
      cx += (p.x - cx) * k; cy += (p.y - cy) * k;
      ring += ((held ? rest * .65 : over ? rest * 1.5 : rest) - ring) * ease;
      dot += ((held ? 5 : over ? 6 : 4) - dot) * ease;
      if (!inside) return;
      ctx.strokeStyle = ctx.fillStyle = getColor();
      if (held) { ctx.globalAlpha = .22; fillDot(ctx, cx, cy, ring); }
      ctx.lineWidth = held ? 2 : 1.5; ctx.globalAlpha = held || over ? 1 : .6;
      ctx.beginPath(); ctx.arc(cx, cy, ring, 0, TAU); ctx.stroke();
      ripples(ctx, rings, dt, cx, cy, rest, rest * 2.4);
      ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; fillDot(ctx, p.x, p.y, dot);
      ctx.strokeStyle = 'rgba(0, 0, 0, .55)'; ctx.lineWidth = 1; ctx.stroke();
    },
  });
  return () => { stop(); hideNative.remove(); };
}

function smokeCursor(getColor) {
  const puffs = [];
  let sprite, tint, acc = 0;
  return cursorStage({
    move(x, y, px, py) {
      const d = Math.hypot(x - px, y - py);
      for (acc += d; acc >= 7; acc -= 7) {
        const f = d ? Math.max(0, 1 - acc / d) : 1;
        puffs.push({ x: px + (x - px) * f, y: py + (y - py) * f, vx: rand(-12, 12), vy: rand(-34, -14), age: 0 });
      }
      if (puffs.length > 400) puffs.splice(0, puffs.length - 400);
    },
    draw(ctx, dt) {
      if (tint !== getColor()) {
        tint = getColor();
        const [r, g, b] = parseColor(tint).map(v => Math.round(v * 255));
        sprite = mk('canvas'); sprite.width = sprite.height = 64;
        const s = sprite.getContext('2d'), fade = s.createRadialGradient(32, 32, 0, 32, 32, 32);
        fade.addColorStop(0, `rgba(${r},${g},${b},1)`); fade.addColorStop(1, `rgba(${r},${g},${b},0)`);
        s.fillStyle = fade; s.fillRect(0, 0, 64, 64);
      }
      for (let i = puffs.length - 1; i >= 0; i--) {
        const q = puffs[i];
        if ((q.age += dt) >= 1.2) { puffs.splice(i, 1); continue; }
        const life = q.age / 1.2, size = 7 + life * 24;
        q.x += q.vx * dt; q.y += q.vy * dt;
        ctx.globalAlpha = .3 * (1 - life);
        ctx.drawImage(sprite, q.x - size, q.y - size, size * 2, size * 2);
      }
    },
  });
}

Object.assign(CLICK_EFFECTS, {
  slash(x, y, color) {
    const base = rand(-.5, .5), cuts = [base - .7, base + .7];
    const sparks = Array.from({ length: 12 }, () => ({ a: rand(0, TAU), v: rand(60, 170) }));
    timedBurst(.6, (ctx, t) => {
      cuts.forEach((a, i) => {
        const local = t - i * .09;
        if (local < 0) return;
        const grow = out(Math.min(1, local / .1)), w = 5 * Math.max(0, 1 - local / .45), ux = Math.cos(a), uy = Math.sin(a);
        const x0 = x - ux * 68, y0 = y - uy * 68, x1 = x0 + ux * 136 * grow, y1 = y0 + uy * 136 * grow, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        [[1, color], [.4, '#fff']].forEach(([s, fill]) => {
          ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(mx - uy * w * s, my + ux * w * s); ctx.lineTo(x1, y1); ctx.lineTo(mx + uy * w * s, my - ux * w * s); ctx.fill();
        });
      });
      ctx.fillStyle = color; ctx.globalAlpha = Math.max(0, 1 - t / .6);
      sparks.forEach(q => fillDot(ctx, x + Math.cos(q.a) * q.v * t, y + Math.sin(q.a) * q.v * t, 1.6));
    });
  },
  'black-hole'(x, y, color) {
    const bits = Array.from({ length: 34 }, () => ({ a: rand(0, TAU), d: rand(46, 84), r: rand(1, 2.6) }));
    timedBurst(.82, (ctx, t) => {
      ctx.strokeStyle = color; ctx.lineCap = 'round';
      if (t < .42) {
        const p = t / .42, k = 1 - p * p * p;
        bits.forEach(q => {
          const a = q.a + p * p * 2.4, d = q.d * k, tail = d + 14 * p;
          ctx.globalAlpha = Math.min(1, p * 3); ctx.lineWidth = q.r;
          strokeLine(ctx, [[x + Math.cos(a - .18 * p) * tail, y + Math.sin(a - .18 * p) * tail], [x + Math.cos(a) * d, y + Math.sin(a) * d]]);
        });
        return;
      }
      const p = Math.min(1, (t - .42) / .4);
      ctx.globalAlpha = 1 - p; ctx.fillStyle = '#fff'; fillDot(ctx, x, y, 16 * (1 - p));
      ctx.lineWidth = 5 * (1 - p) + .5; ctx.beginPath(); ctx.arc(x, y, out(p) * 58, 0, TAU); ctx.stroke();
    });
  },
  butterflies(x, y, color) {
    const list = Array.from({ length: 5 }, () => ({ vx: rand(-90, 90), vy: rand(-95, -35), ox: rand(-22, 22), oy: rand(-16, 16), o: rand(0, TAU), s: rand(.8, 1.2) }));
    timedBurst(1.3, (ctx, t) => {
      const p = t / 1.3;
      list.forEach(q => {
        ctx.save(); ctx.translate(x + q.ox + q.vx * t + Math.sin(t * 6 + q.o) * 12, y + q.oy + q.vy * t + Math.cos(t * 8 + q.o) * 6);
        ctx.rotate(q.vx / 200); ctx.scale(q.s, q.s); ctx.globalAlpha = 1 - p * p; ctx.fillStyle = color;
        const flap = .25 + .75 * Math.abs(Math.cos(t * 17 + q.o));
        [-1, 1].forEach(side => {
          ctx.beginPath(); ctx.ellipse(side * 6 * flap, -3, 7 * flap, 6, side * -.4, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.ellipse(side * 4.5 * flap, 4, 5 * flap, 4, side * .5, 0, TAU); ctx.fill();
        });
        ctx.fillStyle = '#fff'; ctx.fillRect(-.8, -5, 1.6, 11); ctx.restore();
      });
    });
  },
});

function glowCursor(getColor) {
  if (REDUCED) return () => {};
  const TRAIL = 3, LINGER = 1.4, INTENSITY = 1.3, GLOW = 1.2, HOT = 0.8, OMEGA = 40, ITER = 20, LEVELS = 5;
  const root = mk('div');
  root.style.cssText = 'pointer-events:none;position:fixed;inset:0;z-index:9999;overflow:hidden';
  const canvas = mk('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
  root.append(canvas);
  document.body.append(root);
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) { root.remove(); return () => {}; }

  const HEAD = '#version 300 es\nprecision highp float;\nprecision highp sampler2D;\nin vec2 vUv;\nout vec4 o;\nuniform vec2 uTexel;\n';
  const VS = '#version 300 es\nout vec2 vUv;\nvoid main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }';
  const SHADE = `uniform vec3 uColor, uSecond; uniform float uIntensity, uHot;
vec3 shade(vec3 d) {
  float e = max(d.x, 0.0), h = clamp(d.y, 0.0, e), g = max(d.z, 0.0);
  vec3 tint = mix(uSecond, uColor, h / max(e, 1e-4));
  return (tint * e + uSecond * g + vec3(h * h * 0.3 * uHot)) * uIntensity;
}`;
  const SRC = {
    splat: `uniform sampler2D uSrc; uniform vec2 uA, uB; uniform float uAspect, uR, uWide, uMode, uStrength; uniform vec3 uValue;
float erf1(float x) {
  float a = abs(x), t = 1.0 / (1.0 + 0.3275911 * a);
  float y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a);
  return x < 0.0 ? -y : y;
}
float sweep(float al, float len, float ac, float r) { return exp(-ac * ac / (r * r)) * 0.5 * (erf1(al / r) - erf1((al - len) / r)); }
void main() {
  vec2 s = vec2(uAspect, 1.0), p = vUv * s, a = uA * s, ab = uB * s - a;
  float len = length(ab);
  vec2 dir = len > 1e-6 ? ab / len : vec2(1.0, 0.0), ap = p - a;
  vec3 base = textureLod(uSrc, vUv, 0.0).xyz;
  if (uMode > 1.5) {
    float al = dot(ap, dir), ac = dot(ap, vec2(-dir.y, dir.x));
    if (uMode > 2.5) { o = vec4(mix(base, uValue, sweep(al, len, ac, uR) * uStrength), 1.0); return; }
    o = vec4(base + vec3(uValue.xy * sweep(al, len, ac, uR), uValue.z * sweep(al, len, ac, uWide)), 1.0);
    return;
  }
  float h = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-9), 0.0, 1.0);
  vec2 d = ap - ab * h;
  float r2 = dot(d, d), fall = exp(-r2 / (uR * uR)), wide = exp(-r2 / (uWide * uWide));
  o = vec4(uMode > 0.5 ? mix(base, uValue, fall * uStrength) : base + vec3(uValue.xy * fall, uValue.z * wide), 1.0);
}`,
    advect: `uniform sampler2D uVel, uSrc; uniform vec2 uVT; uniform float uDt; uniform vec4 uDecay;
void main() { o = textureLod(uSrc, vUv - uDt * textureLod(uVel, vUv, 0.0).xy * uVT, 0.0) * uDecay; }`,
    mac: `uniform sampler2D uVel, uSrc, uFwd, uBack; uniform vec2 uVT; uniform float uDt; uniform vec4 uDecay;
void main() {
  vec2 coord = vUv - uDt * textureLod(uVel, vUv, 0.0).xy * uVT;
  vec4 r = textureLod(uFwd, vUv, 0.0) + 0.5 * (textureLod(uSrc, vUv, 0.0) - textureLod(uBack, vUv, 0.0));
  vec2 base = (floor(coord / uTexel - 0.5) + 0.5) * uTexel;
  vec4 a = textureLod(uSrc, base, 0.0), b = textureLod(uSrc, base + vec2(uTexel.x, 0.0), 0.0), c = textureLod(uSrc, base + vec2(0.0, uTexel.y), 0.0), d = textureLod(uSrc, base + uTexel, 0.0);
  o = clamp(r, min(min(a, b), min(c, d)), max(max(a, b), max(c, d))) * uDecay;
}`,
    div: `uniform sampler2D uVel;
void main() {
  vec2 c = textureLod(uVel, vUv, 0.0).xy;
  float l = textureLod(uVel, vUv - vec2(uTexel.x, 0.0), 0.0).x, r = textureLod(uVel, vUv + vec2(uTexel.x, 0.0), 0.0).x, b = textureLod(uVel, vUv - vec2(0.0, uTexel.y), 0.0).y, t = textureLod(uVel, vUv + vec2(0.0, uTexel.y), 0.0).y;
  if (vUv.x - uTexel.x < 0.0) l = -c.x;
  if (vUv.x + uTexel.x > 1.0) r = -c.x;
  if (vUv.y + uTexel.y > 1.0) t = -c.y;
  if (vUv.y - uTexel.y < 0.0) b = -c.y;
  o = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);
}`,
    scale: `uniform sampler2D uSrc; uniform float uK;
void main() { o = textureLod(uSrc, vUv, 0.0) * uK; }`,
    press: `uniform sampler2D uP, uDiv;
void main() {
  float l = textureLod(uP, vUv - vec2(uTexel.x, 0.0), 0.0).x, r = textureLod(uP, vUv + vec2(uTexel.x, 0.0), 0.0).x, b = textureLod(uP, vUv - vec2(0.0, uTexel.y), 0.0).x, t = textureLod(uP, vUv + vec2(0.0, uTexel.y), 0.0).x;
  o = vec4((l + r + b + t - textureLod(uDiv, vUv, 0.0).x) * 0.25, 0.0, 0.0, 1.0);
}`,
    grad: `uniform sampler2D uP, uVel;
void main() {
  float l = textureLod(uP, vUv - vec2(uTexel.x, 0.0), 0.0).x, r = textureLod(uP, vUv + vec2(uTexel.x, 0.0), 0.0).x, b = textureLod(uP, vUv - vec2(0.0, uTexel.y), 0.0).x, t = textureLod(uP, vUv + vec2(0.0, uTexel.y), 0.0).x;
  o = vec4(textureLod(uVel, vUv, 0.0).xy - vec2(r - l, t - b), 0.0, 1.0);
}`,
    pre: `${SHADE}
uniform sampler2D uDye; uniform vec2 uDyeTexel;
void main() {
  vec2 q = uDyeTexel * 0.5;
  vec3 c = shade(textureLod(uDye, vUv + vec2(-q.x, -q.y), 0.0).xyz) + shade(textureLod(uDye, vUv + vec2(q.x, -q.y), 0.0).xyz) + shade(textureLod(uDye, vUv + vec2(-q.x, q.y), 0.0).xyz) + shade(textureLod(uDye, vUv + vec2(q.x, q.y), 0.0).xyz);
  o = vec4(c * 0.25, 1.0);
}`,
    down: `uniform sampler2D uSrc;
void main() {
  vec3 c = textureLod(uSrc, vUv, 0.0).rgb * 4.0 + textureLod(uSrc, vUv + vec2(-uTexel.x, -uTexel.y), 0.0).rgb + textureLod(uSrc, vUv + vec2(uTexel.x, -uTexel.y), 0.0).rgb + textureLod(uSrc, vUv + vec2(-uTexel.x, uTexel.y), 0.0).rgb + textureLod(uSrc, vUv + vec2(uTexel.x, uTexel.y), 0.0).rgb;
  o = vec4(c / 8.0, 1.0);
}`,
    up: `uniform sampler2D uSrc;
void main() {
  vec2 q = uTexel;
  vec3 c = textureLod(uSrc, vUv + vec2(-q.x * 2.0, 0.0), 0.0).rgb + textureLod(uSrc, vUv + vec2(q.x * 2.0, 0.0), 0.0).rgb + textureLod(uSrc, vUv + vec2(0.0, -q.y * 2.0), 0.0).rgb + textureLod(uSrc, vUv + vec2(0.0, q.y * 2.0), 0.0).rgb
    + (textureLod(uSrc, vUv + vec2(-q.x, -q.y), 0.0).rgb + textureLod(uSrc, vUv + vec2(q.x, -q.y), 0.0).rgb + textureLod(uSrc, vUv + vec2(-q.x, q.y), 0.0).rgb + textureLod(uSrc, vUv + vec2(q.x, q.y), 0.0).rgb) * 2.0;
  o = vec4(c / 12.0, 1.0);
}`,
    show: `${SHADE}
uniform sampler2D uDye, uBloom; uniform float uGlow;
void main() {
  vec3 c = 1.0 - exp(-(shade(textureLod(uDye, vUv, 0.0).xyz) + textureLod(uBloom, vUv, 0.0).rgb * uGlow));
  o = vec4(c, max(c.r, max(c.g, c.b)));
}`,
  };
  const P = {};
  try {
    const vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, VS); gl.compileShader(vs);
    if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(vs));
    for (const name in SRC) {
      const fs = gl.createShader(gl.FRAGMENT_SHADER);
      gl.shaderSource(fs, HEAD + SRC[name]); gl.compileShader(fs);
      if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(fs));
      const p = gl.createProgram();
      gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {};
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); }
      P[name] = { p, u };
    }
  } catch { root.remove(); return () => {}; }

  const makeRT = (w, h, filter = gl.LINEAR) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h, t: [1 / w, 1 / h] };
  };
  const makePair = (w, h, filter) => ({ read: makeRT(w, h, filter), write: makeRT(w, h, filter), swap() { [this.read, this.write] = [this.write, this.read]; } });
  const freeRT = r => { gl.deleteTexture(r.tex); gl.deleteFramebuffer(r.fb); };
  const pass = (prog, target, uni, texs = []) => {
    gl.useProgram(prog.p);
    texs.forEach(([name, r], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, r.tex); gl.uniform1i(prog.u[name], i); });
    for (const k in uni) { const v = uni[k]; if (Array.isArray(v)) gl['uniform' + v.length + 'f'](prog.u[k], ...v); else gl.uniform1f(prog.u[k], v); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
    gl.viewport(0, 0, target ? target.w : canvas.width, target ? target.h : canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let W = 0, H = 0, asp = 1, vel, dye, pres, divRT, fwd, back, bloom = [], cw = 0, ch = 0;
  const free = () => { [vel, dye, pres].forEach(p => p && (freeRT(p.read), freeRT(p.write))); [divRT, fwd, back, ...bloom].forEach(r => r && freeRT(r)); bloom = []; vel = null; };
  const wipe = () => {
    gl.clearColor(0, 0, 0, 0);
    [vel, dye, pres].forEach(p => [p.read, p.write].forEach(r => { gl.bindFramebuffer(gl.FRAMEBUFFER, r.fb); gl.clear(gl.COLOR_BUFFER_BIT); }));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clear(gl.COLOR_BUFFER_BIT);
  };
  const resize = () => {
    const r = root.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const pr = Math.min(devicePixelRatio || 1, 2), nw = Math.round(r.width * pr), nh = Math.round(r.height * pr);
    W = r.width; H = r.height; asp = W / H;
    if (nw === cw && nh === ch && vel) return true;
    cw = canvas.width = nw; ch = canvas.height = nh;
    free();
    const fit = short => asp >= 1 ? [Math.round(short * asp), short] : [short, Math.round(short / asp)];
    const [sw, sh] = fit(TOUCH ? 96 : 160);
    let [dw, dh] = fit(TOUCH ? 512 : 768);
    const k = Math.min(1, cw / dw, ch / dh);
    dw = Math.max(2, Math.round(dw * k)); dh = Math.max(2, Math.round(dh * k));
    vel = makePair(sw, sh); pres = makePair(sw, sh, gl.NEAREST); divRT = makeRT(sw, sh, gl.NEAREST);
    dye = makePair(dw, dh); fwd = makeRT(dw, dh); back = makeRT(dw, dh);
    for (let i = 0, bw = dw >> 1, bh = dh >> 1; i < LEVELS; i++, bw >>= 1, bh >>= 1) bloom.push(makeRT(Math.max(1, bw), Math.max(1, bh)));
    wipe();
    return true;
  };

  const toHsl = ([r, g, b]) => {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l];
    const sat = d / (1 - Math.abs(2 * l - 1));
    const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, sat, l];
  };
  const fromHsl = ([h, sat, l]) => {
    const c = (1 - Math.abs(2 * l - 1)) * sat, hp = (((h % 360) + 360) % 360) / 60, x = c * (1 - Math.abs(hp % 2 - 1)), m = l - c / 2;
    const [r, g, b] = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
    return [r + m, g + m, b + m];
  };
  const secondary = rgb => { const [h, sat, l] = toHsl(rgb); return fromHsl([h + 8, Math.min(1, sat * 1.1 + 0.05), l]); };

  const em = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0 }, ptr = { x: 0, y: 0, inside: false, ready: false };
  const bursts = [];
  let raf = 0, lastT = 0, active = 0, dead = false;
  const uvOf = (x, y) => [x / W, 1 - y / H];
  const splat = (pair, a, b, radius, value, mode, strength, wide = radius) => {
    pass(P.splat, pair.write, { uA: uvOf(a[0], a[1]), uB: uvOf(b[0], b[1]), uAspect: asp, uR: radius / H, uWide: wide / H, uValue: value, uMode: mode, uStrength: strength }, [['uSrc', pair.read]]);
    pair.swap();
  };
  const toSim = (vx, vy) => [vx * vel.read.w / W, -vy * vel.read.h / H, 0];
  const radius = () => Math.max(TRAIL * 0.5, H / dye.read.h * 0.9);
  const emit = (a, b, dt) => {
    const z = radius(), v = toSim((b[0] - a[0]) / Math.max(dt, 0.001), (b[1] - a[1]) / Math.max(dt, 0.001));
    splat(vel, a, b, z * 4 + 18, v, 3, 0.45);
    splat(dye, a, b, z, [5.6, 5.6, 0.7], 2, 1, z * 5 + 6);
  };
  const burst = (x, y) => {
    const z = radius(), a0 = Math.random() * TAU;
    for (let i = 0; i < 6; i++) {
      const an = a0 + i / 6 * TAU + (Math.random() - 0.5) * 0.5, c = Math.cos(an), s = Math.sin(an), len = 20 + Math.random() * 14;
      const from = [x + c * 3, y + s * 3], to = [x + c * len, y + s * len];
      splat(vel, from, to, 18, toSim(Math.cos(an + 0.6) * 760, Math.sin(an + 0.6) * 760), 1, 0.9);
      splat(dye, from, to, z * 1.1, [2.4, 2.4, 0.3], 0, 1, z * 5 + 6);
    }
    splat(dye, [x, y], [x + 0.01, y], z * 2.2, [1.8, 1.8, 0.4], 0, 1, z * 7 + 10);
  };

  const simulate = dt => {
    const vT = vel.read.t, vd = Math.exp(-dt * 1.2);
    pass(P.div, divRT, { uTexel: vT }, [['uVel', vel.read]]);
    pass(P.scale, pres.write, { uK: 0.8 }, [['uSrc', pres.read]]); pres.swap();
    for (let i = 0; i < ITER; i++) { pass(P.press, pres.write, { uTexel: vT }, [['uP', pres.read], ['uDiv', divRT]]); pres.swap(); }
    pass(P.grad, vel.write, { uTexel: vT }, [['uP', pres.read], ['uVel', vel.read]]); vel.swap();
    pass(P.advect, vel.write, { uVT: vT, uDt: dt, uDecay: [vd, vd, 1, 1] }, [['uVel', vel.read], ['uSrc', vel.read]]); vel.swap();
    const dT = dye.read.t;
    pass(P.advect, fwd, { uVT: vT, uDt: dt, uDecay: [1, 1, 1, 1] }, [['uVel', vel.read], ['uSrc', dye.read]]);
    pass(P.advect, back, { uVT: vT, uDt: -dt, uDecay: [1, 1, 1, 1] }, [['uVel', vel.read], ['uSrc', fwd]]);
    pass(P.mac, dye.write, { uVT: vT, uTexel: dT, uDt: dt, uDecay: [Math.exp(-dt * 4.6 / (LINGER * 0.8)), Math.exp(-dt * 4.6 / (LINGER * 0.2)), Math.exp(-dt * 4.6 / (LINGER * 1.2)), 1] }, [['uVel', vel.read], ['uSrc', dye.read], ['uFwd', fwd], ['uBack', back]]); dye.swap();
  };
  const show = () => {
    const main = parseColor(getColor()).slice(0, 3), look = { uColor: main, uSecond: secondary(main), uIntensity: INTENSITY, uHot: HOT };
    pass(P.pre, bloom[0], { ...look, uTexel: bloom[0].t, uDyeTexel: dye.read.t }, [['uDye', dye.read]]);
    for (let i = 1; i < LEVELS; i++) pass(P.down, bloom[i], { uTexel: bloom[i - 1].t }, [['uSrc', bloom[i - 1]]]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = LEVELS - 1; i > 0; i--) pass(P.up, bloom[i - 1], { uTexel: bloom[i].t }, [['uSrc', bloom[i]]]);
    gl.disable(gl.BLEND);
    pass(P.show, null, { ...look, uGlow: GLOW * 1.4 / LEVELS }, [['uDye', dye.read], ['uBloom', bloom[0]]]);
  };

  const kick = () => { if (!dead && !raf) raf = requestAnimationFrame(frame); };
  function frame(t) {
    raf = 0;
    if (dead || document.hidden) { lastT = 0; return; }
    const dt = lastT ? Math.min(1 / 30, (t - lastT) / 1000) : 1 / 60;
    lastT = t;
    if (ptr.inside && ptr.ready) {
      const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
      em.px = em.x; em.py = em.y;
      for (let i = 0; i < n; i++) {
        em.vx += (OMEGA * OMEGA * (ptr.x - em.x) - 2 * OMEGA * em.vx) * h; em.vy += (OMEGA * OMEGA * (ptr.y - em.y) - 2 * OMEGA * em.vy) * h;
        em.x += em.vx * h; em.y += em.vy * h;
      }
      if (Math.hypot(em.x - em.px, em.y - em.py) >= 0.05) { emit([em.px, em.py], [em.x, em.y], dt); active = t; }
    }
    while (bursts.length) { const [x, y] = bursts.shift(); burst(x, y); active = t; }
    simulate(dt);
    show();
    if (t - active > LINGER * 1200 + 900 && Math.hypot(em.vx, em.vy) < 1) { wipe(); lastT = 0; return; }
    kick();
  }
  const leave = () => { if (ptr.inside) { ptr.inside = false; ptr.ready = false; } };
  const point = (cx, cy) => {
    const r = root.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
    if (!(x >= 0 && y >= 0 && x <= r.width && y <= r.height)) { leave(); return; }
    if (!ptr.ready) { em.x = em.px = x; em.y = em.py = y; em.vx = em.vy = 0; ptr.ready = true; }
    ptr.x = x; ptr.y = y; ptr.inside = true;
    kick();
  };
  const onMove = e => { if (e.pointerType !== 'touch') point(e.clientX, e.clientY); };
  const onDown = e => {
    if (e.button > 0) return;
    const r = root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) return;
    bursts.push([x, y]);
    kick();
  };
  const onTouchStart = e => { const t = e.touches[0]; if (t) { ptr.ready = false; point(t.clientX, t.clientY); } };
  const onTouchMove = e => { const t = e.touches[0]; if (t) point(t.clientX, t.clientY); };
  const events = [['pointermove', onMove], ['pointerdown', onDown], ['touchstart', onTouchStart], ['touchmove', onTouchMove], ['touchend', leave], ['touchcancel', leave], ['blur', leave]];
  events.forEach(([k, f]) => addEventListener(k, f, { passive: true }));
  document.documentElement.addEventListener('mouseleave', leave);
  const ro = new ResizeObserver(() => { if (resize()) { lastT = 0; kick(); } });
  ro.observe(root);
  resize();

  return () => {
    dead = true;
    if (raf) cancelAnimationFrame(raf);
    events.forEach(([k, f]) => removeEventListener(k, f));
    document.documentElement.removeEventListener('mouseleave', leave);
    ro.disconnect();
    free();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    root.remove();
  };
}

function clickBurst(kind, color, x, y, host) {
  if (REDUCED || !CLICK_EFFECTS[kind]) return;
  burstHost = host || null;
  CLICK_EFFECTS[kind](x, y, color);
  burstHost = null;
}

function clickEffect(kind, color) {
  if (REDUCED || !CLICK_EFFECTS[kind]) return () => {};
  const onClick = (e) => clickBurst(kind, color, e.clientX, e.clientY);
  document.addEventListener('click', onClick, true);
  return () => document.removeEventListener('click', onClick, true);
}

window.zyoFx = {
  lightningCursor: color => lightningTrail(() => color),
  stardustCursor: color => stardust(() => color),
  shootingStarCursor: color => shootingStar(() => color),
  orbitCursor: color => orbitCursor(() => color),
  reticleCursor: color => reticleCursor(() => color),
  ringCursor: color => ringCursor(() => color),
  glowCursor: color => glowCursor(() => color),
  smokeCursor: color => smokeCursor(() => color),
  electricBorder,
  nameEffect,
  clickEffect,
  clickBurst,
};
})();
