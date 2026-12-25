(() => {
'use strict';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LITE = matchMedia('(max-width: 768px), (pointer: coarse)').matches || Math.min(screen.width, screen.height) < 768;
const EASE = 'cubic-bezier(.22,1,.36,1)';
const IN_OUT = 'cubic-bezier(.65,0,.35,1)';
const EASE_IN = 'cubic-bezier(.32,0,.67,0)';
const SVG = 'http://www.w3.org/2000/svg';
const KINDS = ['classic', 'dissolve', 'split', 'slash', 'focus', 'blink', 'iris', 'warp', 'terminal', 'disintegrate', 'glitch', 'pixel', 'shatter', 'hyperspace', 'loading', 'terminal_v2', 'sign_neon', 'sign_ink', 'sign_gold', 'sign_signature', 'sign_marker', 'sign_notebook', 'sign_glitch', 'sign_thin', 'ascii_bloom', 'ascii_heart', 'ascii_galaxy', 'ascii_planet', 'ascii_butterfly', 'ascii_fireworks', 'ascii_jellyfish', 'ascii_diamond', 'ascii_snowflake', 'ascii_sword', 'ascii_skull', 'ascii_storm', 'ascii_blackhole', 'ascii_tunnel', 'ascii_claws', 'ascii_melt', 'ascii_pageflip', 'ascii_tv', 'ascii_dna', 'ascii_jellyfish_v2', 'ascii_yinyang', 'ascii_soul_harvest', 'ascii_koi', 'ascii_eye', 'ascii_donut', 'ascii_sakura', 'ascii_candle', 'ascii_rain', 'ascii_moon', 'liquid', 'ascii_dojutsu', 'ascii_dojutsu_1', 'ascii_dojutsu_2', 'ascii_dojutsu_3', 'ascii_dojutsu_4', 'ascii_dojutsu_5', 'ascii_dojutsu_6', 'ascii_dojutsu_7', 'ascii_dojutsu_8', 'ascii_dojutsu_9', 'ascii_dojutsu_10', 'ascii_dojutsu_11', 'ascii_dojutsu_12', 'ascii_dojutsu_13', 'ascii_dojutsu_14', 'ascii_jin_watching', 'ascii_jin_ring', 'ascii_jin_rose', 'ascii_jin_money', 'ascii_jin_tide', 'ascii_jin_snowman', 'ascii_jin_gnome', 'ascii_jin_butterfly', 'ascii_jin_swan', 'clock'];
const ASCII_SCRIPT = './template/js/zyo-ascii.js?v=1.0.5';
const DOJUTSU_SCRIPT = './template/js/zyo-dojutsu.js?v=1.0.2';
const JIN_SCRIPT = './template/js/zyo-jin.js?v=1.0.5';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const play = (el, frames, options) => el.animate(frames, { fill: 'forwards', ...options }).finished.catch(() => {});
const blur = (px) => (LITE ? 'blur(0px)' : `blur(${px}px)`);

const layer = (css = '') => {
  const node = document.createElement('div');
  node.setAttribute('aria-hidden', 'true');
  node.dataset.zyoEnterPiece = '';
  node.style.cssText = `position:fixed;inset:0;z-index:1000000;pointer-events:none;overflow:hidden;${css}`;
  document.body.append(node);
  return node;
};

const piece = (overlay, clip) => {
  const copy = overlay.cloneNode(true);
  copy.removeAttribute('onclick');
  copy.setAttribute('aria-hidden', 'true');
  copy.dataset.zyoEnterPiece = '';
  copy.style.transition = 'none';
  copy.style.opacity = '1';
  copy.style.pointerEvents = 'none';
  copy.style.clipPath = clip;
  copy.style.webkitClipPath = clip;
  overlay.after(copy);
  return copy;
};

const flatten = (node) => {
  node.style.backdropFilter = 'none';
  node.style.webkitBackdropFilter = 'none';
  node.style.backgroundColor = 'rgba(0, 0, 0, .94)';
  return node;
};

const conceal = (overlay) => {
  overlay.style.transition = 'none';
  overlay.style.opacity = '0';
};

const content = (node) => node.querySelector('.enter_screen_content');

const halves = (overlay, vertical, duration, easing) => {
  const [a, b] = vertical
    ? [piece(overlay, 'inset(0 0 50% 0)'), piece(overlay, 'inset(50% 0 0 0)')]
    : [piece(overlay, 'inset(0 50% 0 0)'), piece(overlay, 'inset(0 0 0 50%)')];
  conceal(overlay);
  const move = vertical ? ['0 -52%', '0 52%'] : ['-52% 0', '52% 0'];
  return {
    nodes: [a, b],
    open: () => Promise.all([
      play(a, [{ translate: '0 0' }, { translate: move[0] }], { duration, easing }),
      play(b, [{ translate: '0 0' }, { translate: move[1] }], { duration, easing }),
    ]),
  };
};

const SLASHES = [
  { tilt: 45, soft: 34, at: 40, time: 225, power: 1, band: 48, span: 80, from: -225, to: 225, shift: -10 },
  { tilt: -45, soft: 24, at: 175, time: 225, power: 0.94, band: 42, span: 80, from: 225, to: -225, shift: -10 },
  { tilt: -15, soft: 22, at: 335, time: 205, power: 0.86, band: 36, span: 72, from: 225, to: -225, shift: 28 },
  { tilt: 0, soft: 24, at: 515, time: 225, power: 0.94, band: 34, span: 90, from: -245, to: 245, shift: 0 },
];

const slashLayer = (color) => {
  const root = layer();
  SLASHES.forEach((slash) => {
    const holder = document.createElement('div');
    holder.style.cssText = `position:absolute;top:50%;left:50%;width:${slash.span}vw;height:${slash.band}px;translate:-50% calc(-50% + ${slash.shift}px);rotate:${slash.tilt}deg`;
    [[slash.soft, 0.65, 0.12, 0.45], [0.6, 1, 0.1, 0.22]].forEach(([size, alpha, low, high], index) => {
      const bar = document.createElement('div');
      bar.style.cssText = `position:absolute;inset:0;border-radius:999px;background:${color};opacity:0;filter:blur(${LITE && index === 0 ? Math.min(size, 10) : size}px)${index ? `;box-shadow:0 0 ${18 * slash.power}px ${color}` : ''}`;
      holder.append(bar);
      bar.animate([
        { opacity: 0, transform: `translateX(${slash.from}px) scaleY(${low})` },
        { opacity: alpha * slash.power, transform: `translateX(${slash.from + (slash.to - slash.from) * 0.22}px) scaleY(${high})`, offset: 0.22 },
        { opacity: alpha * slash.power, transform: `translateX(${slash.from + (slash.to - slash.from) * 0.82}px) scaleY(${high})`, offset: 0.82 },
        { opacity: 0, transform: `translateX(${slash.to}px) scaleY(${low})` },
      ], { duration: slash.time, delay: slash.at, easing: EASE, fill: 'both' });
    });
    root.append(holder);
  });
  return root;
};

const lidTop = (edge, bulge) => `M 130 -10 H -30 V ${edge} C -6 ${bulge} 106 ${bulge} 130 ${edge} Z`;
const lidBottom = (edge, bulge) => `M 130 110 H -30 V ${edge} C -6 ${bulge} 106 ${bulge} 130 ${edge} Z`;
const lash = (edge, bulge) => `M 130 ${edge} C 106 ${bulge} -6 ${bulge} -30 ${edge}`;

const bezier = (x1, y1, x2, y2) => (x) => {
  let low = 0;
  let high = 1;
  let s = x;
  for (let i = 0; i < 20; i++) {
    if (3 * x1 * s * (1 - s) ** 2 + 3 * x2 * s * s * (1 - s) + s ** 3 < x) low = s;
    else high = s;
    s = (low + high) / 2;
  }
  return 3 * y1 * s * (1 - s) ** 2 + 3 * y2 * s * s * (1 - s) + s ** 3;
};
const EYE_EASE = bezier(0.22, 1, 0.36, 1);
const EYE_IN_OUT = bezier(0.65, 0, 0.35, 1);
const EYE_SHUT = [50, 50, 0, 0];
const EYE_OPEN = [50, 31, 0.14, 0.08];

const eyeDraw = (eye, [edge, bulge, topAlpha, bottomAlpha]) => {
  eye.state = [edge, bulge, topAlpha, bottomAlpha];
  eye.top.setAttribute('d', lidTop(edge, bulge));
  eye.bottom.setAttribute('d', lidBottom(100 - edge, 100 - bulge));
  eye.lashTop.setAttribute('d', lash(edge, bulge));
  eye.lashBottom.setAttribute('d', lash(100 - edge, 100 - bulge));
  eye.lashTop.setAttribute('opacity', topAlpha.toFixed(3));
  eye.lashBottom.setAttribute('opacity', bottomAlpha.toFixed(3));
};

const eyeTween = (eye, keys, times, duration, ease, { repeatDelay = 0, repeat = false, end } = {}) => {
  cancelAnimationFrame(eye.frame);
  const start = performance.now();
  const step = (now) => {
    if (!eye.overlay.isConnected) return;
    const elapsed = now - start;
    const progress = Math.min((repeat ? elapsed % (duration + repeatDelay) : elapsed) / duration, 1);
    let index = 1;
    while (index < times.length - 1 && progress > times[index]) index++;
    const span = times[index] - times[index - 1];
    const local = ease(span ? Math.min(Math.max((progress - times[index - 1]) / span, 0), 1) : 1);
    eyeDraw(eye, keys[index - 1].map((value, n) => value + (keys[index][n] - value) * local));
    if (repeat || progress < 1) eye.frame = requestAnimationFrame(step);
    else if (end) end();
  };
  eye.frame = requestAnimationFrame(step);
};

const eyeIntro = (overlay, immediate = false) => {
  if (overlay.zyoEye) return overlay.zyoEye;
  overlay.style.transition = 'none';
  overlay.style.background = 'transparent';
  overlay.style.webkitBackdropFilter = 'none';
  overlay.style.backdropFilter = 'none';
  const text = content(overlay);
  const vignette = document.createElement('div');
  vignette.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse, transparent 26%, rgb(0 0 0 / 42%) 58%, black)';
  const cover = document.createElement('div');
  cover.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:#000';
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const path = (attrs) => {
    const node = document.createElementNS(SVG, 'path');
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    svg.append(node);
    return node;
  };
  const eye = {
    overlay,
    exiting: false,
    top: path({ fill: '#000' }),
    bottom: path({ fill: '#000' }),
    lashTop: path({ fill: 'none', stroke: 'rgb(255 255 255 / 20%)', 'stroke-linecap': 'round', 'stroke-width': '0.22' }),
    lashBottom: path({ fill: 'none', stroke: 'rgb(255 255 255 / 14%)', 'stroke-linecap': 'round', 'stroke-width': '0.18' }),
  };
  overlay.zyoEye = eye;
  eyeDraw(eye, immediate ? [50, 31, 0.12, 0.06] : EYE_SHUT);
  overlay.prepend(...(immediate ? [vignette, svg] : [vignette, cover, svg]));
  if (text) {
    text.style.filter = 'drop-shadow(0 2px 18px rgba(0,0,0,0.95))';
    if (getComputedStyle(text).position === 'static') text.style.position = 'relative';
  }
  if (immediate) return eye;
  play(cover, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 120, easing: EASE }).then(() => cover.remove());
  if (text) text.animate([
    { opacity: 0, translate: '0 12px', filter: `${LITE ? 'blur(0px)' : 'blur(8px)'} drop-shadow(0 2px 18px rgba(0,0,0,0.95))` },
    { opacity: 1, translate: '0 0', filter: 'blur(0px) drop-shadow(0 2px 18px rgba(0,0,0,0.95))' },
  ], { duration: 720, delay: 650, easing: EASE, fill: 'both' });
  eyeTween(eye, [EYE_SHUT, EYE_SHUT, [50, 25, 0.24, 0.16], EYE_OPEN], [0, 0.27, 0.67, 1], 1560, EYE_EASE, {
    end: () => setTimeout(() => {
      if (eye.exiting) return;
      if (LITE) {
        eyeTween(eye, [eye.state, [50, 31, 0.12, 0.06]], [0, 1], 180, EYE_EASE);
        return;
      }
      eyeTween(eye, [EYE_OPEN, EYE_OPEN, [50, 50, 0.02, 0.01], [50, 50, 0.02, 0.01], [50, 25, 0.18, 0.1], EYE_OPEN], [0, 0.55, 0.65, 0.7, 0.85, 1], 3200, EYE_IN_OUT, { repeat: true, repeatDelay: 560 });
    }, 100),
  });
  return eye;
};

