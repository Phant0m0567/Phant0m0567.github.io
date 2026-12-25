function zclTargets(trigger) {
    try { return Array.from(document.querySelectorAll(trigger.getAttribute('data-zcl-toggle'))); } catch (e) { return []; }
}
function zclClasses(trigger) {
    return (trigger.getAttribute('data-zcl-target-class') || 'active').trim().split(/\s+/).filter(Boolean);
}
function zclTabGroup(name) {
    return Array.from(document.querySelectorAll('[data-zcl-tabs][data-zcl-toggle]')).filter(function (t) { return t.getAttribute('data-zcl-tabs') === name; });
}
function zclShowTab(trigger) {
    var cls = zclClasses(trigger);
    zclTabGroup(trigger.getAttribute('data-zcl-tabs')).forEach(function (tab) {
        tab.classList.remove('active');
        tab.setAttribute('aria-pressed', 'false');
        zclTargets(tab).forEach(function (t) { t.classList.add('zcl-tab-off'); cls.forEach(function (c) { t.classList.remove(c); }); });
    });
    trigger.classList.add('active');
    trigger.setAttribute('aria-pressed', 'true');
    zclTargets(trigger).forEach(function (t) { t.classList.remove('zcl-tab-off'); cls.forEach(function (c) { t.classList.add(c); }); });
}
document.addEventListener('keydown', function (ev) {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[data-zcl-copy][role="button"], [data-zcl-tabs][role="button"]')) {
        ev.preventDefault();
        ev.target.click();
    }
});
document.addEventListener('click', function (ev) {
    var copy = ev.target.closest('[data-zcl-copy]');
    if (copy) {
        ev.preventDefault();
        var text = copy.getAttribute('data-zcl-copy');
        (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () {
            showSuccessPopup('Copied ' + text);
        }, function () {
            showErrPopup('Could not copy');
        });
    }
    var trigger = ev.target.closest('[data-zcl-toggle]');
    if (!trigger) return;
    if (trigger.hasAttribute('data-zcl-tabs')) {
        ev.preventDefault();
        zclShowTab(trigger);
        return;
    }
    var cls = zclClasses(trigger);
    zclTargets(trigger).forEach(function (t) { cls.forEach(function (c) { t.classList.toggle(c); }); });
});
(function () {
    var MAX = 10, PERSPECTIVE = 1000;
    var COMET_ROTATE = 10, COMET_TRANSLATE = 12, COMET_SCALE = 1.01;
    var STIFF = 220, DAMP = 12, MASS = 1;
    function cometSpring(card) {
        var s = card._zclComet;
        if (s.raf) return;
        var last = null;
        function step(now) {
            if (last === null) last = now;
            var dt = Math.min((now - last) / 1000, 0.064);
            last = now;
            var settled = true;
            ['sx', 'sy', 'sc'].forEach(function (k) {
                var force = -STIFF * (s[k] - s['t' + k]);
                var damp = -DAMP * s['v' + k];
                s['v' + k] += ((force + damp) / MASS) * dt;
                s[k] += s['v' + k] * dt;
                if (Math.abs(s['v' + k]) > 0.0005 || Math.abs(s[k] - s['t' + k]) > 0.0005) settled = false;
            });
            if (settled) { s.sx = s.tsx; s.sy = s.tsy; s.sc = s.tsc; }
            card.style.transform = 'perspective(' + PERSPECTIVE + 'px) rotateX(' + (s.sy * COMET_ROTATE) + 'deg) rotateY(' + (-s.sx * COMET_ROTATE) + 'deg) translateX(' + (s.sx * COMET_TRANSLATE) + 'px) translateY(' + (-s.sy * COMET_TRANSLATE) + 'px) scale3d(' + s.sc + ',' + s.sc + ',' + s.sc + ')';
            s.raf = settled ? 0 : requestAnimationFrame(step);
        }
        s.raf = requestAnimationFrame(step);
    }
    function onMove(ev) {
        var card = ev.currentTarget;
        var r = card._zclTiltRect || (card._zclTiltRect = card.getBoundingClientRect());
        var cx = Math.min(Math.max(ev.clientX - r.left, 0), r.width);
        var cy = Math.min(Math.max(ev.clientY - r.top, 0), r.height);
        if (card.hasAttribute('data-zcl-comet')) {
            card._zclComet.tsx = cx / r.width - 0.5;
            card._zclComet.tsy = cy / r.height - 0.5;
            card._zclComet.tsc = COMET_SCALE;
            cometSpring(card);
            return;
        }
        var px = ((cx / r.width) * 2 - 1) * 100;
        var py = ((cy / r.height) * 2 - 1) * 100;
        var rx = (px * MAX) / 100, ry = -(py * MAX) / 100;
        card.style.transform = 'perspective(' + PERSPECTIVE + 'px) rotateX(' + ry + 'deg) rotateY(' + rx + 'deg)';
    }
    function onLeave(ev) {
        var card = ev.currentTarget;
        card._zclTiltRect = null;
        if (card.hasAttribute('data-zcl-comet')) {
            card._zclComet.tsx = 0; card._zclComet.tsy = 0; card._zclComet.tsc = 1;
            cometSpring(card);
            return;
        }
        card.style.transform = 'perspective(' + PERSPECTIVE + 'px) rotateX(0deg) rotateY(0deg)';
    }
    window.zclBindTilt = function () {
        document.querySelectorAll('[data-zcl-tilt]').forEach(function (card) {
            if (card._zclBound) return;
            card._zclBound = true;
            if (card.hasAttribute('data-zcl-comet')) card._zclComet = { sx: 0, sy: 0, sc: 1, tsx: 0, tsy: 0, tsc: 1, vsx: 0, vsy: 0, vsc: 0, raf: 0 };
            card.addEventListener('mousemove', onMove);
            card.addEventListener('mouseleave', onLeave);
        });
    };
})();
window.zclMarkdown = function (el, md) {
    el.innerHTML = window.DOMPurify ? DOMPurify.sanitize(marked.parse(md).replace(/==(.+?)==/g, '<mark>$1</mark>'), { ALLOW_DATA_ATTR: false, ADD_ATTR: ['target', 'effect', 'audiovisual', 'data-tippy-content', 'data-zcl-toggle', 'data-zcl-target-class', 'data-zcl-tabs', 'data-zcl-copy', 'data-zcl-effect'], FORBID_TAGS: ['form'], FORBID_ATTR: ['action', 'formaction'] }) : '';
    if (!el.textContent.replace(/[\s\u00a0\u180e\u2000-\u200f\u2028\u2029\u202f\u205f\u2060\u3000\u3164\ufeff\u115f\u1160]+/g, '') && !el.querySelector('img, video, iframe, audio, svg, canvas, picture, object, embed, hr, table, input, button')) el.remove();
};
(function () {
    var timer = 0;
    function pad(n) { return String(n).padStart(2, '0'); }
    function tick() {
        const d = new Date();
        const values = { time: `${pad(d.getHours())}:${pad(d.getMinutes())}`, timeExtra: `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`, hour: pad(d.getHours()), minute: pad(d.getMinutes()), second: pad(d.getSeconds()), date: d.toLocaleDateString(), day: pad(d.getDate()), month: pad(d.getMonth() + 1), year: String(d.getFullYear()) };
        const texts = { ...values, time: d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), timeExtra: d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }), hour: d.toLocaleTimeString([], { hour: 'numeric' }), date: d.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' }), day: d.toLocaleDateString([], { weekday: 'long' }), month: d.toLocaleDateString([], { month: 'long' }) };
        document.querySelectorAll('[data-zcl-clock]').forEach(function (el) {
            const set = el.dataset.zclClockFormat === 'text' ? texts : values;
            const type = el.dataset.zclClock === 'time' && 'zclClockExtra' in el.dataset ? 'timeExtra' : el.dataset.zclClock;
            const value = set[type] || set.time;
            if (el.textContent !== value) el.textContent = value;
        });
    }
    window.zclClock = function () {
        if (!document.querySelector('[data-zcl-clock]')) return;
        tick();
        timer = timer || setInterval(tick, 1000);
    };
})();
window.zclBind = function () {
    document.querySelectorAll('[data-zcl-tabs][data-zcl-toggle]').forEach(function (tab) {
        var group = zclTabGroup(tab.getAttribute('data-zcl-tabs'));
        if (group[0] === tab) zclShowTab(group.find(function (t) { return t.classList.contains('active'); }) || tab);
    });
    document.querySelectorAll('[data-zcl-copy], [data-zcl-tabs]').forEach(function (el) {
        if (el.matches('a[href]')) return;
        el.tabIndex = 0;
        el.setAttribute('role', 'button');
    });
    window.zclBindTilt();
    window.zclClock();
};
window.zclBind();
