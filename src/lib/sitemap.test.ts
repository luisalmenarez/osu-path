import { describe, expect, it } from 'vitest';

import { MAX_SITEMAP_URLS, sitemapEntries } from './sitemap';

const SITE = 'https://osu-path.vercel.app';
const day = new Date('2026-12-08T00:00:00Z');

describe('sitemapEntries', () => {
  it('lists the home page and /mapas in both languages without rows', () => {
    const entries = sitemapEntries(SITE, { sets: [], players: [] });
    expect(entries.map((e) => e.url)).toEqual([
      `${SITE}/`,
      `${SITE}/en`,
      `${SITE}/mapas`,
      `${SITE}/en/mapas`,
    ]);
    expect(entries[0]?.lastModified).toBeUndefined();
  });

  it('gives every URL its es, en and x-default alternates', () => {
    const [es, en] = sitemapEntries(SITE, {
      sets: [],
      players: [{ username: 'Mr Lu', updatedAt: day }],
    }).slice(4);
    const languages = {
      es: `${SITE}/u/Mr%20Lu`,
      en: `${SITE}/en/u/Mr%20Lu`,
      'x-default': `${SITE}/u/Mr%20Lu`,
    };
    expect(es).toEqual({ url: languages.es, lastModified: day, alternates: { languages } });
    expect(en).toEqual({ url: languages.en, lastModified: day, alternates: { languages } });
  });

  it('lists the players before the sets, each set without a difficulty', () => {
    const urls = sitemapEntries(SITE, {
      sets: [{ setId: 39804, updatedAt: day }],
      players: [{ username: 'AlmeisZ', updatedAt: day }],
    }).map((e) => e.url);
    expect(urls.slice(4)).toEqual([
      `${SITE}/u/AlmeisZ`,
      `${SITE}/en/u/AlmeisZ`,
      `${SITE}/mapas/39804`,
      `${SITE}/en/mapas/39804`,
    ]);
  });

  it('stops at the sitemap limit, dropping the last sets', () => {
    const sets = Array.from({ length: 30_000 }, (_, i) => ({ setId: i + 1, updatedAt: day }));
    const entries = sitemapEntries(SITE, { sets, players: [] });
    expect(entries).toHaveLength(MAX_SITEMAP_URLS);
    expect(entries.at(-1)?.url).toBe(`${SITE}/en/mapas/24998`);
  });
});