const eyeExit = (eye) => {
  eye.exiting = true;
  eyeTween(eye, [eye.state, [50, 50, 0.34, 0.26], [-12, -28, 0, 0]], [0, 0.5, 1], 900, EYE_EASE);
};

const EXITS = {
  async dissolve(overlay, reveal) {
    reveal();
    await play(overlay, [
      { opacity: 1, scale: '1', filter: blur(0) },
      { opacity: 0, scale: '1.05', filter: blur(24) },
    ], { duration: 700, easing: IN_OUT });
  },
  async split(overlay, reveal) {
    const split = halves(overlay, true, 700, IN_OUT);
    reveal();
    await split.open();
  },
  async slash(overlay, reveal, color) {
    const split = halves(overlay, true, 400, IN_OUT);
    slashLayer(color);
    setTimeout(() => split.nodes.forEach((node) => {
      const text = content(node);
      if (text) play(text, [{ opacity: 1 }, { opacity: 0 }], { duration: 120 });
    }), 180);
    await wait(510);
    reveal();
    await split.open();
    await wait(80);
  },
  async focus(overlay, reveal) {
    const text = content(overlay);
    if (text) play(text, [{ opacity: 1, scale: '1', filter: blur(0) }, { opacity: 0, scale: '0.84', filter: blur(4) }], { duration: 220, easing: EASE_IN });
    reveal();
    await play(overlay, [
      { opacity: 1, scale: '1', filter: blur(0) },
      { opacity: 0, scale: '1.04', filter: blur(18) },
    ], { duration: 550, easing: IN_OUT });
  },
  async blink(overlay, reveal) {
    const eye = eyeIntro(overlay, true);
    eyeExit(eye);
    const text = content(overlay);
    if (text) {
      text.getAnimations().forEach((animation) => animation.cancel());
      play(text, [
        { opacity: 1, translate: '0 0', filter: 'blur(0px) drop-shadow(0 2px 18px rgba(0,0,0,0.95))' },
        { opacity: 0, translate: '0 -8px', filter: `${LITE ? 'blur(0px)' : 'blur(8px)'} drop-shadow(0 2px 18px rgba(0,0,0,0.95))` },
      ], { duration: 220, easing: EASE_IN });
    }
    setTimeout(reveal, 450);
    await play(overlay, [{ opacity: 1 }, { opacity: 0 }], { duration: 350, delay: 500, easing: IN_OUT });
  },
  async iris(overlay, reveal) {
    const text = content(overlay);
    if (text) play(text, [{ opacity: 1, scale: '1' }, { opacity: 0, scale: '0.7' }], { duration: 450, easing: IN_OUT });
    reveal();
    await play(overlay, [
      { clipPath: 'circle(75% at 50% 50%)' },
      { clipPath: 'circle(0% at 50% 50%)' },
    ], { duration: 700, easing: IN_OUT });
  },
  async warp(overlay, reveal) {
    const text = content(overlay);
    if (text) play(text, [{ opacity: 1, scale: '1', filter: blur(0) }, { opacity: 0, scale: '2.6', filter: blur(6) }], { duration: 450, easing: EASE_IN });
    reveal();
    await play(overlay, [
      { opacity: 1, scale: '1' },
      { opacity: 0, scale: '1.15' },
    ], { duration: 620, easing: IN_OUT });
  },
  async terminal(overlay, reveal) {
    const shell = overlay.zyoTerminal;
    if (!shell) return EXITS.dissolve(overlay, reveal);
    shell.print('$ ', 'enter', '#fafafa');
    shell.print('', 'access granted', '#4ade80');
    await wait(320);
    reveal();
    await play(shell.box, [
      { scale: '1 1', opacity: 1 },
      { scale: '1 0.012', opacity: 1, offset: 0.5 },
      { scale: '0 0.012', opacity: 0 },
    ], { duration: 380, easing: IN_OUT });
    await play(overlay, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: IN_OUT });
  },
  async terminal_v2(overlay, reveal) {
    const log = overlay.zyoTerminalV2;
    if (!log) return EXITS.dissolve(overlay, reveal);
    play(log, [{ opacity: 1, translate: '-50% -50%' }, { opacity: 0, translate: '-50% calc(-50% - 8px)' }], { duration: 420, easing: EASE });
    setTimeout(reveal, 160);
    await play(overlay, [{ opacity: 1 }, { opacity: 0 }], { duration: 520, delay: 160, easing: EASE });
  },
};

const MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace';

const mono = (node) => {
  if (!document.getElementById('zyo-enter-mono')) {
    const style = document.createElement('style');
    style.id = 'zyo-enter-mono';
    style.textContent = `[data-zyo-mono],[data-zyo-mono] *{font-family:${MONO}!important}`;
    document.head.append(style);
  }
  node.dataset.zyoMono = '';
  return node;
};

const enterLines = (overlay) => {
  const text = content(overlay);
  if (text) text.style.visibility = 'hidden';
  const pick = (selector) => (text?.querySelector(selector)?.textContent || '').trim();
  return { text, title: pick('.enter_screen_title'), subtitle: pick('.enter_screen_subtitle') };
};

const terminalIntro = (overlay) => {
  const { title, subtitle } = enterLines(overlay);
  const name = overlay.dataset.zyoEnterName || decodeURIComponent(location.pathname.split('/').filter(Boolean)[0] || 'guest');
  const box = document.createElement('div');
  box.style.cssText = `position:absolute;top:50%;left:50%;width:min(92vw,560px);translate:-50% -50%;background:rgba(9,9,11,.94);border:1px solid rgba(255,255,255,.1);border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.6);overflow:hidden;font-family:${MONO};text-align:left;pointer-events:none`;
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;align-items:center;gap:7px;padding:11px 14px;border-bottom:1px solid rgba(255,255,255,.07);color:#71717a;font-size:1.2rem';
  ['#ff5f57', '#febc2e', '#28c840'].forEach((color) => {
    const dot = document.createElement('span');
    dot.style.cssText = `width:11px;height:11px;border-radius:50%;background:${color}`;
    bar.append(dot);
  });
  const label = document.createElement('span');
  label.style.cssText = 'margin-left:8px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis';
  label.textContent = `zyo — ~/${name}`;
  bar.append(label);
  const body = document.createElement('div');
  body.style.cssText = 'padding:16px 18px 20px;min-height:200px;color:#a1a1aa;font-size:1.4rem;line-height:1.7;overflow-wrap:anywhere;white-space:pre-wrap';
  box.append(bar, body);
  overlay.append(mono(box));
  box.animate([{ opacity: 0, scale: '0.96' }, { opacity: 1, scale: '1' }], { duration: 420, easing: EASE });
  const caret = document.createElement('span');
  caret.textContent = '▋';
  caret.style.color = '#fafafa';
  caret.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, iterations: Infinity, easing: 'steps(2, jump-none)' });
  const print = (prompt, value, color, weight = 400) => {
    const line = document.createElement('div');
    const mark = document.createElement('span');
    mark.textContent = prompt;
    mark.style.color = '#4ade80';
    const out = document.createElement('span');
    out.textContent = value;
    out.style.cssText = `color:${color};font-weight:${weight}`;
    line.append(mark, out, caret);
    body.append(line);
    return out;
  };
  const script = [
    ['$ ', `zyo connect ${name}`, '#fafafa', 400, true],
    ['', `resolving zyo.lol/${name} ...`, '#71717a'],
    ['', '✓ profile found', '#4ade80'],
    ['', '✓ assets loaded', '#4ade80'],
    ['$ ', 'cat welcome.txt', '#fafafa', 400, true],
    title && ['', title, '#fafafa', 700],
    subtitle && ['', subtitle, '#a1a1aa'],
    ['', ' ', '#a1a1aa'],
    title.toLowerCase() !== 'click to enter' && ['', 'click anywhere to enter', '#71717a'],
  ].filter(Boolean);
  let index = 0;
  let timer = 0;
  const release = gate(overlay);
  const next = () => {
    if (index >= script.length) {
      release();
      return;
    }
    const [prompt, value, color, weight, typed] = script[index++];
    if (!typed || REDUCED) {
      print(prompt, value, color, weight);
      timer = setTimeout(next, REDUCED ? 0 : 140);
      return;
    }
    const out = print(prompt, '', color, weight);
    let count = 0;
    const type = () => {
      out.textContent = value.slice(0, ++count);
      timer = count < value.length ? setTimeout(type, 38) : setTimeout(next, 260);
    };
    timer = setTimeout(type, 260);
  };
  timer = setTimeout(next, 380);
  overlay.zyoTerminal = { box, print };
  overlay.zyoStop = () => {
    clearTimeout(timer);
    release();
  };
};

