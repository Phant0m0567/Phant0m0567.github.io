(() => {
    const css = '.zyo-roll{display:inline-flex;font-variant-numeric:tabular-nums;vertical-align:bottom;line-height:1.2em;line-height:round(1.2em,1px)}.zyo-roll-d{display:inline-block;height:1.2em;height:round(1.2em,1px);overflow:hidden}.zyo-roll-d>span{display:flex;flex-direction:column;transition:transform .5s cubic-bezier(.22,1,.36,1)}@media (prefers-reduced-motion:reduce){.zyo-roll-d>span{transition:none}}';
    const shape = text => text.replace(/\d/g, '0');
    const place = (column, position) => {
        column.dataset.position = position;
        column.style.transform = position ? `translateY(-${position * 5}%)` : '';
    };
    const settle = column => {
        const digit = Number(column.dataset.digit);
        column.style.transition = 'none';
        [...column.children].forEach((item, index) => { item.textContent = (digit + index) % 10; });
        place(column, 0);
        void column.offsetWidth;
        column.style.transition = '';
    };
    const settleWhenIdle = column => {
        void column.offsetWidth;
        const running = column.getAnimations();
        const check = () => { if (!column.getAnimations().length) settle(column); };
        if (running.length) Promise.allSettled(running.map(animation => animation.finished)).then(check);
        else check();
    };

    const build = (el, text) => {
        if (!document.getElementById('zyo-roll-css')) {
            const style = document.createElement('style');
            style.id = 'zyo-roll-css';
            style.textContent = css;
            document.head.appendChild(style);
        }
        const root = document.createElement('span');
        root.className = 'zyo-roll';
        root.setAttribute('aria-hidden', 'true');
        root.dataset.shape = shape(text);
        for (const char of text) {
            const cell = document.createElement('span');
            if (/\d/.test(char)) {
                cell.className = 'zyo-roll-d';
                const column = document.createElement('span');
                for (let index = 0; index < 20; index++) column.appendChild(document.createElement('span'));
                column.dataset.digit = char;
                settle(column);
                cell.appendChild(column);
            } else {
                cell.textContent = char;
            }
            root.appendChild(cell);
        }
        el.replaceChildren(root);
        void root.offsetWidth;
        root.querySelectorAll('.zyo-roll-d > span').forEach(column => { column.style.transition = ''; });
        return root;
    };

    window.zyoRollTime = (el, value) => {
        if (!el) return;
        const text = String(value);
        if (el.dataset.rollText === text) return;
        const from = el.dataset.rollText ?? el.textContent.trim();
        el.dataset.rollText = text;
        el.setAttribute('aria-label', text);
        let root = el.querySelector(':scope > .zyo-roll');
        if (!root || root.dataset.shape !== shape(text)) {
            root = build(el, shape(from) === shape(text) ? from : text);
        }
        const forward = Number(text.replace(/\D/g, '')) >= Number(from.replace(/\D/g, ''));
        [...text].forEach((char, index) => {
            const column = root.children[index]?.firstElementChild;
            if (!column || column.dataset.digit === char) return;
            const old = Number(column.dataset.digit);
            const next = Number(char);
            settle(column);
            column.dataset.digit = char;
            if (forward) {
                place(column, (next - old + 10) % 10);
            } else {
                column.style.transition = 'none';
                place(column, 10);
                void column.offsetWidth;
                column.style.transition = '';
                place(column, 10 - ((old - next + 10) % 10));
            }
            settleWhenIdle(column);
        });
    };
})();
