import same from './same.json' with { type: 'json' };
import uk from './uk.json' with { type: 'json' };
import { transliterate } from './translit.ts';

export type Lang = 'en' | 'uk' | 'uk-Latn';

export const LANGS: { code: Lang; prefix: string; label: string; name: string }[] = [
  { code: 'en', prefix: '', label: 'EN', name: 'English' },
  { code: 'uk', prefix: '/uk', label: 'УКР', name: 'Українська' },
  { code: 'uk-Latn', prefix: '/uk-latn', label: 'LAT', name: 'Ukrajinśka (latynka)' },
];

const dictionary: Record<string, string> = uk;
const untranslated = new Set<string>(same);
const CONTACT = /^(\S+@\S+|\+?\d+)$/; // email addresses and phone numbers

/** Site-absolute path of a localized page, e.g. href('uk', '/pages/coords.html'). */
export function href(lang: Lang, path: string): string {
  return LANGS.find((l) => l.code === lang)!.prefix + path;
}

/** Returns t(english). A missing translation throws, which fails the build. */
export function translator(lang: Lang): (english: string) => string {
  return (english) => {
    if (lang === 'en' || untranslated.has(english) || CONTACT.test(english)) return english;
    const cyrillic = dictionary[english];
    if (cyrillic === undefined) {
      throw new Error(`No Ukrainian text for "${english}". Add it to src/i18n/uk.json, or to same.json if it stays in English.`);
    }
    return lang === 'uk' ? cyrillic : transliterate(cyrillic);
  };
}

/** getStaticPaths entries for the two non-English languages. */
export const localizedParams = LANGS.filter((l) => l.code !== 'en').map((l) => ({
  params: { lang: l.prefix.slice(1) },
  props: { lang: l.code },
}));
