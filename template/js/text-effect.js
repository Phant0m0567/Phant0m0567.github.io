function neonEffect(element) {
    const p = document.querySelector(element);
    const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 720;
    if (isMobile){
        console.log('dont support mobile device');
        return;
    };
    const text = p.textContent.trim();
    p.textContent = "";
    const wrapper = document.createElement("div");
    wrapper.style.textShadow = "0px 0px 3px, 0px 0px 8px, 0px 0px 12px";
    p.appendChild(wrapper);
    
    const spans = [];
    for (const char of text) {
        const span = document.createElement("span");
        span.textContent = char === " " ? "\u00A0" : char;
        wrapper.appendChild(span);
        spans.push(span);
    }
    function randomDim() {
        const i = Math.floor(Math.random() * spans.length);
        const s = spans[i];
        s.style.opacity = "0.3";
        setTimeout(() => {
            s.style.opacity = "1";
        }, 400);
    }
    function loop() {
        if (!p.isConnected) return;
        randomDim();
        const delay = 500 + Math.random() * 1100;
        setTimeout(loop, delay);
    }
    loop()
}
function textWaveEffectTitle(element) {
    const textElement = document.querySelector(element);
    if (!textElement) return;

    let index = 0;
    const nodes = textElement.textContent.split(/(\s+)/).filter(Boolean).map(token => {
        if (/^\s+$/.test(token)) return document.createTextNode(' ');

        const word = document.createElement('span');
        word.className = 'wave-word';
        Array.from(token).forEach(char => {
            const span = document.createElement('span');
            span.className = 'wave-char';
            span.style.setProperty('--char-delay', `${index++ * 90}ms`);
            span.textContent = char;
            word.appendChild(span);
        });
        return word;
    });

    textElement.replaceChildren(...nodes);
    textElement.classList.add('zyo-name-wave');
}
const zyoDescriptionEffects = { 1: 'wave', 2: 'wave2', 3: 'rainbow', 4: 'gradient', 5: 'shimmer', 6: 'glow' };
const zyoDescriptionEffectTiming = { wave: [90, 1800], wave2: [55, 2000] };
function zyoDescriptionEffect(el, effect) {
    const element = typeof el === 'string' ? document.querySelector(el) : el;
    const name = zyoDescriptionEffects[effect];
    if (!element || !name) return;
    Object.values(zyoDescriptionEffects).forEach((item) => element.classList.remove('desc_fx_' + item));
    element.classList.add('desc_fx', 'desc_fx_' + name);
    const timing = zyoDescriptionEffectTiming[name];
    if (!timing || element.querySelector('.desc_fx_word')) return;
    const [step, cycle] = timing;
    const segmenter = window.Intl && Intl.Segmenter ? new Intl.Segmenter() : null;
    const split = (text) => (segmenter ? Array.from(segmenter.segment(text), (part) => part.segment) : Array.from(text));
    const skip = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE']);
    let index = 0;
    const unit = (text) => {
        const span = document.createElement('span');
        span.className = 'desc_fx_char';
        span.style.animationDelay = (index * step) % cycle - cycle + 'ms';
        span.textContent = text;
        index++;
        return span;
    };
    const wrap = (node) => {
        Array.from(node.childNodes).forEach((child) => {
            if (child.nodeType === Node.ELEMENT_NODE) {
                if (!skip.has(child.tagName)) wrap(child);
                return;
            }
            if (child.nodeType !== Node.TEXT_NODE || child.nodeValue.trim() === '') return;
            const fragment = document.createDocumentFragment();
            child.nodeValue.split(/(\s+)/).forEach((token) => {
                if (token === '') return;
                if (/^\s+$/.test(token)) {
                    fragment.append(token);
                    return;
                }
                const word = document.createElement('span');
                word.className = 'desc_fx_word';
                split(token).forEach((char) => word.append(unit(char)));
                fragment.append(word);
            });
            child.replaceWith(fragment);
        });
    };
    wrap(element);
}
function textWaveEffectDescription(el) {
    const textElement = typeof el === 'string' ? document.querySelector(el) : el;
    const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 720;
    
    if (!textElement) return;

    if (textElement.dataset.wavePrepared === '1') return;

    const skipTags = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION']);

    function buildWaveFragment(text) {
        const fragment = document.createDocumentFragment();
        const tokens = text.split(/(\s+)/);

        tokens.forEach(token => {
            if (token === '') return;

            if (/^\s+$/.test(token)) {
                fragment.appendChild(document.createTextNode(token));
                return;
            }

            const word = document.createElement('span');
            word.className = 'wave-word';
            word.style.display = 'inline-block';
            word.style.whiteSpace = 'nowrap';

            Array.from(token).forEach(char => {
                const span = document.createElement('span');
                span.className = 'wave-char';
                span.textContent = char;
                word.appendChild(span);
            });

            fragment.appendChild(word);
        });

        return fragment;
    }

    function wrapTextNodes(node) {
        Array.from(node.childNodes).forEach(child => {
            if (child.nodeType === Node.TEXT_NODE) {
                if (child.nodeValue === '') return;
                child.replaceWith(buildWaveFragment(child.nodeValue));
                return;
            }

            if (child.nodeType !== Node.ELEMENT_NODE) return;
            if (skipTags.has(child.tagName)) return;
            if (child.classList.contains('wave-char') || child.classList.contains('wave-word')) return;

            wrapTextNodes(child);
        });
    }

    if (textElement._zyoWaveStop) textElement._zyoWaveStop();

    wrapTextNodes(textElement);
    textElement.dataset.wavePrepared = '1';

    const spans = Array.from(textElement.querySelectorAll('.wave-char'));
    const totalChars = spans.length;
    if (totalChars === 0) return;

    const config = isMobile
        ? { speed: 0.5, waveWidth: 6, waveInterval: 4000, fps: 30 }
        : { speed: 0.09, waveWidth: 8, waveInterval: 2500, fps: 60 };
    const charsPerMs = config.speed * config.fps / 1000;
    const halfWidth = config.waveWidth / 2;
    const waveLife = (totalChars + 2) / charsPerMs;
    const frameGap = 1000 / config.fps - 1;
    const levels = new Float32Array(totalChars).fill(-1);
    let start = null;
    let lastFrame = 0;
    let frame = 0;

    spans.forEach(span => { span.style.display = 'inline-block'; });

    function stop() {
        cancelAnimationFrame(frame);
        textElement._zyoWaveStop = null;
    }

    function tick(now) {
        if (!spans[0].isConnected) {
            stop();
            return;
        }
        frame = requestAnimationFrame(tick);
        if (now - lastFrame < frameGap) return;
        lastFrame = now;
        if (start === null) start = now;

        const elapsed = now - start;
        const positions = [];
        for (let k = Math.floor(elapsed / config.waveInterval); k >= 0; k--) {
            const age = elapsed - k * config.waveInterval;
            if (age > waveLife) break;
            positions.push(0.5 + age * charsPerMs);
        }

        for (let i = 0; i < totalChars; i++) {
            let total = 0;
            for (let p = 0; p < positions.length; p++) {
                const distance = Math.abs(i - positions[p]);
                if (distance < halfWidth) total += Math.cos((distance / halfWidth) * Math.PI / 2);
            }
            const level = Math.round(Math.min(1, total) * 50) / 50;
            if (level === levels[i]) continue;
            levels[i] = level;
            const style = spans[i].style;
            style.opacity = 0.5 + level * 0.5;
            style.transform = level > 0 ? `scale(${1 + level * 0.1}) rotate(0.02deg)` : 'rotate(0.02deg)';
            style.textShadow = level > 0 ? `0 0 ${level * 10}px` : '';
        }
    }

    textElement._zyoWaveStop = stop;
    frame = requestAnimationFrame(tick);
}
function scramEffect1(el) {
    const element = document.querySelector(el);
    if (!element) return;
    const text = element.textContent;
    if (!text) return;
    const reservedHeight = element.getBoundingClientRect().height;
    if (reservedHeight > 0) {
        element.style.minHeight = `${reservedHeight}px`;
    }
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*+-/:;?<>';
    const writeSpeed = 5;      
    const eraseSpeed = 40;
    const scrambleDelay = 40;
    const scrambleFrames = 3; 
    const loopDelay = 2500;
    async function scrambleCurrent(targetText) {
        for (let f = 0; f < scrambleFrames; f++) {
            let output = '';
            for (let i = 0; i < targetText.length; i++) {
                if (Math.random() < 0.3) {
                    output += chars[Math.floor(Math.random() * chars.length)];
                } else {
                    output += targetText[i];
                }
            }
            element.textContent = output;
            await new Promise(r => setTimeout(r, scrambleDelay));
        }
        element.textContent = targetText;
    }
    async function writeText(str) {
        let current = '';
        for (let i = 0; i < str.length; i++) {
        current += str[i];
        await scrambleCurrent(current);
        await new Promise(r => setTimeout(r, writeSpeed));
        }
    }
    async function eraseText() {
        let current = element.textContent;
        while (current.length > 1) {
        current = current.slice(0, -1);
        element.textContent = current;
        await new Promise(r => setTimeout(r, eraseSpeed));
        }

        // Never render an empty title: some flex layouts collapse its line box.
        element.textContent = '\u00A0';
        await new Promise(r => setTimeout(r, eraseSpeed));
    }
    async function loop() {
        while (element.isConnected) {
        await writeText(text);
            await new Promise(r => setTimeout(r, loopDelay));
            await eraseText();
            await new Promise(r => setTimeout(r, 100));
        }
    }

    loop();
}
function scramEffect2(element) {
    const textElement = document.querySelector(element);
    if (!textElement) return;
    const originalText = textElement.textContent;
    if (!originalText) return;
    const reservedHeight = textElement.getBoundingClientRect().height;
    if (reservedHeight > 0) {
        textElement.style.minHeight = `${reservedHeight}px`;
    }
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
    
    let currentIndex = 0;
    let scrambleFrames = 0;
    const scrambleDuration = 6;
    const delayBetweenChars = 50;

    function getRandomChar() {
        return chars[Math.floor(Math.random() * chars.length)];
    }

    function scrambleText() {
        if (!textElement.isConnected) return;
        if (currentIndex >= originalText.length) {
            setTimeout(() => {
                currentIndex = 0;
                scrambleFrames = 0;
                // Keep the title's line box during the pause between cycles.
                textElement.textContent = '\u00A0';
                scrambleText();
            }, 3000);
            return;
        }

        let displayText = '';
        for (let i = 0; i < currentIndex; i++) {
            displayText += originalText[i];
        }
        if (scrambleFrames < scrambleDuration) {
            displayText += getRandomChar();
            scrambleFrames++;
        } else {
            displayText += originalText[currentIndex];
            currentIndex++;
            scrambleFrames = 0;
        }
        for (let i = currentIndex + 1; i < originalText.length; i++) {
            if (originalText[i] === ' ') {
                displayText += ' ';
            } else {
                displayText += getRandomChar();
            }
        }

        textElement.textContent = displayText;
        setTimeout(scrambleText, delayBetweenChars);
    }
    scrambleText();
}
