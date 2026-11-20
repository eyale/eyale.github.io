$(document).ready(function() {

    /* ===== Smooth scrolling ====== */
	$('a.scrollto').on('click', function(e){
        //store hash
        var target = this.hash;
        e.preventDefault();
		$('body').scrollTo(target, 800, {offset: 0, 'axis':'y'});

	});

});

/* ===== Motion ===== */
(function () {
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* Scroll reveal with stagger inside each group */
    var groups = [
        '.section-intro-block',
        '.apple-stats-grid > *',
        '.apple-timeline > *',
        '.apple-grid-two > *',
        '.apple-app-grid > *',
        '#support .apple-info-card',
        '.apple-contact-card',
        '.content-section .single-col-max'
    ];

    var targets = [];
    groups.forEach(function (selector) {
        var items = document.querySelectorAll(selector);
        Array.prototype.forEach.call(items, function (el, i) {
            if (el.classList.contains('reveal')) return;
            el.classList.add('reveal');
            el.style.setProperty('--reveal-delay', (i % 3) * 0.09 + 's');
            targets.push(el);
        });
    });

    if (reduceMotion || !('IntersectionObserver' in window)) {
        targets.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var el = entry.target;
                el.classList.add('is-visible');
                observer.unobserve(el);
                // Drop the stagger delay once shown so hover feels instant
                setTimeout(function () { el.style.removeProperty('--reveal-delay'); }, 1200);
                countUp(el);
            });
        }, { threshold: 0, rootMargin: '0px 0px -60px 0px' });
        targets.forEach(function (el) { observer.observe(el); });
    }

    /* Count up numbers in stat cards, e.g. "10+ years", "1.5M+ MAU" */
    function countUp(card) {
        if (reduceMotion) return;
        var value = card.querySelector && card.querySelector('.stat-value');
        if (!value) return;
        // Animate the existing text node so i18n keeps track of its source text
        var node = value.firstChild;
        if (!node || node.nodeType !== 3) return;
        var text = node.nodeValue;
        var match = text.match(/^(\d+(?:[.,]\d+)?)(.*)$/);
        if (!match) return;
        var decimalMark = match[1].indexOf(',') !== -1 ? ',' : '.';
        var end = parseFloat(match[1].replace(',', '.'));
        var decimals = (match[1].split(/[.,]/)[1] || '').length;
        var suffix = match[2];
        var duration = 1400;
        var start = null;
        function step(ts) {
            if (start === null) start = ts;
            var t = Math.min((ts - start) / duration, 1);
            var eased = 1 - Math.pow(1 - t, 3);
            node.nodeValue = (end * eased).toFixed(decimals).replace('.', decimalMark) + suffix;
            if (t < 1) requestAnimationFrame(step);
            else if (window.siteI18n) window.siteI18n.reapply();
            else node.nodeValue = text;
        }
        requestAnimationFrame(step);
    }

    /* Gentle 3D tilt on device frames (pointer devices only) */
    var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!reduceMotion && finePointer) {
        var frames = document.querySelectorAll('.apple-device-frame');
        Array.prototype.forEach.call(frames, function (frame) {
            frame.addEventListener('mousemove', function (e) {
                var r = frame.getBoundingClientRect();
                var x = (e.clientX - r.left) / r.width - 0.5;
                var y = (e.clientY - r.top) / r.height - 0.5;
                frame.style.transform = 'perspective(900px) rotateY(' + (x * 8) + 'deg) rotateX(' + (-y * 8) + 'deg) scale(1.015)';
            });
            frame.addEventListener('mouseleave', function () {
                frame.style.transform = '';
            });
        });
    }
})();

/* ===== Theme switcher: auto (default) / light / dark ===== */
(function () {
    var nav = document.querySelector('.apple-nav');
    if (!nav) return;

    var root = document.documentElement;
    var icons = {
        auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>',
        light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
        dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'
    };
    var labels = { auto: 'Auto (system) theme', light: 'Light theme', dark: 'Dark theme' };

    function current() {
        var t = root.getAttribute('data-theme');
        return t === 'light' || t === 'dark' ? t : 'auto';
    }

    var group = document.createElement('div');
    group.className = 'theme-switch';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Color theme');

    ['auto', 'light', 'dark'].forEach(function (mode) {
        var b = document.createElement('button');
        b.type = 'button';
        b.dataset.mode = mode;
        b.title = labels[mode];
        b.setAttribute('aria-label', labels[mode]);
        b.innerHTML = icons[mode];
        b.addEventListener('click', function () { apply(mode); });
        group.appendChild(b);
    });

    function sync() {
        var mode = current();
        Array.prototype.forEach.call(group.children, function (b) {
            b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false');
        });
    }

    function apply(mode) {
        if (mode === 'auto') root.removeAttribute('data-theme');
        else root.setAttribute('data-theme', mode);
        try {
            if (mode === 'auto') localStorage.removeItem('theme');
            else localStorage.setItem('theme', mode);
        } catch (e) {}
        sync();
    }

    var actions = document.createElement('div');
    actions.className = 'apple-nav-actions';
    actions.appendChild(group);
    var cta = nav.querySelector('.apple-nav-cta');
    if (cta) {
        nav.insertBefore(actions, cta);
        actions.appendChild(cta);
    } else {
        nav.appendChild(actions);
    }
    sync();
})();
