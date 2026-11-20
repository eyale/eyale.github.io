/*
 * Ukrainian Cyrillic -> Ukrainian Latin (Jireček / Їречеківка) transliteration.
 *
 * Deterministic, dependency-free. Non-Cyrillic text (GitHub, iOS, SwiftUI, numbers,
 * punctuation) passes through untouched, so brand and tech names are preserved.
 *
 * Rules:
 *   ж ž · ч č · ш š · щ šč · г h · ґ g · х ch · ц c · в v · й j
 *   а a · е e · и y · і i · о o · у u
 *   я ja · ю ju · є je · ї ji   (word start, after vowels, apostrophe, ь, other consonants)
 *   д т з с ц л н + ь          -> ď ť ź ś ć ĺ ń
 *   д т з с ц л н + я ю є ьо   -> ďa ťu śe ĺo ...
 *   apostrophe is dropped:      пам'ять -> pamjať
 */
(function (root) {
    var BASE = {
        'а': 'a', 'б': 'b', 'в': 'v', 'г': 'h', 'ґ': 'g', 'д': 'd', 'е': 'e', 'ж': 'ž',
        'з': 'z', 'и': 'y', 'і': 'i', 'й': 'j', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n',
        'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'ch',
        'ц': 'c', 'ч': 'č', 'ш': 'š', 'щ': 'šč',
        // Russian-only letters, in case they appear in quoted text
        'ё': 'jo', 'ы': 'y', 'э': 'e', 'ъ': ''
    };
    var SOFT = { 'д': 'ď', 'т': 'ť', 'з': 'ź', 'с': 'ś', 'ц': 'ć', 'л': 'ĺ', 'н': 'ń' };
    var IOTATED = { 'я': 'a', 'ю': 'u', 'є': 'e', 'ї': 'i' };
    var APOSTROPHES = "'’ʼ`";
    var UPPER_MAP = { 'ď': 'Ď', 'ť': 'Ť', 'ź': 'Ź', 'ś': 'Ś', 'ć': 'Ć', 'ĺ': 'Ĺ', 'ń': 'Ń', 'ž': 'Ž', 'č': 'Č', 'š': 'Š' };

    function isCyr(ch) { return !!ch && /[Ѐ-ӿ]/.test(ch); }
    function isUpper(ch) { return !!ch && ch !== ch.toLowerCase(); }
    function isLetter(ch) { return !!ch && ch.toLowerCase() !== ch.toUpperCase(); }

    function up(s) {
        return s.split('').map(function (c) { return UPPER_MAP[c] || c.toUpperCase(); }).join('');
    }

    function applyCase(out, srcChar, prevChar, nextChar) {
        if (!out || !isUpper(srcChar)) return out;
        // Whole word in caps (e.g. "ЩО", "УКР") -> uppercase everything
        var neighbourUpper = (isLetter(nextChar) && isUpper(nextChar)) || (isLetter(prevChar) && isUpper(prevChar) && !isLetter(nextChar));
        if (neighbourUpper && out.length > 1) return up(out);
        return up(out.charAt(0)) + out.slice(1);
    }

    function transliterate(text) {
        if (!text) return text;
        var res = '';
        var chars = Array.from(text);
        for (var i = 0; i < chars.length; i++) {
            var ch = chars[i];
            var lo = ch.toLowerCase();
            var prev = chars[i - 1];
            var next = chars[i + 1];
            var nextLo = next ? next.toLowerCase() : '';

            if (!isCyr(ch)) {
                // Drop apostrophe inside a Ukrainian word (before я, ю, є, ї)
                if (APOSTROPHES.indexOf(ch) !== -1 && isCyr(prev) && IOTATED[nextLo] !== undefined) continue;
                res += ch;
                continue;
            }

            var out;
            if (SOFT[lo]) {
                if (nextLo === 'ь') {
                    // ль -> ĺ, сьо -> śo; skip the soft sign
                    out = SOFT[lo];
                    i++;
                } else if (IOTATED[nextLo] !== undefined && nextLo !== 'ї') {
                    // ля -> ĺa, тю -> ťu, нє -> ńe (ї always stays "ji")
                    out = SOFT[lo] + IOTATED[nextLo];
                    var vowel = chars[i + 1];
                    // Case of the vowel: keep caps words fully uppercase
                    var o = applyCase(out, ch, prev, chars[i + 2]);
                    if (isUpper(ch) && isUpper(vowel)) o = up(out);
                    else if (!isUpper(ch) && isUpper(vowel)) o = out.charAt(0) + up(out.slice(1));
                    res += o;
                    i++;
                    continue;
                } else {
                    out = BASE[lo];
                }
            } else if (IOTATED[lo] !== undefined) {
                out = 'j' + IOTATED[lo];
            } else if (lo === 'ь') {
                // ь after a non-softening consonant: drop it; ьо -> jo
                if (nextLo === 'о') { out = 'j'; }
                else { out = ''; }
            } else {
                out = BASE[lo] !== undefined ? BASE[lo] : ch;
            }

            res += applyCase(out, ch, prev, next);
        }
        return res;
    }

    var api = { transliterate: transliterate };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.UkLatn = api;
})(this);