const terminalV2Intro = (overlay) => {
  const { title, subtitle } = enterLines(overlay);
  const name = overlay.dataset.zyoEnterName || decodeURIComponent(location.pathname.split('/').filter(Boolean)[0] || 'guest');
  const custom = title && title.toLowerCase() !== 'click to enter';
  overlay.style.backdropFilter = 'none';
  overlay.style.webkitBackdropFilter = 'none';
  overlay.style.background = '#090a0b';
  const log = document.createElement('div');
  log.style.cssText = 'position:absolute;top:50%;left:50%;translate:-50% -50%;display:flex;flex-direction:column;align-items:flex-start;width:min(420px,calc(100vw - 40px));color:#d9dedb;font-size:1.3rem;line-height:1.6;text-align:left;pointer-events:none';
  const lines = [
    [`${name} — ~/zyo.lol`, 'color:#8d9c9b;font-size:1.1rem;opacity:.7;margin-bottom:14px'],
    ['connecting...', '', true],
    [`resolving zyo.lol/${name} ...`, 'color:#8d9c9b'],
    ['✓ handshake ok', 'color:#71c982', false, 1],
    ['✓ profile found', 'color:#71c982'],
    ['✓ assets loaded', 'color:#71c982'],
    ['cat welcome.txt', '', true],
    [custom ? title : `hi, i'm ${name}.`, 'font-weight:600'],
    subtitle && [subtitle, 'color:#8d9c9b'],
  ].filter(Boolean);
  let step = 0;
  lines.forEach(([text, css, prompt, skip]) => {
    step += skip || 0;
    const line = document.createElement('p');
    line.style.cssText = `margin:0;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${css}`;
    if (prompt) {
      const mark = document.createElement('b');
      mark.textContent = '$ ';
      mark.style.cssText = 'font-weight:400;color:#71c982';
      line.append(mark);
    }
    line.append(text);
    log.append(line);
    if (!REDUCED) line.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 420, delay: step * 240 + 200, easing: EASE, fill: 'backwards' });
    step += 1;
  });
  const button = document.createElement('p');
  button.style.cssText = 'display:inline-flex;align-items:center;min-height:44px;margin:6px 0 0;color:#8d9c9b';
  button.textContent = 'click anywhere to enter';
  const caret = document.createElement('span');
  caret.style.cssText = 'display:inline-block;width:.6em;height:1.15em;margin-left:2px;background:#d9dedb';
  caret.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, iterations: Infinity, easing: 'steps(2, jump-none)' });
  button.append(caret);
  log.append(button);
  const ready = REDUCED ? 0 : step * 240 + 200;
  if (!REDUCED) button.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 420, delay: ready, easing: EASE, fill: 'backwards' });
  overlay.append(mono(log));
  const release = gate(overlay);
  const timer = setTimeout(release, ready);
  overlay.zyoTerminalV2 = log;
  overlay.zyoStop = () => {
    clearTimeout(timer);
    release();
  };
};

const liquidIntro = (overlay) => {
  const text = content(overlay);
  if (!text) return;
  text.style.fontFamily = 'Georgia, "Times New Roman", serif';
  text.querySelectorAll('.enter_screen_title, .enter_screen_subtitle').forEach((node) => {
    node.style.fontFamily = 'inherit';
    node.style.textShadow = '0 0 2px #fff, 0 0 14px rgba(255,255,255,.55), 0 0 32px rgba(255,255,255,.25)';
  });
  const title = text.querySelector('.enter_screen_title');
  if (title) title.style.fontWeight = '700';
  if (REDUCED) return;
  const fonts = ['Georgia, serif', '"Courier New", monospace', 'Impact, sans-serif', '"Brush Script MT", cursive', '"Trebuchet MS", sans-serif', '"Comic Sans MS", cursive', '"Lucida Console", monospace', 'Papyrus, fantasy', '"Times New Roman", serif', 'Verdana, sans-serif'];
  let i = 0;
  const timer = setInterval(() => {
    if (!overlay.isConnected) {
      clearInterval(timer);
      return;
    }
    i = (i + 1) % fonts.length;
    text.style.fontFamily = fonts[i];
  }, 160);
};

const CLOCK_DIGITS = [
  'M60 26C86 26 97 47 97 75C97 103 86 124 60 124C34 124 23 103 23 75C23 47 34 26 60 26Z',
  'M36 50Q56 44 70 26V124',
  'M27 54C27 14 91 16 91 54C91 78 58 98 29 124H93',
  'M31 38C46 20 88 22 88 49C88 66 74 73 60 73C78 73 93 82 93 99C93 128 44 132 27 110',
  'M84 124V26L10 97H104',
  'M88 26H40L34 72C54 56 93 62 93 94C93 126 48 132 27 110',
  'M84 28C46 32 24 58 24 90A36 34 0 1 0 96 90A36 34 0 0 0 26 80',
  'M27 26H93C74 56 60 88 53 124',
  'M52 72A23 23 0 0 1 52 26H68A23 23 0 0 1 68 72H52M50 72A26 26 0 0 0 50 124H70A26 26 0 0 0 70 72',
  'M36 122C74 118 96 92 96 60A36 34 0 1 0 24 60A36 34 0 0 0 94 70',
];
const CLOCK_TILT = [3.4, -3, 0, -1.8, 0.8];

const clockTint = (raw) => {
  const hex = /^#[0-9a-f]{6}$/i.test(raw || '') ? raw : '#aeb1b8';
  const base = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  const mix = (from, to, amount) => from.map((value) => Math.round(value + (to - value) * amount));
  const luma = base[0] * 0.299 + base[1] * 0.587 + base[2] * 0.114;
  const light = luma < 90 ? mix(base, 255, (90 - luma) / (255 - luma)) : base;
  const css = (value) => `rgb(${value.join(',')})`;
  return { light: css(light), dark: css(mix(light, 0, 0.64)), glow: css(mix(light, 255, 0.9)), edge: css(mix(light, 255, 0.55)) };
};

const clockJelly = (d) => {
  const probe = document.createElementNS(SVG, 'path');
  const parts = d.split(/(?=M)/).map((part) => {
    probe.setAttribute('d', part);
    const length = probe.getTotalLength();
    const count = Math.round(length / 6);
    const points = Array.from({ length: count + 1 }, (_, index) => {
      const point = probe.getPointAtLength(length * index / count);
      return { hx: point.x, hy: point.y, x: 0, y: 0, vx: 0, vy: 0 };
    });
    points.forEach((node, index) => { node.links = [points[index - 1], points[index + 1]].filter(Boolean); });
    return { points, end: part.endsWith('Z') ? 'Z' : '' };
  });
  const nodes = parts.flatMap((part) => part.points);
  parts.flatMap(({ points }) => [points[0], points[points.length - 1]]).forEach((tip) => {
    const apart = (node) => Math.hypot(node.hx - tip.hx, node.hy - tip.hy);
    const near = nodes.filter((node) => node !== tip && !tip.links.some((link) => link === node || link.links.includes(node)) && apart(node) < 16).sort((a, b) => apart(a) - apart(b))[0];
    if (!near) return;
    tip.links.push(near);
    near.links.push(tip);
  });
  return { parts, nodes };
};

const jellyPush = (node, x, y, touch, dt) => {
  if (!touch) return;
  const dx = x + node.x - touch.x;
  const dy = y + node.y - touch.y;
  const near = Math.exp(-(dx * dx + dy * dy) / 2600) * dt;
  node.vx += (dx * 42 + touch.vx * 3.2) * near;
  node.vy += (dy * 42 + touch.vy * 3.2) * near;
};

