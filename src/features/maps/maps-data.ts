import 'server-only';

import { cache } from 'react';

import { env } from '@/lib/env';
import { logger } from '@/lib/logger';
import { getPrisma } from '@/lib/prisma';

import type { CatalogMap } from './rules';

/*
 * The map catalog for /mapas (docs/decisions.md, osu!path 021 and 022). Public: no session.
 * Without a database, or if it fails, the pages show their "unavailable" state.
 */

const MAP_FIELDS = {
  beatmapId: true,
  mods: true,
  setId: true,
  version: true,
  title: true,
  artist: true,
  creator: true,
  stars: true,
  aim: true,
  speed: true,
  bpm: true,
  length: true,
  tops: true,
  pp: true,
} as const;
/** The players a set's page lists, best pp first. */
const SET_TOPS = 30;

const unavailable = { status: 'unavailable' as const };

async function read<T>(what: string, query: () => Promise<T>) {
  if (!env.DATABASE_URL) return unavailable;
  try {
    return { status: 'ok' as const, ...(await query()) };
  } catch (error) {
    logger.warn({ errorName: error instanceof Error ? error.name : typeof error }, what);
    return unavailable;
  }
}

/**
 * The whole catalog, filtered and ordered in memory by rules.ts.
 * shortcut: every row on each visit, fine for a few thousand maps; past ~20k, filter in SQL.
 */
export const getCatalog = () =>
  read('map catalog unavailable', async () => ({
    maps: (await getPrisma().catalogMap.findMany({ select: MAP_FIELDS })) satisfies CatalogMap[],
  }));

/** A set's maps and the tops that have them; once per request (the page and its metadata). */
export const getMapSet = cache((setId: number) =>
  read('map set unavailable', async () => {
    const maps: CatalogMap[] = await getPrisma().catalogMap.findMany({
      where: { setId },
      select: MAP_FIELDS,
    });
    const tops = await getPrisma().catalogTop.findMany({
      where: { beatmapId: { in: maps.map((m) => m.beatmapId) } },
      select: { beatmapId: true, mods: true, userId: true, username: true, pp: true },
      orderBy: { pp: 'desc' },
      take: SET_TOPS,
    });
    return { maps, tops };
  }),
);

export type MapSet = Awaited<ReturnType<typeof getMapSet>>;
