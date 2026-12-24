import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { formatDecimal, formatDms, formatMgrs, formatUtm } from '../src/coordinates/convert.ts';
import { parsePosition } from '../src/coordinates/parse.ts';

// Written by the converter of the Coords app itself
const reference: { latitude: number; longitude: number; decimal: string; dms: string; utm: string; mgrs: string }[] =
  JSON.parse(readFileSync(new URL('./coords-app-reference.json', import.meta.url), 'utf8'));

test('gives the same text as the Coords app', () => {
  assert.ok(reference.length >= 40);
  for (const { latitude, longitude, ...expected } of reference) {
    const position = { latitude, longitude };
    assert.deepEqual({
      decimal: formatDecimal(position),
      dms: formatDms(position),
      utm: formatUtm(position) ?? 'Outside UTM range',
      mgrs: formatMgrs(position) ?? 'Outside MGRS range',
    }, expected, `${latitude}, ${longitude}`);
  }
});

test('reads the formats people paste', () => {
  const eiffel = { latitude: 48.85837, longitude: 2.294481 };
  for (const text of [
    '48.858370, 2.294481', '48.858370,2.294481', ' 48.858370  2.294481 ', '48.858370; 2.294481',
    '48,858370 2,294481', '48,858370, 2,294481', '48.858370° N, 2.294481° E', 'N 48.858370 E 2.294481',
    '2.294481 E, 48.858370 N', '48.858370n 2.294481e',
  ]) assert.deepEqual(parsePosition(text), eiffel, text);
  assert.deepEqual(parsePosition('-22.951916, -43.210487'), { latitude: -22.951916, longitude: -43.210487 });
  assert.deepEqual(parsePosition('−22.951916, −43.210487'), { latitude: -22.951916, longitude: -43.210487 });
  assert.deepEqual(parsePosition('–22.951916, –43.210487'), { latitude: -22.951916, longitude: -43.210487 });
  assert.deepEqual(parsePosition('50.4501º 30.5234º'), { latitude: 50.4501, longitude: 30.5234 });
  assert.deepEqual(parsePosition('48,2'), { latitude: 48, longitude: 2 });
});

test('reads degrees, minutes and seconds', () => {
  for (const text of ['48°51′30.1″ N  2°17′40.1″ E', `48°51'30.1"N 2°17'40.1"E`, `48° 51' 30.1'' N, 2° 17' 40.1'' E`]) {
    const position = parsePosition(text);
    assert.ok(position, text);
    assert.equal(formatDms(position), '48°51′30.1″ N  2°17′40.1″ E');
  }
  assert.deepEqual(parsePosition(`22°30' S 43°15' W`), { latitude: -22.5, longitude: -43.25 });
});

test('rejects what is not a position', () => {
  for (const text of [
    '', 'Kyiv', '48.85', '4885', '91, 0', '0, 181', '48.85 N, 2.29 N', '-48.85 S, 2.29 E', `48°60' N 2°17' E`,
    '50,4501,30,5234', '1, 2, 3', '1,2,3', '48,5,10', '50 27 N', '50,30 N', '48.85 2.29 E', `48°30.5'10" N 2° E`, '1e5, 2', 'NaN, NaN', `48.5°30' N 2° E`,
  ]) assert.equal(parsePosition(text), null, text);
});

test('long pasted text is rejected quickly', () => {
  const started = performance.now();
  for (const gap of [' ', '\t', '\u00a0']) {
    assert.equal(parsePosition(`1${gap.repeat(300)}x`), null);
    assert.deepEqual(parsePosition(`1${gap.repeat(300)}2`), { latitude: 1, longitude: 2 });
  }
  assert.ok(performance.now() - started < 200);
});
