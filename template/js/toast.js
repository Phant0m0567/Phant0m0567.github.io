(function () {
    if (window.zyoToast) {
        return;
    }

    const VISIBLE_TOASTS = 3;
    const GAP = 14;
    const DURATION = 4000;
    const SWIPE_THRESHOLD = 45;
    const TIME_BEFORE_UNMOUNT = 200;
    const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
    const ICONS = {
        success: svg('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'),
        info: svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'),
        warning: svg('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'),
        error: svg('<path d="M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>'),
        loading: svg('<path d="M21 12a9 9 0 1 1-6.219-8.56"/>'),
    };
    const CLOSE_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

    let region = null;
    let list = null;
    let toasts = [];
    let expanded = false;
    let interacting = false;
    let counter = 0;

    function liveToasts() {
        return toasts.filter((toast) => !toast.removed);
    }

    function syncTimer(toast) {
        if (toast.removed || toast.type === 'loading' || toast.duration === Infinity) {
            return;
        }
        if (expanded || interacting || document.hidden) {
            if (toast.timer) {
                clearTimeout(toast.timer);
                toast.timer = 0;
                toast.remaining -= Date.now() - toast.start;
            }
            return;
        }
        if (!toast.timer) {
            toast.start = Date.now();
            toast.timer = setTimeout(() => removeToast(toast), Math.max(toast.remaining, 0));
        }
    }

    function layout() {
        const live = liveToasts();
        let heightBefore = 0;
        region.style.setProperty('--front-toast-height', `${live.length ? live[0].height : 0}px`);
        live.forEach((toast, index) => {
            const el = toast.el;
            el.dataset.front = String(index === 0);
            el.dataset.visible = String(index < VISIBLE_TOASTS);
            el.dataset.expanded = String(expanded);
            el.style.setProperty('--toasts-before', index);
            el.style.setProperty('--z-index', live.length - index);
            el.style.setProperty('--offset', `${index * GAP + heightBefore}px`);
            el.style.setProperty('--initial-height', `${toast.height}px`);
            heightBefore += toast.height;
        });
        toasts.forEach(syncTimer);
    }

    function setExpanded(value) {
        if (expanded === value) {
            return;
        }
        expanded = value;
        layout();
    }

    function measure(toast) {
        const el = toast.el;
        const height = el.style.height;
        el.style.height = 'auto';
        toast.height = el.getBoundingClientRect().height;
        el.style.height = height;
    }

    function mount() {
        if (region) {
            return;
        }
        region = document.createElement('section');
        region.className = 'zyo-toaster';
        region.tabIndex = -1;
        region.setAttribute('aria-label', 'Notifications alt+T');
        region.setAttribute('aria-live', 'polite');
        region.setAttribute('aria-relevant', 'additions text');
        region.setAttribute('aria-atomic', 'false');
        list = document.createElement('ol');
        list.tabIndex = -1;
        region.appendChild(list);
        document.body.appendChild(region);

        list.addEventListener('mouseenter', () => setExpanded(true));
        list.addEventListener('mousemove', () => setExpanded(true));
        list.addEventListener('mouseleave', () => {
            if (!interacting) {
                setExpanded(false);
            }
        });
        list.addEventListener('pointerdown', () => {
            interacting = true;
            toasts.forEach(syncTimer);
        });
        list.addEventListener('pointerup', () => {
            interacting = false;
            toasts.forEach(syncTimer);
        });
        list.addEventListener('focusin', () => setExpanded(true));
        list.addEventListener('focusout', (event) => {
            if (!list.contains(event.relatedTarget) && !list.matches(':hover')) {
                setExpanded(false);
            }
        });
        document.addEventListener('visibilitychange', () => toasts.forEach(syncTimer));
        document.addEventListener('keydown', (event) => {
            if (event.altKey && event.code === 'KeyT' && liveToasts().length) {
                setExpanded(true);
                list.focus();
            }
            if (event.key === 'Escape' && list.contains(document.activeElement)) {
                setExpanded(false);
            }
        });
    }

    function bindSwipe(toast) {
        const el = toast.el;
        let start = null;
        let startTime = 0;
        let direction = null;

        el.addEventListener('pointerdown', (event) => {
            if (event.button === 2 || toast.removed || event.target.closest('button')) {
                return;
            }
            startTime = Date.now();
            el.setPointerCapture(event.pointerId);
            el.dataset.swiping = 'true';
            start = { x: event.clientX, y: event.clientY };
        });

        el.addEventListener('pointermove', (event) => {
            if (!start || (window.getSelection() && window.getSelection().toString().length > 0)) {
                return;
            }
            const xDelta = event.clientX - start.x;
            const yDelta = event.clientY - start.y;
            if (!direction && (Math.abs(xDelta) > 1 || Math.abs(yDelta) > 1)) {
                direction = Math.abs(xDelta) > Math.abs(yDelta) ? 'x' : 'y';
            }
            const dampen = (delta) => {
                const dampened = delta / (1.5 + Math.abs(delta) / 20);
                return Math.abs(dampened) < Math.abs(delta) ? dampened : delta;
            };
            const amount = { x: 0, y: 0 };
            if (direction === 'y') {
                amount.y = yDelta < 0 ? yDelta : dampen(yDelta);
            } else if (direction === 'x') {
                amount.x = xDelta;
            }
            if (amount.x || amount.y) {
                el.dataset.swiped = 'true';
            }
            el.style.setProperty('--swipe-amount-x', `${amount.x}px`);
            el.style.setProperty('--swipe-amount-y', `${amount.y}px`);
        });

        const end = () => {
            if (!start || toast.removed) {
                return;
            }
            start = null;
            const amountX = parseFloat(el.style.getPropertyValue('--swipe-amount-x')) || 0;
            const amountY = parseFloat(el.style.getPropertyValue('--swipe-amount-y')) || 0;
            const amount = direction === 'x' ? amountX : amountY;
            const velocity = Math.abs(amount) / Math.max(Date.now() - startTime, 1);
            if (direction && (Math.abs(amount) >= SWIPE_THRESHOLD || velocity > 0.11)) {
                removeToast(toast, direction === 'x' ? (amountX > 0 ? 'right' : 'left') : (amountY > 0 ? 'down' : 'up'));
                return;
            }
            el.style.setProperty('--swipe-amount-x', '0px');
            el.style.setProperty('--swipe-amount-y', '0px');
            el.dataset.swiped = 'false';
            el.dataset.swiping = 'false';
            direction = null;
        };
        el.addEventListener('pointerup', end);
        el.addEventListener('pointercancel', end);
    }

    function render(toast, message) {
        const el = toast.el;
        if (el.dataset.type !== toast.type) el.querySelector('.zyo-toast_icon').innerHTML = ICONS[toast.type] || '';
        el.dataset.type = toast.type;
        el.setAttribute('role', toast.type === 'error' ? 'alert' : 'status');
        el.setAttribute('aria-live', toast.type === 'error' ? 'assertive' : 'polite');
        el.querySelector('.zyo-toast_title').textContent = message == null ? '' : String(message);
    }

    function removeToast(toast, swipeDirection) {
        if (toast.removed) {
            return;
        }
        toast.removed = true;
        clearTimeout(toast.timer);
        toast.el.dataset.removed = 'true';
        if (swipeDirection) {
            toast.el.dataset.swipeOut = 'true';
            toast.el.dataset.swipeDirection = swipeDirection;
        }
        if (liveToasts().length <= 1) {
            expanded = false;
        }
        layout();
        setTimeout(() => {
            toast.el.remove();
            toasts = toasts.filter((item) => item !== toast);
        }, TIME_BEFORE_UNMOUNT);
    }

    function show(type, message, options) {
        options = options || {};
        mount();
        const duration = options.duration || DURATION;
        const existing = options.id != null && toasts.find((toast) => toast.id === options.id && !toast.removed);
        if (existing) {
            clearTimeout(existing.timer);
            Object.assign(existing, { type, duration, remaining: duration, timer: 0 });
            existing.el.dataset.promise = 'true';
            render(existing, message);
            measure(existing);
            layout();
            return existing.id;
        }

        const toast = { id: options.id != null ? options.id : ++counter, type, duration, remaining: duration, timer: 0, removed: false, height: 0 };
        const el = document.createElement('li');
        el.className = 'zyo-toast';
        el.tabIndex = 0;
        el.setAttribute('aria-atomic', 'true');
        el.dataset.mounted = 'false';
        el.dataset.removed = 'false';
        el.dataset.swiping = 'false';
        el.dataset.swipeOut = 'false';
        el.dataset.front = 'true';
        el.dataset.expanded = String(expanded);
        el.innerHTML = `<button type="button" class="zyo-toast_close" aria-label="Close toast">${CLOSE_ICON}</button><div class="zyo-toast_icon"></div><div class="zyo-toast_content"><div class="zyo-toast_title"></div></div>`;
        toast.el = el;
        render(toast, message);
        el.querySelector('.zyo-toast_close').addEventListener('click', () => removeToast(toast));
        bindSwipe(toast);

        list.prepend(el);
        measure(toast);
        toasts.unshift(toast);
        if (liveToasts().length <= 1) {
            expanded = false;
        }
        layout();
        void el.offsetHeight;
        el.dataset.mounted = 'true';
        return toast.id;
    }

    window.zyoToast = {
        success: (message, options) => show('success', message, options),
        error: (message, options) => show('error', message, options),
        info: (message, options) => show('info', message, options),
        warning: (message, options) => show('warning', message, options),
        loading: (message, options) => show('loading', message, options),
        dismiss: (id) => toasts.filter((toast) => id == null || toast.id === id).forEach((toast) => removeToast(toast)),
    };
})();