const clockSquish = (overlay, slots) => {
  const colon = [...slots[2].children].map((node) => ({ node, x: 0, y: 0, vx: 0, vy: 0 }));
  let pointer = null;
  let before = null;
  let last = 0;
  let frame = 0;
  let beat = -1;
  const move = (event) => { pointer = [event.clientX, event.clientY]; };
  const leave = () => { pointer = before = null; };
  overlay.addEventListener('pointermove', move);
  ['pointerleave', 'pointerup', 'pointercancel'].forEach((type) => overlay.addEventListener(type, leave));
  const local = (node, tilt, dt) => {
    if (!pointer) return null;
    const box = node.getBoundingClientRect();
    const unit = parseFloat(getComputedStyle(node).fontSize) / 120;
    const turn = -tilt * Math.PI / 180;
    const spin = (x, y) => [(x * Math.cos(turn) - y * Math.sin(turn)) / unit, (x * Math.sin(turn) + y * Math.cos(turn)) / unit];
    const [x, y] = spin(pointer[0] - box.left - box.width / 2, pointer[1] - box.top - box.height / 2);
    const [vx, vy] = before ? spin(pointer[0] - before[0], pointer[1] - before[1]).map((value) => Math.max(-900, Math.min(900, value / dt))) : [0, 0];
    return { x, y, vx, vy };
  };
  const step = (now) => {
    if (!overlay.isConnected) return;
    frame = requestAnimationFrame(step);
    const span = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const time = now / 1000;
    const rounds = Math.ceil(span / 0.008);
    const dt = span / rounds;
    const drag = pointer ? 8 : 5.5;
    const nudge = Math.floor(time / 0.13) % 30;
    const hop = nudge !== beat ? nudge : -1;
    beat = nudge;
    slots.forEach((slot, index) => {
      if (index === 2) return;
      const touch = local(slot, CLOCK_TILT[index], span);
      if (touch) {
        touch.x += 60;
        touch.y += 75;
      }
      const swell = 0.02 * Math.sin(time * 2.3 + index * 1.1);
      const path = slot.lastElementChild.firstElementChild;
      const { parts, nodes } = slot.zyoJelly;
      if (hop === index) nodes.forEach((node) => {
        node.vx += (node.hx - 60) * 1.5;
        node.vy += (124 - node.hy) * 1.5;
      });
      for (let round = 0; round < rounds; round++) {
        nodes.forEach((node) => {
          node.ax = node.links.reduce((sum, link) => sum + link.x - node.x, 0) * 4200 - node.x * 150 - node.vx * drag;
          node.ay = node.links.reduce((sum, link) => sum + link.y - node.y, 0) * 4200 - node.y * 150 - node.vy * drag;
          jellyPush(node, node.hx, node.hy, touch, dt);
        });
        nodes.forEach((node) => {
          node.vx += node.ax * dt;
          node.vy += node.ay * dt;
          node.x += node.vx * dt;
          node.y += node.vy * dt;
        });
      }
      const d = parts.map(({ points, end }) => {
        const line = points.map((node) => [
          node.hx + node.x + (node.hx - 60) * swell + Math.sin(time * 2.9 + node.hy * 0.035 + index) * 1.3,
          node.hy + node.y + (124 - node.hy) * swell,
        ]);
        const spot = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
        const curve = line.slice(1, -1).map((point, k) => `Q${spot(point)} ${spot([(point[0] + line[k + 2][0]) / 2, (point[1] + line[k + 2][1]) / 2])}`).join('');
        return `M${spot(line[0])}${curve}L${spot(line[line.length - 1])}${end}`;
      }).join('');
      path.setAttribute('d', d);
    });
    const touch = local(slots[2], 0, span);
    colon.forEach((dot, index) => {
      if (hop === 2) dot.vy += index ? 60 : 110;
      for (let round = 0; round < rounds; round++) {
        jellyPush(dot, 0, index ? 38 : -38, touch, dt);
        dot.vx -= (dot.x * 150 + dot.vx * drag) * dt;
        dot.vy -= (dot.y * 150 + dot.vy * drag) * dt;
        dot.x += dot.vx * dt;
        dot.y += dot.vy * dt;
      }
      const squash = Math.max(-0.22, Math.min(0.22, (Math.abs(dot.vx) - Math.abs(dot.vy)) / 900 + 0.03 * Math.sin(time * 2.6 + index * 2)));
      dot.node.style.transform = `translate(${(dot.x / 120).toFixed(4)}em,${(dot.y / 120).toFixed(4)}em) scale(${(1 + squash).toFixed(3)},${(1 - squash).toFixed(3)}) rotate(0.02deg)`;
    });
    before = pointer;
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
};

const clockIntro = (overlay) => {
  const text = content(overlay);
  if (!text) return false;
  overlay.style.background = '#000';
  overlay.style.webkitBackdropFilter = 'none';
  overlay.style.backdropFilter = 'none';
  text.style.width = 'min(96vw, 1000px)';
  text.querySelectorAll('.enter_screen_title, .enter_screen_subtitle').forEach((node, index) => {
    node.style.fontSize = 'clamp(14px, 1.5vw, 17px)';
    node.style.fontWeight = '500';
    node.style.color = `rgba(255,255,255,${index ? '.42' : '.62'})`;
    node.style.margin = index ? '4px 0 0' : '0';
  });
  const clock = document.createElement('div');
  clock.setAttribute('aria-hidden', 'true');
  clock.style.cssText = 'display:flex;align-items:center;justify-content:center;font-size:min(23vw,30vh,230px);isolation:isolate';
  const slots = CLOCK_TILT.map((tilt, index) => {
    const slot = document.createElement('div');
    if (index === 2) {
      slot.style.cssText = 'position:relative;z-index:3;flex:none;display:flex;flex-direction:column;gap:.32em;margin:0 -.16em';
      slot.innerHTML = '<i></i><i></i>';
      [...slot.children].forEach((dot) => { dot.style.cssText = 'display:block;width:.32em;height:.32em;border-radius:50%;box-shadow:0 .03em .11em rgba(0,0,0,.75)'; });
    } else {
      const light = index === 1 || index === 4;
      slot.style.cssText = `position:relative;flex:none;width:1em;height:1.25em;margin-left:${light ? '-.23em' : '0'};transform:rotate(${tilt}deg);mix-blend-mode:screen`;
    }
    clock.append(slot);
    return slot;
  });
  overlay.zyoTint = (raw) => {
    const tint = clockTint(raw);
    slots.forEach((slot, index) => {
      if (index === 2) [...slot.children].forEach((dot) => { dot.style.background = `radial-gradient(circle at 36% 30%,#fff,${tint.glow} 52%,${tint.edge})`; });
      else slot.style.color = index === 1 || index === 4 ? tint.light : tint.dark;
    });
  };
  overlay.zyoTint(window.zyoEnterTint);
  if (text.childElementCount) clock.style.marginBottom = 'clamp(20px,4vh,40px)';
  text.prepend(clock);
  const digits = slots.filter((slot, index) => index !== 2);
  let shown = '';
  const draw = () => {
    const now = new Date();
    const next = [now.getHours(), now.getMinutes()].map((value) => String(value).padStart(2, '0')).join('');
    digits.forEach((slot, index) => {
      if (shown[index] === next[index]) return;
      const old = slot.lastElementChild;
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('viewBox', '0 0 120 150');
      svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible';
      svg.innerHTML = `<path d="${CLOCK_DIGITS[next[index]]}" fill="none" stroke="currentColor" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>`;
      slot.append(svg);
      slot.zyoJelly = clockJelly(CLOCK_DIGITS[next[index]]);
      if (!old) return;
      if (REDUCED) {
        old.remove();
        return;
      }
      play(svg, [{ opacity: 0, scale: '.8' }, { opacity: 1, scale: '1' }], { duration: 520, easing: EASE });
      play(old, [{ opacity: 1, scale: '1' }, { opacity: 0, scale: '1.12' }], { duration: 320, easing: IN_OUT }).then(() => old.remove());
    });
    shown = next;
  };
  draw();
  const timer = setInterval(() => (overlay.isConnected ? draw() : clearInterval(timer)), 1000);
  overlay.zyoStop = () => clearInterval(timer);
  if (REDUCED) return;
  const still = clockSquish(overlay, slots);
  overlay.zyoStop = () => {
    clearInterval(timer);
    still();
  };
  slots.forEach((slot, index) => slot.animate([{ opacity: 0, scale: '.86' }, { opacity: 1, scale: '1' }], { duration: 780, delay: Math.abs(index - 2) * 70, easing: EASE, fill: 'backwards' }));
  [...text.children].slice(1).forEach((node) => node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 420, easing: 'ease', fill: 'backwards' }));
};

const INTROS = { clock: clockIntro, blink: (overlay) => !REDUCED && eyeIntro(overlay), terminal: terminalIntro, terminal_v2: terminalV2Intro, liquid: liquidIntro };

let lastPoint = null;
addEventListener('pointerdown', (event) => { lastPoint = [event.clientX, event.clientY]; }, true);

const gate = (overlay) => {
  const block = (event) => event.stopImmediatePropagation();
  const cursor = overlay.style.cursor;
  overlay.addEventListener('click', block, true);
  overlay.style.cursor = 'default';
  return () => {
    overlay.removeEventListener('click', block, true);
    overlay.style.cursor = cursor;
  };
};

const frames = (draw) => new Promise((resolve) => {
  const start = performance.now();
  const step = (now) => (draw(now - start) ? requestAnimationFrame(step) : resolve());
  requestAnimationFrame(step);
});

const lift = (text) => {
  if (text && getComputedStyle(text).position === 'static') text.style.position = 'relative';
};

const sampleText = (root, step) => {
  const box = root.getBoundingClientRect();
  const left = Math.max(0, Math.floor(box.left));
  const top = Math.max(0, Math.floor(box.top));
  const width = Math.min(innerWidth, Math.ceil(box.right)) - left;
  const height = Math.min(innerHeight, Math.ceil(box.bottom)) - top;
  if (width <= 0 || height <= 0) return { particles: [], hide: [] };
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'middle';
  const range = document.createRange();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const hide = new Set();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const style = getComputedStyle(node.parentElement);
    if (style.visibility === 'hidden' || !node.textContent.trim()) continue;
    hide.add(node.parentElement);
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.fillStyle = style.color;
    let offset = 0;
    for (const char of node.textContent) {
      if (char.trim()) {
        range.setStart(node, offset);
        range.setEnd(node, offset + char.length);
        const rect = range.getBoundingClientRect();
        if (rect.width) ctx.fillText(char, rect.left - left, rect.top - top + rect.height / 2);
      }
      offset += char.length;
    }
  }
  const { data } = ctx.getImageData(0, 0, width, height);
  const particles = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const index = (y * width + x) * 4;
      if (data[index + 3] < 110) continue;
      const along = x / width;
      particles.push({
        x: left + x,
        y: top + y,
        color: `rgb(${data[index]},${data[index + 1]},${data[index + 2]})`,
        delay: along * 480 + Math.random() * 160,
        life: 600 + Math.random() * 420,
        vx: 30 + Math.random() * 130,
        vy: -(20 + Math.random() * 120),
        wave: Math.random() * Math.PI * 2,
      });
    }
  }
  return { particles, hide: [...hide] };
};

const shatterPoint = (a, r, cx, cy, aspect) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r * aspect];

const clipPathSupported = typeof CSS !== 'undefined' && CSS.supports('clip-path', "path('M0 0h1v1z')");

const GLITCH_SPLIT = 'drop-shadow(-2px 0 rgba(255,0,80,.6)) drop-shadow(2px 0 rgba(0,229,255,.6))';

