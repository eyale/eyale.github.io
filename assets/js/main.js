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
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        targets.forEach(function (el) { observer.observe(el); });
    }

    /* Count up numbers in stat cards, e.g. "10+ years", "1.5M+ MAU" */
    function countUp(card) {
        if (reduceMotion) return;
        var value = card.querySelector && card.querySelector('.stat-value');
        if (!value) return;
        var text = value.textContent;
        var match = text.match(/^(\d+(?:\.\d+)?)(.*)$/);
        if (!match) return;
        var end = parseFloat(match[1]);
        var decimals = (match[1].split('.')[1] || '').length;
        var suffix = match[2];
        var duration = 1400;
        var start = null;
        function step(ts) {
            if (start === null) start = ts;
            var t = Math.min((ts - start) / duration, 1);
            var eased = 1 - Math.pow(1 - t, 3);
            value.textContent = (end * eased).toFixed(decimals) + suffix;
            if (t < 1) requestAnimationFrame(step);
            else value.textContent = text;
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
