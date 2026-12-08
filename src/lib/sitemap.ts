import type { MetadataRoute } from 'next';

import { mapPath, playerPath, ROUTES } from '@/config/routes';
import { alternatesFor, LOCALES } from '@/lib/i18n/locales';

/*
 * The sitemap (docs/decisions.md, osu!path 035): the home page, /mapas, every set of the catalog
 * and the players someone marked "Este soy yo", each in Spanish and English with its hreflang.
 * Pure: src/app/sitemap.ts gives it the rows.
 */

/** Google reads up to 50,000 URLs per sitemap; every page is one URL per language. */
export const MAX_SITEMAP_URLS = 50_000;

export interface SitemapSources {
  /** The catalog's sets, the most recently measured first. */
  sets: { setId: number; updatedAt: Date }[];
  /** The tracked players ("Este soy yo"). */
  players: { username: string; updatedAt: Date }[];
}

export function sitemapEntries(siteUrl: string, { sets, players }: SitemapSources) {
  const pages: { path: string; lastModified?: Date }[] = [
    { path: ROUTES.search },
    { path: ROUTES.maps },
    ...players.map((p) => ({ path: playerPath(p.username), lastModified: p.updatedAt })),
    ...sets.map((s) => ({ path: mapPath(s.setId), lastModified: s.updatedAt })),
  ].slice(0, Math.floor(MAX_SITEMAP_URLS / LOCALES.length));
  const absolute = (path: string) => new URL(path, siteUrl).href;

  return pages.flatMap(({ path, lastModified }) =>
    LOCALES.map((locale): MetadataRoute.Sitemap[number] => {
      const { canonical, languages } = alternatesFor(locale, path);
      return {
        url: absolute(canonical),
        ...(lastModified && { lastModified }),
        alternates: {
          languages: Object.fromEntries(
            Object.entries(languages).map(([lang, href]) => [lang, absolute(href)]),
          ),
        },
      };
    }),
  );
}
