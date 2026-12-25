window.zyoTabTitle = (text, effect, write) => {
    const chars = Array.from(text);
    let timer = 0;
    if (![1, 2, 3].includes(effect) || (effect === 1 && chars.length < 2) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        write(text);
        return () => {};
    }
    if (effect === 1) {
        let index = 0;
        let deleting = false;
        const type = () => {
            write(chars.slice(0, deleting ? index : index + 1).join(''));
            index += deleting ? -1 : 1;
            if (deleting ? index === 0 : index === chars.length) {
                deleting = !deleting;
                timer = setTimeout(type, 0);
                return;
            }
            timer = setTimeout(type, 350);
        };
        type();
    } else if (effect === 2) {
        const loop = Array.from(text + ' • ');
        const scroll = () => {
            do {
                loop.push(loop.shift());
            } while (/\s/.test(loop[0]));
            write(loop.join(''));
            timer = setTimeout(scroll, 280);
        };
        write(text);
        timer = setTimeout(scroll, 280);
    } else {
        let visible = true;
        const blink = () => {
            visible = !visible;
            write(visible ? text : '​');
            timer = setTimeout(blink, 600);
        };
        write(text);
        timer = setTimeout(blink, 600);
    }
    return () => clearTimeout(timer);
};
