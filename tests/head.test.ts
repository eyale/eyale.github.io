import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/scripts/head.js', import.meta.url), 'utf8');

function visit(address: string, lang: string, stored: Record<string, string> = {}, localized = true) {
  const store = { ...stored };
  const attrs: Record<string, string> = { lang };
  if (localized) attrs['data-localized'] = '';
  let redirect: string | null = null;
  let cleaned: string | null = null;
  const classes: string[] = [];
  const listeners: Record<string, (event: { viewTransition: object | null }) => void> = {};
  vm.runInNewContext(source, {
    URL,
    addEventListener: (type: string, listener: (event: { viewTransition: object | null }) => void) => { listeners[type] = listener; },
    history: { state: null, replaceState: (_state: unknown, _title: string, to: string) => { cleaned = to; } },
    document: { documentElement: {
      getAttribute: (k: string) => attrs[k] ?? null,
      hasAttribute: (k: string) => k in attrs,
      setAttribute: (k: string, v: string) => { attrs[k] = v; },
      classList: { add: (name: string) => { classes.push(name); } },
    } },
    localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } },
    location: { href: `https://site.test${address}`, replace: (to: string) => { redirect = to; } },
  });
  const reveal = (viewTransition: object | null) => { listeners.pagereveal?.({ viewTransition }); return classes; };
  return { redirect, cleaned, store, attrs, reveal };
}

test('old ?lang= links go to the localized page', () => {
  assert.equal(visit('/pages/coords.html?lang=uk', 'en').redirect, '/uk/pages/coords.html');
  assert.equal(visit('/?lang=uk-latn#apps', 'en').redirect, '/uk-latn/#apps');
  assert.equal(visit('/uk-latn/pages/coords.html?lang=en', 'uk-Latn').redirect, '/pages/coords.html');
  assert.equal(visit('/?lang=uk', 'en').store.lang, 'uk');
  assert.equal(visit('/uk-latn/pages/coords.html?lang=en', 'uk-Latn').store.lang, 'en');
});

test('a stored language is applied on English pages', () => {
  assert.equal(visit('/pages/zmanim.html', 'en', { lang: 'uk' }).redirect, '/uk/pages/zmanim.html');
});

test('no redirect when already right, unknown or not localized', () => {
  assert.equal(visit('/', 'en').redirect, null);
  assert.equal(visit('/', 'en', { lang: 'xx' }).redirect, null);
  assert.equal(visit('/uk/', 'uk', { lang: 'en' }).redirect, null);
  assert.equal(visit('/uk/?lang=uk', 'uk').redirect, null);
  assert.equal(visit('/pages/privacy-policy.html', 'en', { lang: 'uk' }, false).redirect, null);
});

test('?lang= on the right page is stored and removed from the address', () => {
  const page = visit('/?lang=en#apps', 'en', { lang: 'uk' });
  assert.equal(page.redirect, null);
  assert.equal(page.store.lang, 'en');
  assert.equal(page.cleaned, '/#apps');
  assert.equal(visit('/uk/?a=1&lang=uk#apps', 'uk').cleaned, '/uk/?a=1#apps');
  assert.equal(visit('/?a=1', 'en').cleaned, null);
});

test('restores the theme', () => {
  assert.equal(visit('/', 'en', { theme: 'dark' }).attrs['data-theme'], 'dark');
  assert.equal(visit('/', 'en', { theme: 'x' }).attrs['data-theme'], undefined);
});

test('marks a page reached through a view transition', () => {
  assert.deepEqual(visit('/', 'en').reveal({}), ['from-page']);
  assert.deepEqual(visit('/', 'en').reveal(null), []);
  assert.deepEqual(visit('/pages/privacy-policy.html', 'en', {}, false).reveal({}), ['from-page']);
});

// GitHub Pages decodes %2f and normalises, so these paths serve real pages. Neither navigating
// nor rewriting the address may resolve to another host.
const tail = 'evil.example/..%2fpages/coords.html';

test('a redirect never leaves the site', () => {
  for (const [address, lang] of [
    [`/uk//${tail}?lang=en`, 'uk'],
    [`//${tail}?lang=en`, 'uk'],
    [`//${tail}?lang=uk`, 'en'],
    [`/uk//${tail}?lang=uk`, 'en'],
    [`/uk-latn//${tail}?lang=en`, 'uk-Latn'],
    [`/uk///${tail}?lang=en`, 'uk'],
    [`/uk/\\${tail}?lang=en`, 'uk'],
  ]) {
    const { redirect } = visit(address, lang);
    assert.ok(redirect, address);
    assert.equal(new URL(redirect, 'https://site.test').origin, 'https://site.test', `${address} -> ${redirect}`);
  }
});

test('cleaning the address never points at another host', () => {
  for (const [address, lang] of [[`//${tail}?lang=en`, 'en'], [`///${tail}?lang=uk`, 'uk'], [`/\\${tail}?lang=en`, 'en']]) {
    const { cleaned } = visit(address, lang);
    assert.ok(cleaned, address);
    // replaceState throws SecurityError in a browser for a URL on another origin.
    assert.equal(new URL(cleaned, 'https://site.test').origin, 'https://site.test', `${address} -> ${cleaned}`);
  }
});

test('an inherited object property is not a requested language', () => {
  for (const name of ['constructor', 'toString', '__proto__']) {
    assert.equal(visit(`/uk/?lang=${name}`, 'uk').redirect, null, name);
    assert.equal(visit(`/?lang=${name}`, 'en', { lang: 'uk' }).redirect, '/uk/', name);
  }
});
