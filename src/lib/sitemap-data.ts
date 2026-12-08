import 'server-only';

import { env } from '@/lib/env';
import { logger } from '@/lib/logger';
import { getPrisma } from '@/lib/prisma';
import type { SitemapSources } from '@/lib/sitemap';

const none: SitemapSources = { sets: [], players: [] };

/** The sitemap's rows. Without a database, or if it fails, the sitemap keeps its fixed pages. */
export async function getSitemapSources(): Promise<SitemapSources> {
  if (!env.DATABASE_URL) return none;
  try {
    const prisma = getPrisma();
    const [sets, players] = await Promise.all([
      prisma.catalogMap.groupBy({
        by: ['setId'],
        _max: { updatedAt: true },
        orderBy: { _max: { updatedAt: 'desc' } },
      }),
      prisma.trackedPlayer.findMany({
        select: { username: true, updatedAt: true },
        orderBy: { username: 'asc' },
      }),
    ]);
    return {
      sets: sets.map((s) => ({ setId: s.setId, updatedAt: s._max.updatedAt ?? new Date(0) })),
      players,
    };
  } catch (error) {
    logger.warn({ errorName: error instanceof Error ? error.name : typeof error }, 'sitemap rows');
    return none;
  }
}
