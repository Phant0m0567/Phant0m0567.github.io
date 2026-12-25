(() => {
    const observer = new ResizeObserver((entries) => {
        new Set(entries.map((entry) => entry.target.closest('.bio_widgets_grid'))).forEach(pack);
    });

    function pack(grid) {
        if (!grid) return;
        if (grid.dataset.zyoGap === undefined) {
            const style = getComputedStyle(grid);
            grid.dataset.zyoGap = parseFloat(style.rowGap) || 0;
            grid.dataset.zyoMargin = parseFloat(style.marginBottom) || 0;
        }
        const gap = Number(grid.dataset.zyoGap);
        const twoColumns = getComputedStyle(grid).gridTemplateColumns.split(' ').length > 1;
        grid.style.gridAutoRows = twoColumns ? '1px' : '';
        grid.style.rowGap = twoColumns ? '0px' : '';
        grid.style.marginBottom = twoColumns ? `${Number(grid.dataset.zyoMargin) - gap}px` : '';
        for (const slot of grid.children) {
            slot.style.gridRowEnd = twoColumns ? `span ${Math.ceil(slot.offsetHeight + gap)}` : '';
        }
    }

    window.zyoWidgetPack = pack;

    let queued = false;
    function watch() {
        queued = false;
        document.querySelectorAll('.bio_widgets_grid').forEach((grid) => {
            observer.observe(grid);
            for (const slot of grid.children) observer.observe(slot);
        });
    }

    watch();
    new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(watch);
    }).observe(document.body, { childList: true, subtree: true });
})();
