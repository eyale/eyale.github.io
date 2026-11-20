/*
 * Site localization: English (source HTML), Ukrainian Cyrillic (uk) and
 * Ukrainian Latin / Jireček (uk-Latn).
 *
 * - English text in the HTML is the key into window.I18N_UK.
 * - uk-Latn is generated from uk by UkLatn.transliterate (override with { uk, latn }).
 * - Choice comes from ?lang= (en | uk | uk-latn), then localStorage, then English.
 */
(function () {
    var dict = window.I18N_UK || {};
    var translit = window.UkLatn ? window.UkLatn.transliterate : function (s) { return s; };
    var STORAGE_KEY = 'lang';
    var LANGS = [
        { code: 'en', label: 'EN', name: 'English' },
        { code: 'uk', label: 'УКР', name: 'Українська' },
        { code: 'uk-Latn', label: 'LAT', name: 'Ukrajinśka (latynka)' }
    ];
    var ATTRS = ['alt', 'aria-label', 'title', 'placeholder'];
    var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, svg: 1, SVG: 1, TEXTAREA: 1 };
    var latnCache = {};
    var current = 'en';

    function normalize(code) {
        if (!code) return null;
        code = String(code).toLowerCase();
        if (code === 'en') return 'en';
        if (code === 'uk' || code === 'ua' || code === 'ukr') return 'uk';
        if (code === 'uk-latn' || code === 'lat' || code === 'latn') return 'uk-Latn';
        return null;
    }

    function translate(source, lang) {
        if (lang === 'en') return source;
        var key = source.replace(/\s+/g, ' ').trim();
        if (!key) return source;
        var entry = dict[key];
        if (entry === undefined) return source;
        var uk = typeof entry === 'string' ? entry : entry.uk;
        var out;
        if (lang === 'uk') {
            out = uk;
        } else if (typeof entry === 'object' && entry.latn) {
            out = entry.latn;
        } else {
            out = latnCache[key] || (latnCache[key] = translit(uk));
        }
        // Keep surrounding whitespace of the original text node
        var lead = source.match(/^\s*/)[0];
        var trail = source.match(/\s*$/)[0];
        return lead + out + trail;
    }

    function walk(node, lang) {
        if (node.nodeType === 3) {
            if (node.__i18nSrc === undefined) node.__i18nSrc = node.nodeValue;
            var next = translate(node.__i18nSrc, lang);
            if (node.nodeValue !== next) node.nodeValue = next;
            return;
        }
        if (node.nodeType !== 1 || SKIP_TAGS[node.tagName] || node.hasAttribute('data-i18n-skip')) return;
        if (!node.__i18nAttrs) node.__i18nAttrs = {};
        for (var a = 0; a < ATTRS.length; a++) {
            var name = ATTRS[a];
            if (!node.hasAttribute(name)) continue;
            if (node.__i18nAttrs[name] === undefined) node.__i18nAttrs[name] = node.getAttribute(name);
            node.setAttribute(name, translate(node.__i18nAttrs[name], lang));
        }
        for (var c = node.firstChild; c; c = c.nextSibling) walk(c, lang);
    }

    function applyHead(lang) {
        var title = document.querySelector('title');
        if (title) {
            if (title.__i18nSrc === undefined) title.__i18nSrc = title.textContent;
            document.title = translate(title.__i18nSrc, lang);
        }
        var meta = document.querySelector('meta[name="description"]');
        if (meta) {
            if (meta.__i18nSrc === undefined) meta.__i18nSrc = meta.getAttribute('content');
            meta.setAttribute('content', translate(meta.__i18nSrc, lang));
        }
    }

    function apply(lang) {
        current = lang;
        document.documentElement.setAttribute('lang', lang);
        applyHead(lang);
        walk(document.body, lang);
        syncSwitcher();
    }

    function setLang(lang) {
        try {
            if (lang === 'en') localStorage.removeItem(STORAGE_KEY);
            else localStorage.setItem(STORAGE_KEY, lang);
        } catch (e) {}
        // Keep the URL shareable / matching hreflang alternates
        if (window.history && history.replaceState) {
            var url = new URL(window.location.href);
            if (lang === 'en') url.searchParams.delete('lang');
            else url.searchParams.set('lang', lang === 'uk' ? 'uk' : 'uk-latn');
            history.replaceState(null, '', url.pathname + url.search + url.hash);
        }
        apply(lang);
    }

    /* ---- Switcher: EN · УКР · LAT ---- */
    var switcher;
    function buildSwitcher() {
        var nav = document.querySelector('.apple-nav');
        if (!nav) return;
        var host = nav.querySelector('.apple-nav-actions') || nav;
        switcher = document.createElement('div');
        switcher.className = 'lang-switch';
        switcher.setAttribute('role', 'group');
        switcher.setAttribute('aria-label', 'Language');
        LANGS.forEach(function (l) {
            var b = document.createElement('button');
            b.type = 'button';
            b.textContent = l.label;
            b.lang = l.code;
            b.title = l.name;
            b.dataset.lang = l.code;
            b.setAttribute('data-i18n-skip', '');
            b.addEventListener('click', function () { setLang(l.code); });
            switcher.appendChild(b);
        });
        host.insertBefore(switcher, host.firstChild);
    }

    function syncSwitcher() {
        if (!switcher) return;
        Array.prototype.forEach.call(switcher.children, function (b) {
            b.setAttribute('aria-pressed', b.dataset.lang === current ? 'true' : 'false');
        });
    }

    var initial = null;
    try { initial = normalize(new URLSearchParams(window.location.search).get('lang')); } catch (e) {}
    if (initial) {
        try {
            if (initial === 'en') localStorage.removeItem(STORAGE_KEY);
            else localStorage.setItem(STORAGE_KEY, initial);
        } catch (e) {}
    } else {
        try { initial = normalize(localStorage.getItem(STORAGE_KEY)); } catch (e) {}
    }

    buildSwitcher();
    apply(initial || 'en');

    window.siteI18n = {
        get lang() { return current; },
        set: setLang,
        reapply: function () { apply(current); }
    };
})();