const glitchIntro = (overlay) => {
  if (REDUCED) return false;
  const text = content(overlay);
  if (!text) return false;
  const scan = document.createElement('div');
  scan.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 3px)';
  overlay.prepend(scan);
  lift(text);
  text.style.filter = GLITCH_SPLIT;
  let timer = 0;
  const burst = () => {
    const keys = [];
    const count = 5 + Math.floor(Math.random() * 4);
    for (let k = 0; k < count; k++) {
      const top = Math.random() * 80;
      const size = 8 + Math.random() * 30;
      const shift = 2 + Math.random() * 9;
      keys.push({
        translate: `${((Math.random() - 0.5) * 26).toFixed(1)}px ${((Math.random() - 0.5) * 4).toFixed(1)}px`,
        clipPath: Math.random() < 0.5 ? `inset(${top.toFixed(1)}% 0 ${Math.max(0, 100 - top - size).toFixed(1)}% 0)` : 'inset(0 0 0 0)',
        filter: `drop-shadow(${-shift}px 0 rgba(255,0,80,.85)) drop-shadow(${shift}px 0 rgba(0,229,255,.85))`,
        easing: 'steps(1, end)',
      });
    }
    keys.push({ translate: '0 0', clipPath: 'inset(0 0 0 0)', filter: GLITCH_SPLIT });
    text.animate(keys, { duration: 170 + Math.random() * 190 });
    if (Math.random() < 0.45) {
      const bar = document.createElement('div');
      bar.style.cssText = `position:absolute;left:0;right:0;top:${(Math.random() * 92).toFixed(1)}%;height:${(1 + Math.random() * 6).toFixed(1)}%;pointer-events:none;background:rgba(255,255,255,.07);mix-blend-mode:screen`;
      overlay.append(bar);
      bar.animate([{ translate: '-3% 0', opacity: 1 }, { translate: '4% 0', opacity: 0.6, easing: 'steps(1, end)' }, { translate: '0 0', opacity: 0 }], { duration: 220, fill: 'forwards' }).finished.then(() => bar.remove(), () => bar.remove());
    }
    timer = setTimeout(burst, 900 + Math.random() * 1900);
  };
  timer = setTimeout(burst, 450);
  overlay.zyoStop = () => clearTimeout(timer);
};

