import type { MetadataRoute } from 'next';

import { env } from '@/lib/env';
import { sitemapEntries } from '@/lib/sitemap';
import { getSitemapSources } from '@/lib/sitemap-data';

// Rebuilt at most once an hour: new sets and players show up without a deploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return sitemapEntries(env.SITE_URL, await getSitemapSources());
}
