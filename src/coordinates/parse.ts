import type { Position } from './convert.ts';

const NUMBER = String.raw`\d+(?:\.\d+)?`;
const SIZE = String.raw`([+-]?${NUMBER})\s*(?:°\s*(?:(${NUMBER})\s*'\s*(?:(${NUMBER})\s*")?)?)?`;
const LETTER = '([NSEW])';
const pair = (angle: string) => new RegExp(String.raw`^\s*${angle}\s*[\s,;]\s*${angle}\s*$`);
const LETTER_FIRST = pair(String.raw`${LETTER}\s*${SIZE}`); // N 48.858370 E 2.294481
const LETTER_LAST = pair(String.raw`${SIZE}\s*${LETTER}?`); // 48°51'30.1" N, 2°17'40.1" E or 48.85, 2.29

interface Angle { value: number; axis?: 'latitude' | 'longitude' }

function angle(degrees: string, minutes?: string, seconds?: string, letter?: string): Angle | null {
  if (letter && /^[+-]/.test(degrees)) return null;
  if (minutes && degrees.includes('.')) return null;
  if (seconds && minutes!.includes('.')) return null;
  if (Number(minutes ?? 0) >= 60 || Number(seconds ?? 0) >= 60) return null;
  const size = Math.abs(Number(degrees)) + Number(minutes ?? 0) / 60 + Number(seconds ?? 0) / 3600;
  const negative = degrees.startsWith('-') || letter === 'S' || letter === 'W';
  return {
    value: negative ? -size : size,
    axis: letter ? (letter === 'N' || letter === 'S' ? 'latitude' : 'longitude') : undefined,
  };
}

function readAngles(text: string): [Angle | null, Angle | null] | null {
  let m = LETTER_FIRST.exec(text);
  if (m) return [angle(m[2], m[3], m[4], m[1]), angle(m[6], m[7], m[8], m[5])];
  m = LETTER_LAST.exec(text);
  return m && [angle(m[1], m[2], m[3], m[4]), angle(m[5], m[6], m[7], m[8])];
}

function parsePair(text: string): Position | null {
  let [first, second] = readAngles(text) ?? [null, null];
  if (!first || !second) return null;
  if (!first.axis !== !second.axis) return null; // "50 27 N" is one latitude, not a pair
  if (first.axis && first.axis === second.axis) return null;
  if (first.axis === 'longitude' || second.axis === 'latitude') [first, second] = [second, first];
  if (Math.abs(first.value) > 90 || Math.abs(second.value) > 180) return null;
  return { latitude: first.value, longitude: second.value };
}

/** Reads decimal degrees or degrees-minutes-seconds, latitude first unless N/S/E/W say otherwise. */
export function parsePosition(input: string): Position | null {
  // Single spaces only: long runs would make the patterns above backtrack for seconds
  const text = input.trim().replace(/\s+/g, ' ').toUpperCase()
    .replace(/[−–]/g, '-')
    .replace(/º/g, '°')
    .replace(/''|[″“”]/g, '"')
    .replace(/[′‘’]/g, "'");
  // "50,4501 30,5234": try the comma as a decimal mark first, then as a separator ("48,2")
  const decimalComma = text.includes('.') ? null : parsePair(text.replace(/(\d),(?=\d)/g, '$1.'));
  return decimalComma ?? parsePair(text);
}
