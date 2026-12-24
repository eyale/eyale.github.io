// One-off: legacy i18n-uk.js -> src/i18n/uk.json. Usage: dictionary.mjs LEGACY_DIR REPO_DIR
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const [legacy, repo] = process.argv.slice(2);
const window = {};
vm.runInNewContext(readFileSync(`${legacy}/assets/js/i18n-uk.js`, 'utf8'), { window });
// The new back-to-top button has a label; the old one had none
const dictionary = { ...window.I18N_UK, 'Back to top': 'Нагору' };
mkdirSync(`${repo}/src/i18n`, { recursive: true });
writeFileSync(`${repo}/src/i18n/uk.json`, JSON.stringify(dictionary, null, 2) + '\n');
console.log(Object.keys(dictionary).length, 'keys');
