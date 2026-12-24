export interface Image { src: string; alt: string; width?: number; height?: number }
export interface Card { eyebrow: string; heading: string; copy: string }

export interface Section {
  eyebrow?: string;
  heading?: string;
  copy?: string;
  cards?: Card[];
  shots?: (Image & { caption: string })[];
  shotMinWidth?: number;
  support?: { eyebrow: string; heading: string; before: string; email: string; after: string; note?: string };
}

export interface App {
  title: string;
  description: string;
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    links: { kind: 'primary' | 'secondary' | 'store'; href: string; label: string }[];
    image: Image;
    phone: boolean;
    columns: number[];
    frameMaxWidth?: number;
    note?: string;
  };
  /** Interactive section shown right after the hero; see AppPage.astro. */
  demo?: 'coordinates';
  sections: Section[];
}

export interface Policy { title: string; description: string; page: string; backLabel: string; backHref: string }

const slug = (path: string) => path.split('/').pop()!.replace(/\.\w+$/, '');
const bySlug = <T>(files: Record<string, T>) => Object.entries(files).map(([path, data]) => ({ slug: slug(path), data }));

/** One JSON file per app: adding src/content/apps/x.json creates /pages/x.html in every language. */
export const apps = bySlug(import.meta.glob<App>('./apps/*.json', { eager: true, import: 'default' }));

const bodies = import.meta.glob<string>('./policies/*.html', { eager: true, query: '?raw', import: 'default' });
const meta = import.meta.glob<Policy>('./policies/*.json', { eager: true, import: 'default' });
for (const path in bodies) {
  if (!(path.replace(/html$/, 'json') in meta)) throw new Error(`Missing src/content/policies/${slug(path)}.json for ${slug(path)}.html`);
}
export const policies = bySlug(meta)
  .map(({ slug, data }) => {
    const body = bodies[`./policies/${slug}.html`];
    if (body === undefined) throw new Error(`Missing src/content/policies/${slug}.html for ${slug}.json`);
    return { ...data, body };
  });
