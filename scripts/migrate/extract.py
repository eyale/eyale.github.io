"""One-off: turn the legacy HTML into Astro sources. Usage: extract.py LEGACY_DIR REPO_DIR"""
import html
import json
import re
import sys
from pathlib import Path

from minidom import Node, norm, parse

legacy, repo = Path(sys.argv[1]), Path(sys.argv[2])
APPS = ['zmanim', 'coords', 'barvynka', 'torqline']
POLICIES = {'zmanim': 'privacy-policy', 'coords': 'privacy-policy-coords',
            'barvynka': 'privacy-policy-barvynka', 'torqline': 'privacy-policy-torqline'}


def write(rel, text):
    p = repo / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding='utf-8')


def dump(rel, data):
    write(rel, json.dumps(data, ensure_ascii=False, indent=2) + '\n')


def head(doc):
    meta = next(m for m in doc.find_all('meta') if m.attrs.get('name') == 'description')
    return {'title': doc.find('title').text(), 'description': meta.attrs['content']}


def img(n):
    out = {'src': n.attrs['src'].replace('../assets/', '/assets/'), 'alt': n.attrs['alt']}
    for k in ('width', 'height'):
        if k in n.attrs:
            out[k] = int(n.attrs[k])
    return out


def link(value):
    return '/pages/' + value[2:] if value.startswith('./') else value


def intro(n):
    """eyebrow / heading / copy that are direct children of n"""
    out = {}
    for c in n.children:
        if not isinstance(c, Node):
            continue
        for key, cls in (('eyebrow', 'eyebrow'), ('heading', 'section-heading'), ('copy', 'section-copy')):
            if cls in c.classes() and key not in out:
                out[key] = c.text()
    return out


def section(n):
    box = n.find('div', 'container')
    if n.attrs.get('id') == 'support':
        copies = [c for c in box.find_all('p', 'section-copy')]
        before, email, after = list(copies[0].texts())
        out = {'eyebrow': box.find('p', 'eyebrow').text(), 'heading': box.find('h2').text(),
               'before': before, 'email': email, 'after': after}
        if len(copies) > 1:
            out['note'] = copies[1].text()
        return {'support': out}
    out = intro(box)
    cards = [intro(a) for a in box.find_all('article', 'apple-info-card')]
    if cards:
        out['cards'] = cards
    gallery = box.find('div', 'app-shot-gallery')
    if gallery:
        out['shots'] = [{**img(f.find('img')), 'caption': f.find('figcaption').text()}
                        for f in gallery.find_all('figure')]
        m = re.search(r'minmax\((\d+)px', gallery.attrs.get('style', ''))
        if m:
            out['shotMinWidth'] = int(m.group(1))
    return out


def app(slug):
    doc = parse(legacy / f'pages/{slug}.html')
    main = doc.find('main')
    hero, *rest = list(main.find_all('section'))
    cols = list(hero.find('div', 'row').children)
    cols = [c for c in cols if isinstance(c, Node)]
    links = []
    for a in cols[0].find('div', 'cta-holder').find_all('a'):
        if 'app-store-badge' in a.classes():
            links.append({'kind': 'store', 'href': a.attrs['href'], 'label': a.attrs['aria-label']})
        else:
            kind = 'primary' if 'btn-primary' in a.classes() else 'secondary'
            links.append({'kind': kind, 'href': link(a.attrs['href']), 'label': a.text()})
    frame = cols[1].find('div', 'apple-device-frame')
    data = {**head(doc), 'hero': {
        'eyebrow': cols[0].find('p', 'eyebrow').text(),
        'headline': cols[0].find('h1').text(),
        'subheadline': cols[0].find('p', 'subheadline').text(),
        'links': links,
        'image': img(cols[1].find('img')),
        'phone': 'apple-device-frame-phone' in frame.classes(),
        'columns': [int(re.search(r'col-lg-(\d+)', c.attrs['class']).group(1)) for c in cols],
    }, 'sections': [section(s) for s in rest]}
    m = re.search(r'max-width:\s*(\d+)px', frame.attrs.get('style', ''))
    if m:
        data['hero']['frameMaxWidth'] = int(m.group(1))
    note = cols[0].find('p', 'section-copy')
    if note:
        data['hero']['note'] = note.text()
    dump(f'src/content/apps/{slug}.json', data)


def policy(slug, name):
    src = (legacy / f'pages/{name}.html').read_text(encoding='utf-8')
    doc = parse(legacy / f'pages/{name}.html')
    cta = doc.find('a', 'apple-nav-cta')
    body = re.search(r'<section id="content-section".*?</section>', src, re.S).group(0)
    body = body.replace('href="./', 'href="/pages/')
    dump(f'src/content/policies/{slug}.json',
         {**head(doc), 'page': name, 'backLabel': cta.text(), 'backHref': f'/pages/{slug}.html'})
    write(f'src/content/policies/{slug}.html', body + '\n')


def home():
    src = (legacy / 'index.html').read_text(encoding='utf-8')
    body = re.search(r'  <main>.*?</main>', src, re.S).group(0)

    def text(m):
        raw = m.group(1)
        if not raw.strip():
            return m.group(0)
        lead, trail = re.match(r'\s*', raw).group(0), re.search(r'\s*$', raw).group(0)
        return f">{lead}{{t({json.dumps(norm(html.unescape(raw)), ensure_ascii=False)})}}{trail}<"

    def attr(m):
        return f"{m.group(1)}={{t({json.dumps(html.unescape(m.group(2)), ensure_ascii=False)})}}"

    # Attributes last: their generated {t("...")} must not be seen as text.
    body = re.sub(r'>([^<]+)(?=<)', lambda m: text(m)[:-1] if m.group(1).strip() else m.group(0), body)
    body = re.sub(r'\b(alt|aria-label|title)="([^"]*)"', attr, body)
    body = re.sub(r'href="\./(pages/[^"]+)"', r"href={href(lang, '/\1')}", body)
    body = body.replace('src="assets/', 'src="/assets/')
    # Same name as the hero frame in AppPage.astro, so the icon can morph into it
    body = re.sub(r"('/pages/(\w+)\.html'\)\}>.*?<img class=\"logo-icon\")",
                  r'\1 style="view-transition-name: app-\2"', body, flags=re.S)
    front = ("---\nimport { href, translator, type Lang } from '../i18n/index.ts';\n\n"
             "interface Props { lang: Lang }\nconst { lang } = Astro.props;\nconst t = translator(lang);\n---\n")
    write('src/components/HomeMain.astro', front + body + '\n')
    dump('src/content/home.json', head(parse(legacy / 'index.html')))


for s in APPS:
    app(s)
    policy(s, POLICIES[s])
home()