const hyperIntro = (overlay) => {
  if (REDUCED) return false;
  const text = content(overlay);
  lift(text);
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  overlay.prepend(canvas);
  canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: EASE });
  const ratio = Math.min(devicePixelRatio || 1, 1.5);
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  const resize = () => {
    width = overlay.clientWidth || innerWidth;
    height = overlay.clientHeight || innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  resize();
  addEventListener('resize', resize);
  const star = (z = Math.random()) => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: 0.05 + z * 0.95 });
  const stars = Array.from({ length: LITE ? 170 : 380 }, () => star());
  const state = { speed: 0.07, warp: 0 };
  let last = performance.now();
  const tick = (now) => {
    if (!overlay.isConnected || overlay.style.display === 'none') {
      removeEventListener('resize', resize);
      return;
    }
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const focal = Math.max(width, height) * 0.5;
    const cx = width / 2;
    const cy = height / 2;
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    stars.forEach((item, index) => {
      const previous = item.z;
      item.z -= state.speed * dt;
      const x = cx + (item.x / item.z) * focal;
      const y = cy + (item.y / item.z) * focal;
      if (item.z <= 0.02 || x < -50 || x > width + 50 || y < -50 || y > height + 50) {
        stars[index] = star(1);
        return;
      }
      const near = 1 - item.z;
      ctx.strokeStyle = `rgba(255,255,255,${Math.min(1, near * 1.3 + 0.08).toFixed(3)})`;
      ctx.lineWidth = near * 2.2 + 0.4;
      const tail = previous + (state.speed * dt) * (state.warp * 14);
      ctx.beginPath();
      ctx.moveTo(cx + (item.x / tail) * focal, cy + (item.y / tail) * focal);
      ctx.lineTo(x + 0.01, y);
      ctx.stroke();
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  overlay.zyoHyper = state;
};

const loadingIntro = (overlay) => {
  const text = content(overlay);
  if (!text) return false;
  const title = (text.querySelector('.enter_screen_title')?.textContent || '').trim();
  const track = document.createElement('div');
  track.style.cssText = 'position:relative;flex:none;width:min(70vw,320px);height:3px;margin:24px auto 0;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden';
  const fill = document.createElement('div');
  fill.style.cssText = 'position:absolute;inset:0;border-radius:inherit;background:#fafafa;transform-origin:left;scale:0 1';
  track.append(fill);
  const label = mono(document.createElement('div'));
  label.style.cssText = 'margin-top:12px;color:#71717a;font-size:1.25rem;letter-spacing:.04em';
  label.textContent = '0%';
  text.append(track, label);
  const release = gate(overlay);
  const points = [[0, 0], [380, 0], [780, 18 + Math.random() * 14], [980, 34 + Math.random() * 8], [1420, 52 + Math.random() * 10], [1640, 70 + Math.random() * 10], [2100, 92], [2350, 100]];
  const ease = bezier(0.22, 1, 0.36, 1);
  let alive = true;
  frames((elapsed) => {
    if (!alive) return false;
    let index = 1;
    while (index < points.length - 1 && elapsed > points[index][0]) index++;
    const [t0, v0] = points[index - 1];
    const [t1, v1] = points[index];
    const value = elapsed >= points[points.length - 1][0] ? 100 : v0 + (v1 - v0) * ease(Math.min(Math.max((elapsed - t0) / (t1 - t0), 0), 1));
    fill.style.scale = `${value / 100} 1`;
    label.textContent = `${Math.round(value)}%`;
    if (value < 100) return true;
    label.textContent = title.toLowerCase() === 'click to enter' ? 'ready' : 'click anywhere to enter';
    fill.animate([{ boxShadow: '0 0 0 rgba(255,255,255,0)' }, { boxShadow: '0 0 18px rgba(255,255,255,.9)' }, { boxShadow: '0 0 8px rgba(255,255,255,.4)' }], { duration: 600, easing: EASE, fill: 'forwards' });
    release();
    return false;
  });
  overlay.zyoLoading = { track };
  overlay.zyoStop = () => {
    alive = false;
    release();
  };
};

Object.assign(INTROS, { glitch: glitchIntro, hyperspace: hyperIntro, loading: loadingIntro });

Object.assign(EXITS, {
  async disintegrate(overlay, reveal) {
    const text = content(overlay);
    if (!text) return EXITS.dissolve(overlay, reveal);
    const step = LITE ? 3 : 2;
    const { particles, hide } = sampleText(text, step);
    hide.forEach((node) => { node.style.visibility = 'hidden'; });
    text.querySelectorAll('img').forEach((image) => play(image, [{ opacity: 1, filter: blur(0) }, { opacity: 0, filter: blur(6) }], { duration: 600, easing: IN_OUT }));
    const canvas = layer().appendChild(document.createElement('canvas'));
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    canvas.style.cssText = 'position:absolute;inset:0';
    const ctx = canvas.getContext('2d');
    setTimeout(reveal, 260);
    play(overlay, [{ opacity: 1 }, { opacity: 0 }], { duration: 800, delay: 260, easing: IN_OUT });
    const end = particles.reduce((max, item) => Math.max(max, item.delay + item.life), 0);
    await frames((elapsed) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let color = '';
      particles.forEach((item) => {
        const t = Math.min(Math.max((elapsed - item.delay) / item.life, 0), 1);
        if (t >= 1) return;
        const e = 1 - (1 - t) ** 2;
        if (item.color !== color) {
          color = item.color;
          ctx.fillStyle = color;
        }
        ctx.globalAlpha = 1 - t;
        const size = step * (1 - t * 0.5);
        ctx.fillRect(item.x + item.vx * e + Math.sin(item.wave + t * 6) * 6 * t, item.y + item.vy * e, size, size);
      });
      ctx.globalAlpha = 1;
      return elapsed < end;
    });
  },
  async glitch(overlay, reveal) {
    const rows = LITE ? 6 : 9;
    const edges = [0, ...Array.from({ length: rows - 1 }, () => Math.random()).sort(), 1];
    const slices = edges.slice(0, -1).map((top, index) => flatten(piece(overlay, `inset(${(top * 100).toFixed(2)}% 0 ${((1 - edges[index + 1]) * 100).toFixed(2)}% 0)`)));
    conceal(overlay);
    slices.forEach((slice) => {
      const text = content(slice);
      if (text) text.style.filter = 'drop-shadow(-3px 0 rgba(255,0,80,.85)) drop-shadow(3px 0 rgba(0,229,255,.85))';
      const keys = [];
      for (let k = 0; k <= 9; k++) {
        const wild = k > 5 ? 140 : 36;
        keys.push({ translate: `${k ? ((Math.random() - 0.5) * wild).toFixed(1) : 0}px 0`, opacity: k === 9 ? 0 : 0.65 + Math.random() * 0.35, easing: 'steps(1, end)' });
      }
      play(slice, keys, { duration: 520 });
    });
    setTimeout(reveal, 280);
    await wait(540);
  },
  async pixel(overlay, reveal) {
    if (!clipPathSupported) return EXITS.dissolve(overlay, reveal);
    const { width, height } = overlay.getBoundingClientRect();
    const size = Math.max(36, Math.round(Math.min(width, height) / (LITE ? 8 : 11)));
    const cols = Math.ceil(width / size);
    const rows = Math.ceil(height / size);
    const tiles = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        tiles.push({ x: col * size, y: row * size, at: ((col / cols) * 0.6 + (row / rows) * 0.4) * 560 + Math.random() * 170 });
      }
    }
    reveal();
    await frames((elapsed) => {
      let path = '';
      tiles.forEach((tile) => {
        const k = Math.min(Math.max((elapsed - tile.at) / 150, 0), 1);
        if (k >= 1) return;
        const side = k ? size * (1 - k) : size + 0.5;
        const offset = (size - side) / 2;
        path += `M${(tile.x + offset).toFixed(1)} ${(tile.y + offset).toFixed(1)}h${side.toFixed(1)}v${side.toFixed(1)}h${(-side).toFixed(1)}Z`;
      });
      const clip = path ? `path('${path}')` : 'inset(50%)';
      overlay.style.clipPath = clip;
      overlay.style.webkitClipPath = clip;
      return Boolean(path);
    });
  },
  async shatter(overlay, reveal) {
    const rect = overlay.getBoundingClientRect();
    const [px, py] = lastPoint || [rect.left + rect.width / 2, rect.top + rect.height / 2];
    const cx = Math.min(Math.max(((px - rect.left) / rect.width) * 100, 0), 100);
    const cy = Math.min(Math.max(((py - rect.top) / rect.height) * 100, 0), 100);
    const aspect = rect.width / rect.height;
    const count = LITE ? 6 : 8;
    const angles = Array.from({ length: count }, (_, i) => ((i + 0.5 + (Math.random() - 0.5) * 0.7) / count) * Math.PI * 2);
    const radii = angles.map(() => 12 + Math.random() * 16);
    const shards = [];
    const cracks = [];
    angles.forEach((a, i) => {
      const next = (i + 1) % count;
      const b = angles[next] + (next ? 0 : Math.PI * 2);
      const inner = shatterPoint(a, radii[i], cx, cy, aspect);
      const innerNext = shatterPoint(b, radii[next], cx, cy, aspect);
      shards.push([[cx, cy], inner, innerNext]);
      shards.push([inner, shatterPoint(a, 300, cx, cy, aspect), shatterPoint(b, 300, cx, cy, aspect), innerNext]);
      cracks.push(`M${cx} ${cy}L${inner.join(' ')}L${shatterPoint(a, 300, cx, cy, aspect).join(' ')}`, `M${inner.join(' ')}L${innerNext.join(' ')}`);
    });
    const crack = layer();
    crack.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%"><path d="${cracks.join('')}" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1.2" vector-effect="non-scaling-stroke"/></svg>`;
    crack.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 360, fill: 'forwards' });
    const nodes = shards.map((polygon) => {
      const node = flatten(piece(overlay, `polygon(${polygon.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(',')})`));
      return { node, polygon };
    });
    conceal(overlay);
    setTimeout(reveal, 160);
    await Promise.all(nodes.map(({ node, polygon }) => {
      const mx = polygon.reduce((sum, [x]) => sum + Math.min(Math.max(x, 0), 100), 0) / polygon.length;
      const my = polygon.reduce((sum, [, y]) => sum + Math.min(Math.max(y, 0), 100), 0) / polygon.length;
      const dx = mx - cx;
      const dy = (my - cy) / aspect;
      const length = Math.hypot(dx, dy) || 1;
      const push = 40 + Math.random() * 120;
      const moveX = (dx / length) * push;
      const moveY = (dy / length) * push + 280 + Math.random() * 420;
      const turn = (Math.random() - 0.5) * 70;
      node.style.transformOrigin = `${mx}% ${my}%`;
      return play(node, [
        { translate: '0 0', rotate: '0deg', opacity: 1 },
        { translate: `${(moveX * 0.1).toFixed(1)}px ${(moveY * 0.03).toFixed(1)}px`, rotate: `${(turn * 0.1).toFixed(1)}deg`, opacity: 1, offset: 0.15 },
        { translate: `${moveX.toFixed(1)}px ${moveY.toFixed(1)}px`, rotate: `${turn.toFixed(1)}deg`, opacity: 0 },
      ], { duration: 850 + Math.random() * 250, delay: 140 + Math.min(length, 100) * 1.2, easing: 'cubic-bezier(.45,0,.8,.4)' });
    }));
  },
  async hyperspace(overlay, reveal) {
    const state = overlay.zyoHyper;
    if (!state) return EXITS.warp(overlay, reveal);
    const text = content(overlay);
    if (text) play(text, [{ opacity: 1, scale: '1', filter: blur(0) }, { opacity: 1, scale: '0.55', filter: blur(0), offset: 0.55 }, { opacity: 0, scale: '0', filter: blur(3) }], { duration: 520, easing: EASE_IN });
    const from = state.speed;
    setTimeout(reveal, 600);
    play(overlay, [{ opacity: 1 }, { opacity: 0 }], { duration: 440, delay: 560, easing: IN_OUT });
    await frames((elapsed) => {
      const k = Math.min(elapsed / 720, 1);
      state.speed = from + 3.2 * k * k;
      state.warp = k;
      return elapsed < 1000;
    });
  },
  async loading(overlay, reveal) {
    const track = overlay.zyoLoading?.track;
    if (!track) return EXITS.focus(overlay, reveal);
    track.style.overflow = 'visible';
    play(track, [{ scale: '1 1', opacity: 1 }, { scale: '1.5 1', opacity: 1, offset: 0.4 }, { scale: '2.4 0', opacity: 0 }], { duration: 460, easing: IN_OUT });
    setTimeout(reveal, 220);
    const text = content(overlay);
    if (text) play(text, [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -10px' }], { duration: 420, delay: 160, easing: IN_OUT });
    await play(overlay, [{ opacity: 1 }, { opacity: 0 }], { duration: 460, delay: 220, easing: IN_OUT });
  },
});

const SIGN_PAPER = 'padding:20px 26px 14px;border-radius:16px;background:linear-gradient(160deg,#f7f2e7,#ece4d3);box-shadow:0 28px 70px rgba(0,0,0,.6),inset 0 0 0 1px rgba(80,60,30,.12)';
const SIGN_NOTEBOOK = 'padding:20px 24px 14px 50px;border-radius:4px;background:linear-gradient(90deg,transparent 34px,rgba(229,72,77,.6) 34px 36px,transparent 36px),repeating-linear-gradient(180deg,#fbfaf5 0 25px,#bfd1ec 25px 26px);box-shadow:0 26px 60px rgba(0,0,0,.55)';
const SIGN_EASE = 'cubic-bezier(.45,.05,.55,.95)';
const SIGNS = {
  sign_neon: { font: 'Ms Madi', query: 'Ms+Madi', bg: 'radial-gradient(ellipse at 50% 45%, #1d0a1b, #070408 70%)', ink: '#ffe4f8', stroke: '#ff7ae0', width: 1.8, glow: 'drop-shadow(0 0 3px #ff4fd8) drop-shadow(0 0 12px rgba(255,79,216,.75)) drop-shadow(0 0 30px rgba(255,79,216,.4))', tilt: -6, accent: '#ff4fd8', flicker: true, prompt: 'text-shadow:0 0 8px rgba(255,79,216,.8)' },
  sign_ink: { font: 'Great Vibes', query: 'Great+Vibes', bg: 'radial-gradient(ellipse at 50% 45%, #1b1a1f, #08080a 72%)', ink: '#1d1a24', tilt: -3, card: SIGN_PAPER },
  sign_gold: { font: 'Corinthia', query: 'Corinthia:wght@700', weight: 700, bg: 'radial-gradient(ellipse at 50% 45%, #1d160a, #070605 70%)', ink: 'url(#zyo-sign-gold)', stroke: '#f6d98a', glow: 'drop-shadow(0 0 10px rgba(240,190,80,.35))', tilt: -4, accent: '#f1cf7c', gold: true },
  sign_signature: { font: 'Sacramento', query: 'Sacramento&family=Baloo+2:wght@800', bg: '#060708', ink: '#ffffff', fillAt: 0.28, width: 1.1, under: [4, -0.02, 1.1], lift: 0.14, tight: true, glow: 'drop-shadow(0 0 6px rgba(255,255,255,.6)) drop-shadow(0 0 15px rgba(255,255,255,.4))', tilt: -6, scale: 1.8, max: 560, timing: [620, 1400, 3400, 'linear'], hint: 'Click to enter', dot: 9, gap: '24px', soft: true, prompt: 'font-family:"Baloo 2",Inter,Arial,sans-serif!important;font-size:clamp(18px, 4.6vw, 20px);font-weight:800;text-shadow:0 0 7px rgba(255,255,255,.6),0 0 18px rgba(255,255,255,.4)' },
  sign_marker: { font: 'Caveat', query: 'Caveat:wght@700', weight: 700, bg: 'radial-gradient(ellipse at 50% 45%, #18171b, #09090b 72%)', ink: '#ff5d73', width: 2.5, under: 0, highlight: 'rgba(255,214,10,.42)', tilt: -4, accent: '#ffd60a', timing: [150, 420, 1800] },
  sign_notebook: { font: 'Dancing Script', query: 'Dancing+Script:wght@600', weight: 600, bg: 'radial-gradient(ellipse at 50% 45%, #1a1b20, #08080a 72%)', ink: '#1f3a9c', width: 1, under: [3.5, 0.02, 1.02], tilt: -2, card: SIGN_NOTEBOOK, max: 500 },
  sign_glitch: { font: 'Updock', query: 'Updock', bg: '#050507', ink: '#f4f4f5', width: 1, glow: GLITCH_SPLIT, glitch: true, tilt: -3, scale: 1.5, accent: '#00e5ff', dot: 6, timing: [150, 420, 1800], prompt: `font-family:${MONO}!important;font-size:1.3rem;font-weight:500;letter-spacing:.06em;color:#a1a1aa` },
  sign_thin: { font: 'Ephesis', query: 'Ephesis', bg: '#0a0a0b', ink: '#ececec', width: 0.5, under: [1.2, 0.3, 0.7], tilt: 0, scale: 0.95, max: 440, dot: 0, timing: [220, 760, 2800], prompt: 'font-size:1.25rem;font-weight:500;letter-spacing:.24em;text-transform:uppercase;color:#a1a1aa' },
};

const SHADOWS = /drop-shadow\((?:[^()]|\([^()]*\))*\)/g;

const signFonts = {};
const signFont = (sign, words) => {
  if (!signFonts[sign.font]) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${sign.query}&display=swap`;
    signFonts[sign.font] = new Promise((resolve) => {
      link.onload = resolve;
      link.onerror = resolve;
      document.head.append(link);
    });
  }
  return signFonts[sign.font].then(() => document.fonts.load(`${sign.weight || 400} 120px "${sign.font}"`, words)).catch(() => {});
};

const graphemes = (value) => (typeof Intl !== 'undefined' && Intl.Segmenter
  ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(value), (part) => part.segment)
  : Array.from(value));

const svgNode = (name, attrs = {}, parent) => {
  const node = document.createElementNS(SVG, name);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  if (parent) parent.append(node);
  return node;
};

const signStrokes = (node) => {
  try {
    const strokes = JSON.parse(node.dataset.signStrokes || 'null');
    return Array.isArray(strokes) && strokes.length ? strokes : null;
  } catch (error) {
    return null;
  }
};

const strokePath = (p) => {
  if (p.length < 4) return `M${p[0]} ${p[1]}l.1 0`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return `${d}L${p[p.length - 2]} ${p[p.length - 1]}`;
};

const signBurst = (state) => {
  if (!state.alive) return;
  const keys = [];
  for (let k = 0; k < 6; k++) {
    keys.push({ translate: `${((Math.random() - 0.5) * 22).toFixed(1)}px 0`, clipPath: Math.random() < 0.5 ? `inset(${(Math.random() * 70).toFixed(1)}% 0 ${(Math.random() * 20).toFixed(1)}% 0)` : 'inset(0 0 0 0)', easing: 'steps(1, end)' });
  }
  keys.push({ translate: '0 0', clipPath: 'inset(0 0 0 0)' });
  state.holder.animate(keys, { duration: 160 + Math.random() * 160 });
  state.timer = setTimeout(() => signBurst(state), 1100 + Math.random() * 1800);
};

const signIntro = (overlay, kind) => {
  const sign = SIGNS[kind];
  const text = content(overlay);
  if (!sign || !text) return false;
  const title = text.querySelector('.enter_screen_title');
  const subtitle = text.querySelector('.enter_screen_subtitle');
  const raw = (title?.textContent || '').trim();
  const name = overlay.dataset.zyoEnterName || decodeURIComponent(location.pathname.split('/').filter(Boolean)[0] || 'welcome');
  const words = !raw || raw.toLowerCase() === 'click to enter' ? name : raw;
  const hint = (subtitle?.textContent || '').trim();
  const release = gate(overlay);
  [title, subtitle].forEach((node) => { if (node) node.style.display = 'none'; });
  overlay.style.transition = 'none';
  overlay.style.background = sign.bg;
  overlay.style.webkitBackdropFilter = 'none';
  overlay.style.backdropFilter = 'none';
  if (sign.glitch) {
    const scan = document.createElement('div');
    scan.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 3px)';
    overlay.prepend(scan);
  }

  const size = 120;
  const holder = document.createElement('div');
  holder.style.cssText = `position:relative;box-sizing:border-box;width:fit-content;max-width:min(100%, ${sign.max || 520}px);rotate:${sign.tilt}deg;${sign.card || ''}`;
  const svg = svgNode('svg', { 'aria-hidden': 'true' });
  const glow = sign.glow ? (sign.glow.match(SHADOWS) || []).slice(0, LITE ? 1 : 3).join(' ') : 'none';
  svg.style.cssText = `display:block;max-width:100%;height:auto;overflow:visible;filter:${glow}`;
  const defs = svgNode('defs', {}, svg);
  if (sign.gold) {
    const gradient = svgNode('linearGradient', { id: 'zyo-sign-gold', x1: '0', y1: '0', x2: '1', y2: '0.35', spreadMethod: 'reflect' }, defs);
    [['0', '#a8761f'], ['.3', '#f7e2a0'], ['.5', '#c8922e'], ['.75', '#fff3c9'], ['1', '#b07c22']].forEach(([offset, color]) => svgNode('stop', { offset, 'stop-color': color }, gradient));
    if (!REDUCED) svgNode('animateTransform', { attributeName: 'gradientTransform', type: 'translate', values: '-1 0;1 0', dur: '4s', repeatCount: 'indefinite' }, gradient);
  }
  const band = sign.highlight ? svgNode('path', { fill: 'none', stroke: sign.highlight, 'stroke-width': size * 0.3, 'stroke-linecap': 'round', pathLength: '1' }, svg) : null;
  const ink = sign.stroke || sign.ink;
  const strokes = signStrokes(text);
  const line = svgNode(strokes ? 'g' : 'text', strokes ? {} : { x: '0', y: '0' }, svg);
  line.style.cssText = strokes
    ? `fill:none;stroke:${sign.ink};stroke-width:${Math.max(4, (sign.width ?? 1.4) * 5)};stroke-linecap:round;stroke-linejoin:round;`
    : `font-family:"${sign.font}",cursive!important;font-size:${size}px;font-weight:${sign.weight || 400};white-space:pre;fill:${sign.ink};stroke:${ink};stroke-width:${sign.width ?? 1.4};stroke-linecap:round;stroke-linejoin:round;`;
  const glyphs = strokes ? strokes.map((points) => svgNode('path', { d: strokePath(points) }, line)) : graphemes(words).map((char) => {
    const span = svgNode('tspan', {}, line);
    span.style.setProperty('font-family', 'inherit', 'important');
    span.textContent = char;
    return span;
  });
  const under = strokes || sign.under === 0 ? null : (sign.under || [5, 0.02, 1.04]);
  const swash = under ? svgNode('path', { fill: 'none', stroke: ink, 'stroke-width': under[0], 'stroke-linecap': 'round', pathLength: '1' }, svg) : null;
  holder.append(svg);

  const prompt = document.createElement('p');
  prompt.style.cssText = `display:flex;align-items:center;justify-content:center;gap:10px;max-width:100%;margin:${sign.gap || (sign.card ? '30px' : '22px')} 0 0;color:#fafafa;font-size:1.6rem;font-weight:700;line-height:1.3;overflow-wrap:anywhere;opacity:0;${sign.prompt || ''}`;
  const dot = document.createElement('i');
  const dotSize = sign.dot ?? 7;
  const accent = sign.accent || '#fff';
  dot.style.cssText = `flex:none;width:${dotSize}px;height:${dotSize}px;border-radius:50%;background:${accent};box-shadow:0 0 ${dotSize + 1}px ${accent},0 0 ${dotSize * 2}px ${accent}`;
  if (dotSize) prompt.append(dot);
  prompt.append(document.createTextNode(hint));
  text.append(holder);
  if (hint) text.append(prompt);
  const state = { holder, prompt, alive: true, timer: 0, gate: 0 };
  overlay.zyoSign = state;
  overlay.zyoStop = () => {
    state.alive = false;
    clearTimeout(state.timer);
    clearTimeout(state.gate);
    release();
  };

  svg.style.visibility = 'hidden';
  const fit = () => {
    const box = line.getBBox();
    const lift = size * (sign.lift || 0.26);
    if (swash) {
      const from = [box.x + box.width * under[1], lift + 4];
      const to = [box.x + box.width * under[2], lift + 4 - 18 * (under[2] - under[1])];
      swash.setAttribute('d', `M ${from[0]} ${from[1]} C ${from[0] + (to[0] - from[0]) * 0.32} ${from[1] - 10 * (under[2] - under[1])} ${from[0] + (to[0] - from[0]) * 0.68} ${to[1] - 2} ${to[0]} ${to[1]}`);
    }
    if (band) band.setAttribute('d', `M ${box.x - 4} ${-size * 0.17} L ${box.x + box.width + 4} ${-size * 0.22}`);
    const pad = 18;
    const bottom = strokes ? box.y + box.height : sign.tight ? lift + 6 : Math.max(box.y + box.height, swash ? lift + 10 : 0);
    const width = Math.max(box.width * 1.06, 1) + pad * 2;
    svg.setAttribute('viewBox', `${box.x - pad} ${box.y - pad} ${width} ${bottom - box.y + pad * 2}`);
    svg.style.width = `${Math.round(width * (sign.scale || 1.25))}px`;
  };
  const loaded = strokes ? Promise.resolve() : signFont(sign, words);
  loaded.then(() => { if (overlay.isConnected) fit(); });
  Promise.race([loaded, wait(2500)]).then(() => {
    if (!overlay.isConnected) return;
    fit();
    svg.style.visibility = '';
    if (REDUCED) {
      prompt.style.opacity = '1';
      release();
      return;
    }
    const [stepPref, duration, cap, ease] = sign.timing || [190, 560, 2400, SIGN_EASE];
    let strokeSpan = 0;
    if (strokes) {
      const lengths = glyphs.map((path) => path.getTotalLength() || 1);
      const total = lengths.reduce((sum, length) => sum + length, 0);
      strokeSpan = Math.min(cap, Math.max(duration, total * 1.2));
      let at = 0;
      glyphs.forEach((path, i) => {
        const time = (strokeSpan * lengths[i]) / total;
        path.style.strokeDasharray = `${lengths[i]}`;
        path.animate([{ strokeDashoffset: lengths[i] }, { strokeDashoffset: 0 }], { duration: time, delay: at, easing: 'linear', fill: 'both' });
        at += time;
      });
    }
    const drawn = glyphs.filter((span) => span.textContent.trim()).length;
    const step = drawn > 1 ? Math.min(stepPref, (cap - duration) / (drawn - 1)) : 0;
    let index = 0;
    let order = 0;
    glyphs.forEach((span) => {
      const at = index;
      index += span.textContent.length;
      if (!span.textContent.trim()) return;
      let extent = { width: size, height: size };
      try { extent = line.getExtentOfChar(at); } catch (error) {}
      const length = Math.max(120, (extent.width + extent.height) * 3);
      const delay = order * step;
      order += 1;
      span.style.strokeDasharray = `${length}`;
      span.animate([{ strokeDashoffset: length, strokeOpacity: 0 }, { strokeOpacity: 1, offset: 0.01 }, { strokeDashoffset: 0, strokeOpacity: 1 }], { duration, delay, easing: ease || SIGN_EASE, fill: 'both' });
      if (sign.ink !== 'none') span.animate([{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 320, delay: delay + duration * (sign.fillAt || 0.6), easing: 'ease-out', fill: 'both' });
    });
    const linear = ease === 'linear';
    const end = strokes ? strokeSpan : (order ? (order - 1) * step : 0) + duration * (linear ? 0.45 : 0.93);
    const underTime = linear ? 550 : 520;
    [swash, band].forEach((path) => {
      if (!path) return;
      path.style.strokeDasharray = '1';
      path.animate([{ strokeDashoffset: 1, opacity: 0 }, { opacity: 1, offset: 0.01 }, { strokeDashoffset: 0, opacity: 1 }], { duration: underTime, delay: end, easing: linear ? 'linear' : EASE, fill: 'both' });
    });
    const shown = end + (swash || band ? underTime : 0);
    state.gate = setTimeout(release, shown);
    window.zyoSig?.mountEnterRow?.(overlay, text, shown + 250);
    if (sign.flicker) holder.animate([{ opacity: 1 }, { opacity: 0.35, offset: 0.1 }, { opacity: 1, offset: 0.18 }, { opacity: 0.6, offset: 0.3 }, { opacity: 1, offset: 0.36 }, { opacity: 1 }], { duration: 900, delay: shown });
    if (sign.glitch) state.timer = setTimeout(() => signBurst(state), shown + 600);
    const appear = sign.soft
      ? prompt.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, delay: shown, easing: 'ease', fill: 'forwards' })
      : prompt.animate([{ opacity: 0, translate: '0 6px', filter: blur(4) }, { opacity: 1, translate: '0 0', filter: blur(0) }], { duration: 560, delay: shown - 160, easing: EASE, fill: 'forwards' });
    appear.finished.then(() => {
      if (state.alive && dotSize && !sign.soft) dot.animate([{ opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }], { duration: 1800, iterations: Infinity, easing: 'ease-in-out' });
    }).catch(() => {});
  });
};

