# eyale.github.io

Portfolio and app pages, built with Astro. Needs Node 22.23.4 or newer.

- `npm install`, then `npm run dev`
- `npm run ci` runs the same tests and build as GitHub

**Change an app page:** edit `src/content/apps/<app>.json`, then add the Ukrainian text for each new English string to `src/i18n/uk.json`. The build fails if one is missing. Text that stays in English goes to `src/i18n/same.json`. The Latin version is generated.

**Add an app:** add its JSON file, a card in `src/components/HomeMain.astro`, and its page to `tests/site.test.ts`.

**Interactive demo:** set `demo` in the app's JSON file and render the component in `src/components/AppPage.astro`. The Coords converter (`src/components/CoordsDemo.astro`, React) is the example. Its results must match the Coords app: `tests/coords-app-reference.json` was written by the app's own code.

**Change a privacy policy:** edit `src/content/policies/<app>.html`.

**Add a privacy policy:** add both `src/content/policies/<app>.html` (the text) and `<app>.json` (copy an existing one and change every field; `page` is `privacy-policy-<app>`), then add `-<app>` to the `policies` list in `tests/site.test.ts`.

**Change the home page:** the text is in `src/components/HomeMain.astro`, its title and description in `src/content/home.json`. Translations work as for app pages.

**Images** go to `public/assets/images`.

**Publishing:** a push to `master` publishes the site.
