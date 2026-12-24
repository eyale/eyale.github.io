import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const dist = process.env.DIST ?? fileURLToPath(new URL('../dist', import.meta.url));
const read = (path: string) => readFileSync(join(dist, path), 'utf8');

const localized = ['index.html', ...['zmanim', 'coords', 'barvynka', 'torqline'].map((a) => `pages/${a}.html`)];
const policies = ['', '-coords', '-barvynka', '-torqline'].map((s) => `pages/privacy-policy${s}.html`);
const all = [...localized, ...localized.map((p) => `uk/${p}`), ...localized.map((p) => `uk-latn/${p}`), ...policies];

test('every public URL is built, and nothing else', () => {
  const built = (readdirSync(dist, { recursive: true }) as string[]).filter((f) => f.endsWith('.html'));
  assert.deepEqual(built.sort(), [...all].sort());
  for (const file of ['favicon.ico', 'CV_AntonHoncharov.pdf', 'CV_AntonHoncharov.docx']) {
    assert.ok(existsSync(join(dist, file)), file);
  }
});

test('localized pages declare their language and alternates', () => {
  for (const [prefix, lang] of [['', 'en'], ['uk/', 'uk'], ['uk-latn/', 'uk-Latn']]) {
    for (const page of localized) {
      const html = read(prefix + page);
      assert.match(html, new RegExp(`<html[^>]*lang="${lang}"`), prefix + page);
      const path = page === 'index.html' ? '' : page;
      assert.ok(html.includes(`rel="canonical" href="https://eyale.github.io/${prefix}${path}"`), prefix + page);
      for (const alt of ['en', 'uk', 'uk-Latn', 'x-default']) assert.ok(html.includes(`hreflang="${alt}"`), prefix + page);
    }
  }
});

test('internal links, images and anchors resolve', () => {
  for (const page of all) {
    for (const [, target] of read(page).matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|tel:|data:)/.test(target)) continue;
      assert.match(target, /^(\/|#)/, `${page}: relative link ${target}`);
      const [path, hash] = target.replace(/\?[^#]*/, '').split('#');
      const file = path === '' ? page : path.endsWith('/') ? `${path}index.html` : path;
      assert.ok(existsSync(join(dist, file)), `${page}: missing ${target}`);
      if (hash) assert.ok(read(file).includes(`id="${hash}"`), `${page}: no anchor ${target}`);
    }
  }
});

test('legacy libraries are gone', () => {
  for (const page of all) assert.doesNotMatch(read(page), /jquery|bootstrap|fontawesome/i, page);
});

test('React loads only on the page with the converter', () => {
  for (const page of all) {
    assert.equal(read(page).includes('<astro-island'), page.endsWith('pages/coords.html'), page);
  }
  assert.ok(read('pages/coords.html').includes('36U UA 24182 91607'), 'converter is readable without JavaScript');
});