Object.keys(SIGNS).forEach((kind) => { INTROS[kind] = (overlay) => signIntro(overlay, kind); });

const signFade = (overlay, prompt, delay = 220, duration = 560) => {
  play(prompt, [{ opacity: getComputedStyle(prompt).opacity, translate: '0 0', filter: blur(0) }, { opacity: 0, translate: '0 8px', filter: blur(3) }], { duration: 300, easing: 'ease-out' });
  return play(overlay, [{ opacity: 1 }, { opacity: 0 }], { duration, delay, easing: IN_OUT });
};

const SIGN_EXITS = {
  async sign_neon({ holder }, reveal) {
    await play(holder, [{ opacity: 1 }, { opacity: 0.3, offset: 0.2 }, { opacity: 1, offset: 0.4 }, { opacity: 0.12, offset: 0.65 }, { opacity: 1 }], { duration: 280, easing: 'linear' });
    setTimeout(reveal, 160);
    play(holder, [{ opacity: 1, translate: '0 0', scale: '1', filter: blur(0) }, { opacity: 0, translate: '0 -10px', scale: '1.04', filter: blur(10) }], { duration: 650, easing: 'cubic-bezier(.2,.6,.3,1)' });
  },
  sign_ink({ holder }, reveal) {
    setTimeout(reveal, 200);
    play(holder, [{ translate: '0 0', rotate: '-3deg', scale: '1', opacity: 1 }, { translate: '0 6px', rotate: '-2deg', scale: '1.01', opacity: 1, offset: 0.22 }, { translate: '0 -60px', rotate: '-9deg', scale: '.92', opacity: 0 }], { duration: 640, easing: EASE_IN });
  },
  sign_gold({ holder }, reveal) {
    setTimeout(reveal, 260);
    play(holder, [{ scale: '1', opacity: 1, filter: `brightness(1) ${blur(0)}` }, { scale: '1.03', opacity: 1, filter: `brightness(1.8) ${blur(0)}`, offset: 0.3 }, { scale: '1.1', opacity: 0, filter: `brightness(2.4) ${blur(12)}` }], { duration: 720, easing: IN_OUT });
  },
  sign_signature({ holder }, reveal) {
    reveal();
    play(holder, [{ opacity: 1, translate: '0 0', scale: '1', filter: blur(0) }, { opacity: 0, translate: '0 -8px', scale: '1.03', filter: blur(8) }], { duration: 650, easing: 'cubic-bezier(.2,.6,.3,1)' });
    return [0, 650];
  },
  sign_marker({ holder }, reveal) {
    setTimeout(reveal, 180);
    play(holder, [{ translate: '0 0', transform: 'skewX(0deg)', opacity: 1, filter: blur(0) }, { translate: '60px 0', transform: 'skewX(-12deg)', opacity: 0, filter: blur(6) }], { duration: 520, easing: EASE_IN });
  },
  sign_notebook({ holder }, reveal) {
    holder.style.transformOrigin = '50% 0';
    setTimeout(reveal, 200);
    play(holder, [{ transform: 'perspective(900px) rotateX(0deg)', translate: '0 0', opacity: 1 }, { transform: 'perspective(900px) rotateX(80deg)', translate: '0 -40px', opacity: 0 }], { duration: 620, easing: EASE_IN });
  },
  sign_glitch({ holder }, reveal) {
    setTimeout(reveal, 220);
    play(holder, [{ scale: '1 1', translate: '0 0', opacity: 1, filter: 'none' }, { scale: '1.03 1', translate: '-8px 0', opacity: 1, filter: 'drop-shadow(-6px 0 rgba(255,0,80,.9)) drop-shadow(6px 0 rgba(0,229,255,.9))', offset: 0.25, easing: 'steps(1, end)' }, { scale: '1.04 .03', translate: '0 0', opacity: 1, filter: 'none', offset: 0.6 }, { scale: '0 .03', translate: '0 0', opacity: 0, filter: 'none' }], { duration: 480, easing: IN_OUT });
  },
  sign_thin({ holder }, reveal) {
    setTimeout(reveal, 150);
    play(holder, [{ opacity: 1, translate: '0 0', filter: blur(0) }, { opacity: 0, translate: '0 4px', filter: blur(4) }], { duration: 700, easing: IN_OUT });
    return [200, 650];
  },
};

