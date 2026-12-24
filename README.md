# eyale.github.io

Portfolio and app pages, built with Astro. Needs Node 22.23.4 or newer.

- `npm install`, then `npm run dev`
- `npm run ci` runs the same tests and build as GitHub

**Change an app page:** edit `src/content/apps/<app>.json`, then add the Ukrainian text for each new English string to `src/i18n/uk.json`. The build fails if one is missing. Text that stays in English goes to `src/i18n/same.json`. The Latin version is generated.

**Add an app:** add its JSON file, a card in `src/components/HomeMain.astro`, and its page to `tests/site.test.ts`.

**Change a privacy policy:** edit `src/content/policies/<app>.html`.
