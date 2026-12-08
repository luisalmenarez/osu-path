import type { MetadataRoute } from 'next';

import { env } from '@/lib/env';

/*
 * Every page may be crawled; the images (the card in PNG, the Open Graph images) and the API may
 * not (docs/decisions.md, osu!path 035). The link-preview bots respect robots.txt, so they keep
 * the images, or a shared link would lose its preview.
 */
const NOT_PAGES = ['/api/', '/*/carta.png', '/*opengraph-image'];
const PREVIEW_BOTS = ['Twitterbot', 'facebookexternalhit', 'LinkedInBot', 'Slackbot', 'Discordbot'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: NOT_PAGES },
      { userAgent: PREVIEW_BOTS, allow: '/', disallow: '/api/' },
    ],
    sitemap: new URL('/sitemap.xml', env.SITE_URL).href,
  };
}