Object.keys(SIGN_EXITS).forEach((kind) => {
  EXITS[kind] = async (overlay, reveal) => {
    const state = overlay.zyoSign;
    if (!state) return EXITS.focus(overlay, reveal);
    const timing = await SIGN_EXITS[kind](state, reveal);
    await signFade(overlay, state.prompt, ...(timing || []));
  };
});

const asciiLoading = {};
const asciiLoad = (src) => {
  asciiLoading[src] = asciiLoading[src] || new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => {
      delete asciiLoading[src];
      reject(new Error('ascii'));
    };
    document.head.append(script);
  });
  return asciiLoading[src];
};

window.zyoEnterWarm = () => asciiLoad(DOJUTSU_SCRIPT)
  .then(() => window.zyoDojutsu.warm())
  .then(() => new Promise((resolve) => { setTimeout(resolve, 300); }))
  .then(() => asciiLoad(JIN_SCRIPT))
  .then(() => window.zyoJin.warm())
  .catch(() => {});

const asciiIntro = (overlay, style) => {
  overlay.style.transition = 'none';
  overlay.style.background = '#090a0b';
  overlay.style.webkitBackdropFilter = 'none';
  overlay.style.backdropFilter = 'none';
  let waiting = true;
  const attach = (name) => {
    const [engine, src] = name.startsWith('dojutsu') ? ['zyoDojutsu', DOJUTSU_SCRIPT] : (name.startsWith('jin_') ? ['zyoJin', JIN_SCRIPT] : ['zyoAscii', ASCII_SCRIPT]);
    if (!waiting || !overlay.isConnected) return;
    if (!window[engine]) {
      asciiLoad(src).then(() => attach(name)).catch(() => {});
      return;
    }
    const option = engine === 'zyoDojutsu' ? (Number(name.split('_')[1]) || 0) - 1 : name.replace('jin_', '');
    const drawn = window[engine].mount(overlay, option, () => {
      overlay.zyoAscii = null;
      overlay.style.background = '#090a0b';
      attach('eye');
    });
    if (!drawn) {
      if (name !== 'eye') attach('eye');
      return;
    }
    overlay.zyoAscii = drawn;
    overlay.style.background = 'transparent';
  };
  attach(style);
  overlay.zyoStop = () => { waiting = false; };
};

EXITS.liquid = async (overlay, reveal) => {
  const text = content(overlay);
  if (text) play(text, [{ opacity: 1, scale: '1', filter: blur(0) }, { opacity: 0, scale: '1.12', filter: blur(10) }], { duration: 380, easing: EASE_IN });
  const box = overlay.getBoundingClientRect();
  const W = box.width;
  const H = box.height;
  const [x, y] = lastPoint ? [lastPoint[0] - box.left, lastPoint[1] - box.top] : [W / 2, H / 2];
  const far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.3;
  const outer = '0 0, 100% 0, 100% 100%, 0 100%, 0 0';
  const count = LITE ? 48 : 90;
  setTimeout(reveal, 140);
  await frames((ms) => {
    const t = Math.min(1, ms / 1150);
    const r = far * (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const points = [];
    for (let i = 0; i <= count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const wave = 1 + 0.1 * Math.sin(3 * a + ms / 140) + 0.06 * Math.sin(5 * a - ms / 105) + 0.03 * Math.sin(11 * a + ms / 65);
      points.push(`${(x + Math.cos(a) * r * wave).toFixed(1)}px ${(y + Math.sin(a) * r * wave).toFixed(1)}px`);
    }
    overlay.style.clipPath = `polygon(evenodd, ${outer}, ${points.join(', ')})`;
    return t < 1;
  });
};

EXITS.clock = EXITS.liquid;

const asciiExit = async (overlay, reveal) => {
  if (!overlay.zyoAscii) return EXITS.dissolve(overlay, reveal);
  await overlay.zyoAscii.exit(reveal);
};

KINDS.filter((kind) => kind.startsWith('ascii_')).forEach((kind) => {
  INTROS[kind] = (overlay) => asciiIntro(overlay, kind.slice(6));
  EXITS[kind] = asciiExit;
});

const intro = (overlay, kind = window.zyoEnterKind) => {
  if (!overlay || !INTROS[kind] || overlay.dataset.zyoIntro || getComputedStyle(overlay).display === 'none') return false;
  overlay.dataset.zyoIntro = kind;
  return INTROS[kind](overlay) !== false;
};

const exit = (overlay, reveal, done, kind = window.zyoEnterKind, color = window.zyoEnterColor || '#ffffff') => {
  if (!overlay || overlay.dataset.zyoExiting === 'true') return;
  overlay.dataset.zyoExiting = 'true';
  overlay.style.pointerEvents = 'none';
  overlay.zyoStop?.();
  const run = !REDUCED && EXITS[kind];
  if (!run) {
    overlay.style.opacity = '0';
    reveal();
    setTimeout(done, 300);
    return;
  }
  overlay.style.transition = 'none';
  let revealed = false;
  const once = () => {
    if (revealed) return;
    revealed = true;
    reveal();
  };
  Promise.resolve(run(overlay, once, color)).catch(() => {}).then(() => {
    once();
    overlay.style.opacity = '0';
    document.querySelectorAll('[data-zyo-enter-piece]').forEach((node) => node.remove());
    done();
  });
};

window.zyoEnterExit = exit;
window.zyoEnterIntro = intro;
window.zyoEnterKinds = KINDS;
})();
