"""One-off: compare text, image alts and links of dist with the legacy site.
Usage: parity.py LEGACY_DIR REPO_DIR"""
import json
import sys
from pathlib import Path
from posixpath import join, normpath

from minidom import parse

legacy, repo = Path(sys.argv[1]), Path(sys.argv[2])
uk = json.loads((repo / 'src/i18n/uk.json').read_text(encoding='utf-8'))
APPS = ['pages/zmanim.html', 'pages/coords.html', 'pages/barvynka.html', 'pages/torqline.html']
POLICIES = ['pages/privacy-policy.html', 'pages/privacy-policy-coords.html',
            'pages/privacy-policy-barvynka.html', 'pages/privacy-policy-torqline.html']


def absolute(page, href):
    if href.startswith(('http', 'mailto:', 'tel:', '#', '/')):
        return href
    return normpath(join('/' + page, '..', href))


def content(path, page, tr=lambda s: s):
    doc = parse(path)
    main = doc.find('main') or doc.find('section', 'content-section')
    return {
        'title': [tr(doc.find('title').text())],
        'text': [tr(x) for x in main.texts()],
        'alt': [tr(i.attrs['alt']) for i in main.find_all('img')],
        'src': [absolute(page, i.attrs['src']) for i in main.find_all('img')],
        'href': [absolute(page, a.attrs['href']) for a in main.find_all('a')],
    }


def localized(href):
    return '/uk' + href if href.lstrip('/') in APPS else href


bad = 0
for page in ['index.html', *APPS, *POLICIES]:
    variants = [('en', page)] + ([('uk', 'uk/' + page)] if page not in POLICIES else [])
    for lang, out in variants:
        old = content(legacy / page, page, (lambda s: uk.get(s, s)) if lang == 'uk' else (lambda s: s))
        if lang == 'uk':
            old['href'] = [localized(h) for h in old['href']]
        new = content(repo / 'dist' / out, page)
        for key in old:
            if old[key] != new[key]:
                bad += 1
                pair = next(((a, b) for a, b in zip(old[key], new[key]) if a != b), (old[key], new[key]))
                print(f'DIFF {out} {key}\n  old: {str(pair[0])[:300]}\n  new: {str(pair[1])[:300]}')
print('parity OK' if not bad else f'{bad} differences')
sys.exit(bool(bad))
