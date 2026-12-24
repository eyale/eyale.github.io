import assert from 'node:assert/strict';
import { test } from 'node:test';
import { href, localizedParams, translator } from '../src/i18n/index.ts';
import { transliterate } from '../src/i18n/translit.ts';

test('transliterates Ukrainian to Jireček Latin', () => {
  assert.equal(transliterate('розумійте, що каже ваше авто'), 'rozumijte, ščo kaže vaše avto');
  assert.equal(transliterate("пам'ять"), 'pamjať');
  assert.equal(transliterate('ЩО'), 'ŠČO');
  assert.equal(transliterate('SwiftUI 6'), 'SwiftUI 6');
});

test('translates known text and keeps text that stays in English', () => {
  assert.equal(translator('en')('Contact'), 'Contact');
  assert.match(translator('uk')('Contact'), /[а-яіїєґ]/i);
  assert.doesNotMatch(translator('uk-Latn')('Contact'), /[а-яіїєґ]/i);
  assert.equal(translator('uk')('GitHub'), 'GitHub');
  assert.equal(translator('uk')('someone@example.com'), 'someone@example.com');
});

test('a missing translation throws', () => {
  assert.throws(() => translator('uk')('Not in the dictionary'), /No Ukrainian text/);
});

test('builds localized paths', () => {
  assert.equal(href('en', '/pages/coords.html'), '/pages/coords.html');
  assert.equal(href('uk', '/'), '/uk/');
  assert.equal(href('uk-Latn', '/pages/coords.html'), '/uk-latn/pages/coords.html');
  assert.deepEqual(localizedParams.map((p) => p.params.lang), ['uk', 'uk-latn']);
});
