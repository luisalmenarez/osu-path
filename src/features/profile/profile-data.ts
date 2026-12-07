import 'server-only';

import { logger } from '@/lib/logger';
import { isUnavailable } from '@/lib/osu-api/api';
import { osu } from '@/lib/osu-api/server';

import { loadProfile } from './load-profile';

/** The player's profile for the page, with the API cache. Public: no session. */
export async function getPlayerProfile(query: string) {
  try {
    return await loadProfile(osu, query);
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    logger.warn({ errorName: error.name }, 'osu! API unavailable');
    return { status: 'unavailable' as const };
  }
}

export type PlayerProfile = Awaited<ReturnType<typeof getPlayerProfile>>;
