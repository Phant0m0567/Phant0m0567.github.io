(() => {
'use strict';
const EASE = 'cubic-bezier(.22,1,.36,1)';
const DURATION = 270;
const BASE_DELAY = 270;
const ROW_STEP = 135;
const MAX_TOTAL = 3600;
const ROW_GAP = 6;
const MAX_STEP = 50;
const SPEEDS = [0.7, 1, 1.35];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LITE = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 768;
const COLLAPSED = { maxHeight: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px' };
const FADE = [{ opacity: 0 }, { opacity: 1 }];
const SWAY = 'cubic-bezier(.45,0,.55,1)';
const FALL = 'cubic-bezier(.5,0,.9,.6)';
const RISE = 'cubic-bezier(.1,.4,.5,1)';

const STYLES = [
  { name: 'Soft Rise', frames: [{ opacity: 0, y: 12 }, {}] },
  { name: 'Blossom', frames: [{ opacity: 0, blur: 10, scale: 0.5 }, {}] },
  { name: 'Lens', frames: [{ opacity: 0, blur: 22, scale: 1.2 }, {}] },
  { name: 'Drift', frames: [{ opacity: 0, blur: 14, rotate: 1.5, scale: 0.97, y: 26 }, {}] },
  { name: 'Curtain', frames: [{ opacity: 0, blur: 4, clip: 100 }, {}] },
  { name: 'Bounce', frames: [{ opacity: 0, scale: 0.86 }, { opacity: 0.33, scale: 1.045 }, { opacity: 0.67, scale: 0.985 }, {}] },
  { name: 'Static', frames: [{ opacity: 0, blur: 12, scale: 1.02, x: -12 }, { opacity: 0.25, blur: 5.25, scale: 1.00125, x: 10 }, { opacity: 0.5, blur: 5, scale: 1.0025, x: -5 }, { opacity: 0.75, blur: 5.25, scale: 1.0075, x: 3 }, {}] },
  { name: 'Dash', frames: [{ opacity: 0, blur: 20, x: -52 }, {}] },
  { name: 'Toss', frames: [{ opacity: 0, blur: 10, rotate: -8, scale: 0.94, x: -70, y: 24 }, {}] },
  { name: 'Fold', frames: [{ opacity: 0, rotateX: 75, y: -12 }, { opacity: 1, rotateX: -8, offset: 0.7 }, {}] },
  { name: 'Zoom Out', frames: [{ opacity: 0, scale: 1.18 }, {}] },
  { name: 'Pop', frames: [{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.08, offset: 0.55 }, { scale: 0.97, offset: 0.8 }, {}] },
  { name: 'Glide', frames: [{ opacity: 0, x: 64 }, {}] },
  { name: 'Unroll', time: 1.5, frames: [{ opacity: 0, clipY: 100, y: -14 }, { opacity: 1, clipY: 70, y: -10, offset: 0.2 }, {}] },
  { name: 'Swing', time: 2.6, ease: 'linear', origin: '50% 0', frames: [{ opacity: 0, rotate: 9, easing: SWAY }, { rotate: -5, offset: 0.3, easing: SWAY }, { rotate: 2.6, offset: 0.55, easing: SWAY }, { rotate: -1.1, offset: 0.78, easing: SWAY }, {}] },
  { name: 'Flip', time: 1.7, frames: [{ opacity: 0, rotateY: 90 }, { rotateY: -14, offset: 0.65 }, {}] },
  { name: 'Jelly', time: 2.2, ease: 'linear', frames: [{ opacity: 0, scale: '1.28 0.55', easing: SWAY }, { scale: '0.92 1.1', offset: 0.3, easing: SWAY }, { scale: '1.045 0.955', offset: 0.55, easing: SWAY }, { scale: '0.985 1.015', offset: 0.78, easing: SWAY }, {}] },
  { name: 'Drop', time: 2.2, ease: 'linear', frames: [{ opacity: 0, y: -56, easing: FALL }, { y: 0, offset: 0.42, easing: RISE }, { y: -9, offset: 0.62, easing: FALL }, { y: 0, offset: 0.8, easing: RISE }, { y: -3, offset: 0.9, easing: FALL }, {}] },
  { name: 'Weave', time: 1.6, alternate: true, frames: [{ opacity: 0, x: -72, rotate: -2.5 }, { x: 5, rotate: 0.4, offset: 0.65 }, {}] },
];

const buildFrames = (style, side = 1) => {
  const hasBlur = !LITE && style.frames.some((frame) => frame.blur !== undefined);
  const hasFold = style.frames.some((frame) => frame.rotateX !== undefined);
  const hasTurn = style.frames.some((frame) => frame.rotateY !== undefined);
  const hasClip = style.frames.some((frame) => frame.clip !== undefined || frame.clipY !== undefined);
  return style.frames.map((frame) => {
    const keyframe = {
      opacity: frame.opacity ?? 1,
      translate: `${(frame.x || 0) * side}px ${frame.y || 0}px`,
      rotate: hasFold ? `x ${frame.rotateX || 0}deg` : hasTurn ? `y ${frame.rotateY || 0}deg` : `${(frame.rotate || 0) * side}deg`,
      scale: `${frame.scale ?? 1}`,
    };
    if (hasBlur) keyframe.filter = `blur(${frame.blur || 0}px)`;
    if (hasClip) keyframe.clipPath = `inset(-25% ${frame.clip || -25}% ${frame.clipY || -25}% -25%)`;
    if (style.origin) keyframe.transformOrigin = style.origin;
    if (frame.easing) keyframe.easing = frame.easing;
    if (frame.offset !== undefined) keyframe.offset = frame.offset;
    return keyframe;
  });
};

const coverIsUp = () => {
  const overlay = document.querySelector('.overlay_audio');
  return !!overlay && overlay.style.opacity !== '0' && getComputedStyle(overlay).display !== 'none';
};

const whenReady = (callback) => {
  const waiting = [...document.querySelectorAll('.reveal:not(.active)')];
  const check = () => (waiting.length ? waiting.some((el) => el.classList.contains('active')) : !coverIsUp());
  if (check()) { callback(); return; }
  const timer = setInterval(() => {
    if (!check()) return;
    clearInterval(timer);
    callback();
  }, 50);
};

const hasGlass = (el) => {
  const value = getComputedStyle(el).backdropFilter;
  return !!value && value !== 'none';
};

const glassCover = (el) => {
  if (hasGlass(el)) return [el];
  if ([...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim())) return null;
  const kids = [...el.children].filter((child) => !['SCRIPT', 'TEMPLATE', 'STYLE', 'LINK'].includes(child.tagName) && !child.classList.contains('zyo_border_electric'));
  if (!kids.length) return null;
  const targets = [];
  for (const child of kids) {
    const cover = glassCover(child);
    if (!cover) return null;
    targets.push(...cover);
  }
  return targets;
};

const lookTargets = (el) => glassCover(el) || [el];

const sameRow = (a, b) => Number.isFinite(a.top) && Math.abs(a.top - b.top) <= ROW_GAP;

const compare = (a, b) => {
  if (a.fixed !== b.fixed) return a.fixed ? 1 : -1;
  if (!sameRow(a, b)) return a.top - b.top || a.index - b.index;
  return a.left - b.left || a.index - b.index;
};

const prepare = (allGroups, styleIndex, root = document, speedIndex = 1) => {
  const groups = allGroups.filter((group) => !group.shell);
  const shellSelector = allGroups.filter((group) => group.shell).map((group) => group.sel).join(', ');
  const style = STYLES[styleIndex] || STYLES[0];
  const frames = buildFrames(style);
  const mirrored = style.alternate ? buildFrames(style, -1) : frames;
  const speed = SPEEDS[speedIndex] ?? 1;
  const duration = DURATION * speed;
  const look = { duration: duration * (style.time || 1), easing: style.ease || EASE, fill: 'both' };
  const seen = new Set();
  const items = [];
  const groupStart = [];
  let played = false;

  const collect = (scope) => {
    const found = [];
    groups.forEach((group, index) => {
      scope.querySelectorAll(group.sel).forEach((el) => {
        if (seen.has(el)) return;
        for (const other of seen) {
          if (other.isConnected && (other.contains(el) || el.contains(other))) return;
        }
        seen.add(el);
        const cs = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        let fixed = false;
        for (let node = el; node && node !== document.body && !fixed; node = node.parentElement) fixed = getComputedStyle(node).position === 'fixed';
        const shown = rect.width > 0 || rect.height > 0;
        found.push({ el, index, stagger: group.stagger, fade: !!group.fade, still: !!group.still, fixed, top: shown && !fixed ? rect.top + window.scrollY : Infinity, left: rect.left });
      });
    });
    return found.sort(compare);
  };

  const freeze = (el) => [el, ...el.querySelectorAll('.reveal')].map((target) => {
    const previous = target.style.transition;
    target.style.transition = 'none';
    return () => { target.style.transition = previous; };
  });

  const hide = (entry) => {
    const { el } = entry;
    const cs = getComputedStyle(el);
    const item = {
      el,
      box: {
        borderBox: cs.boxSizing === 'border-box',
        paddingTop: parseFloat(cs.paddingTop) || 0,
        paddingBottom: parseFloat(cs.paddingBottom) || 0,
        marginTop: parseFloat(cs.marginTop) || 0,
        marginBottom: parseFloat(cs.marginBottom) || 0,
        borders: (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0),
      },
      thaw: freeze(el).concat(!entry.fade && /flex/.test(cs.display) && cs.flexDirection.startsWith('column') ? [...el.children].map((child) => {
        const previous = child.style.flexShrink;
        child.style.flexShrink = '0';
        return () => { child.style.flexShrink = previous; };
      }) : []),
      looks: lookTargets(el).map((target) => (entry.fade ? target.animate(FADE, { duration, easing: EASE, fill: 'both' }) : target.animate(items.length % 2 ? mirrored : frames, look))),
      size: entry.fade || entry.still ? null : el.animate([COLLAPSED, COLLAPSED], { duration, fill: 'both' }),
    };
    el.setAttribute('data-zyo-entrance-pending', '');
    item.looks.forEach((look) => look.pause());
    item.size?.pause();
    items.push(item);
    entry.item = item;
    return entry;
  };

  const finish = (item) => {
    item.el.removeAttribute('data-zyo-entrance-pending');
    item.looks.forEach((look) => look.cancel());
    item.size?.cancel();
    item.thaw.forEach((restore) => restore());
    item.thaw = [];
    document.dispatchEvent(new Event('zyo:entranceDone'));
  };

  const start = (item, delay) => {
    if (item.size) {
      const { el, box } = item;
      item.size.cancel();
      const outer = el.offsetHeight;
      const height = box.borderBox ? outer : Math.max(0, outer - box.paddingTop - box.paddingBottom - box.borders);
      item.size = el.animate([COLLAPSED, {
        maxHeight: `${height}px`,
        paddingTop: `${box.paddingTop}px`,
        paddingBottom: `${box.paddingBottom}px`,
        marginTop: `${box.marginTop}px`,
        marginBottom: `${box.marginBottom}px`,
      }], { duration, delay, easing: EASE, fill: 'both' });
    }
    item.looks.forEach((look) => {
      look.effect.updateTiming({ delay });
      look.play();
    });
    item.looks[0].finished.then(() => finish(item)).catch(() => {});
  };

  const timeline = [];
  let clock = 0;
  let conducting = false;

  const conduct = () => {
    if (conducting) return;
    conducting = true;
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      clock += Math.min(Math.max(0, now - last), MAX_STEP);
      last = now;
      while (timeline.length && timeline[0].time <= clock) timeline.shift().run();
      if (timeline.length) requestAnimationFrame(tick);
      else conducting = false;
    };
    requestAnimationFrame(tick);
  };

  const at = (time, run) => {
    timeline.push({ time, run });
    timeline.sort((a, b) => a.time - b.time);
    conduct();
  };

  const schedule = (list, offset) => {
    const inner = [];
    const gaps = list.map((entry, i) => {
      if (i === 0) return 0;
      if (!entry.fixed && !Number.isFinite(entry.top)) return ROW_STEP;
      const previous = list[i - 1];
      if (entry.index !== previous.index) return DURATION;
      inner[i] = true;
      return entry.stagger ?? (entry.fixed || sameRow(entry, previous) ? ROW_STEP : DURATION);
    });
    const innerTotal = gaps.reduce((sum, gap, i) => sum + (inner[i] ? gap : 0), 0);
    const outerTotal = gaps.reduce((sum, gap) => sum + gap, 0) - innerTotal;
    let innerRatio = 1, ratio = 1;
    if (outerTotal + innerTotal > MAX_TOTAL) {
      innerRatio = innerTotal ? Math.max(0.4, (MAX_TOTAL - outerTotal) / innerTotal) : 1;
      const squeezed = outerTotal + innerTotal * innerRatio;
      if (squeezed > MAX_TOTAL) ratio = MAX_TOTAL / squeezed;
    }
    let time = offset;
    list.forEach((entry, i) => {
      time += gaps[i] * (inner[i] ? innerRatio : 1) * ratio * speed;
      if (groupStart[entry.index] === undefined || time < groupStart[entry.index]) groupStart[entry.index] = time;
      entry.time = time;
      const { item } = entry;
      at(time, () => start(item, 0));
    });
  };

  const queue = REDUCED ? [] : collect(root).map(hide);

  const shells = REDUCED || !shellSelector ? [] : [...root.querySelectorAll(shellSelector)].map((el) => {
    const look = el.animate(FADE, { duration, easing: EASE, fill: 'both' });
    look.pause();
    const minHeight = parseFloat(getComputedStyle(el).minHeight) || 0;
    const grow = minHeight ? el.animate([{ minHeight: '0px' }, { minHeight: '0px' }], { duration, fill: 'both' }) : null;
    grow?.pause();
    return { el, look, grow, minHeight };
  });

  return {
    play() {
      if (played || REDUCED) return;
      played = true;
      const offset = BASE_DELAY * speed;
      schedule(queue, offset);
      shells.forEach((shell) => {
        at(offset, () => {
          shell.look.play();
          shell.look.finished.then(() => shell.look.cancel()).catch(() => {});
        });
        if (!shell.grow) return;
        const times = queue.filter((entry) => shell.el.contains(entry.el) && Number.isFinite(entry.time)).map((entry) => entry.time);
        at((times.length ? Math.max(...times) : offset) + duration, () => {
          const from = shell.el.offsetHeight;
          shell.grow.cancel();
          if (from >= shell.minHeight) return;
          shell.grow = shell.el.animate([{ minHeight: `${from}px` }, { minHeight: `${shell.minHeight}px` }], { duration, easing: EASE });
          shell.grow.finished.catch(() => {});
        });
      });
    },
    add(scope = document) {
      if (REDUCED) return;
      items.forEach((item) => {
        if (!item.el.isConnected || !item.el.hasAttribute('data-zyo-entrance-pending')) return;
        if (item.looks.every((look) => look.effect.target?.isConnected)) return;
        const master = item.looks[0];
        lookTargets(item.el).forEach((target) => {
          if (item.looks.some((look) => look.effect.target === target)) return;
          const look = target.animate(master.effect.getKeyframes(), master.effect.getTiming());
          look.currentTime = master.currentTime;
          if (master.playState === 'paused') look.pause();
          item.looks.push(look);
        });
      });
      const found = collect(scope);
      if (!played) {
        queue.push(...found.map(hide));
        queue.sort(compare);
        return;
      }
      found.forEach((entry) => {
        const time = groupStart[entry.index];
        if (time === undefined || time <= clock) return;
        const { item } = hide(entry);
        at(time, () => start(item, 0));
      });
    },
    stop() {
      timeline.length = 0;
      items.forEach(finish);
      items.length = 0;
    },
  };
};

window.zyoEntrance = { styles: STYLES.map((style) => style.name), speeds: SPEEDS, prepare, whenReady };
})();
