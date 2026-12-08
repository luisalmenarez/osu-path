import { expect, test } from '../fixtures/csp-guard';

// What search engines read (docs/decisions.md, osu!path 035). URLs are absolute from SITE_URL,
// which may differ from the test server's address, so only their paths are compared.
const pathOf = (href: string | null) => (href ? new URL(href).pathname : null);

test('robots.txt lets crawlers in, but not into the API or the images', async ({ request }) => {
  const response = await request.get('/robots.txt');
  expect(response.ok()).toBe(true);
  const body = await response.text();
  expect(body).toContain('User-Agent: *\nAllow: /\nDisallow: /api/');
  expect(body).toContain('Disallow: /*/carta.png');
  expect(body).toContain('Disallow: /*opengraph-image');
  expect(body).toMatch(/^Sitemap: https?:\/\/.+\/sitemap\.xml$/m);
});

test('sitemap.xml lists the pages in both languages with hreflang', async ({ request }) => {
  const response = await request.get('/sitemap.xml');
  expect(response.ok()).toBe(true);
  const xml = await response.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => pathOf(loc ?? null));
  expect(locs).toEqual(expect.arrayContaining(['/', '/en', '/mapas', '/en/mapas']));
  // The catalog's sets, seeded by the migration (osu!path 024).
  expect(locs).toEqual(expect.arrayContaining(['/mapas/770300', '/en/mapas/770300']));
  expect(xml).toMatch(/hreflang="en" href="https?:\/\/[^"]+\/en\/mapas"/);
  expect(xml).toMatch(/hreflang="x-default" href="https?:\/\/[^"]+\/mapas"/);
  expect(locs.some((loc) => loc?.includes('/comparar'))).toBe(false);
});

// The comparisons are noindex (osu!path 036); the profiles stay indexable.
test('the comparisons are noindex, the profiles are not', async ({ page }) => {
  const robots = () => page.locator('meta[name="robots"]').getAttribute('content');
  for (const url of [
    '/comparar',
    '/en/comparar',
    '/comparar/AlmeisZ/SCT_WyZN',
    '/en/comparar/AlmeisZ/no-existe-este-jugador',
  ]) {
    await page.goto(url);
    expect(await robots()).toBe('noindex, follow');
  }
  await page.goto('/u/AlmeisZ');
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

const PAGES = [
  { url: '/', canonical: '/', es: '/', en: '/en' },
  { url: '/en', canonical: '/en', es: '/', en: '/en' },
  { url: '/mapas?mods=dt', canonical: '/mapas', es: '/mapas', en: '/en/mapas' },
  {
    url: '/en/mapas/770300?b=1&m=NM',
    canonical: '/en/mapas/770300',
    es: '/mapas/770300',
    en: '/en/mapas/770300',
  },
  { url: '/u/AlmeisZ', canonical: '/u/AlmeisZ', es: '/u/AlmeisZ', en: '/en/u/AlmeisZ' },
  { url: '/en/comparar', canonical: '/en/comparar', es: '/comparar', en: '/en/comparar' },
];

for (const { url, canonical, es, en } of PAGES) {
  test(`${url} has its canonical and hreflang`, async ({ page }) => {
    const response = await page.goto(url);
    expect(response?.headers()['x-robots-tag']).toBeUndefined();
    const href = (selector: string) => page.locator(selector).getAttribute('href').then(pathOf);
    expect(await href('link[rel="canonical"]')).toBe(canonical);
    expect(await href('link[rel="alternate"][hreflang="es"]')).toBe(es);
    expect(await href('link[rel="alternate"][hreflang="en"]')).toBe(en);
    expect(await href('link[rel="alternate"][hreflang="x-default"]')).toBe(es);
  });
}

test('every page has a title and a description of its own', async ({ page }) => {
  const seen = { titles: new Set<string>(), descriptions: new Set<string>() };
  for (const { url } of PAGES) {
    await page.goto(url);
    seen.titles.add(await page.title());
    seen.descriptions.add(
      (await page.locator('meta[name="description"]').getAttribute('content')) ?? '',
    );
  }
  expect(seen.titles.size).toBe(PAGES.length);
  expect(seen.descriptions.size).toBe(PAGES.length);
});

test('the home page and /mapas have an Open Graph image', async ({ page, request }) => {
  for (const url of ['/', '/en/mapas']) {
    await page.goto(url);
    const image = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(image).toMatch(/opengraph-image/);
    const { pathname, search } = new URL(image ?? '');
    const response = await request.get(`${pathname}${search}`);
    expect(response.headers()['content-type']).toBe('image/png');
  }
});
