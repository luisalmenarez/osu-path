import 'server-only';

import { cache } from 'react';

import { logger } from '@/lib/logger';
import { isUnavailable } from '@/lib/osu-api/api';
import { osu } from '@/lib/osu-api/server';

import { loadRecent } from './load-recent';

/** The player's last 24 hours for the page, with the API cache. Once per request. */
export const getRecentPlays = cache(async (query: string) => {
  try {
    return await loadRecent(osu, query);
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    logger.warn({ errorName: error.name }, 'osu! API unavailable');
    return { status: 'unavailable' as const };
  }
});

export type RecentPlays = Awaited<ReturnType<typeof getRecentPlays>>;
