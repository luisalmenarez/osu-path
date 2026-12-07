import 'server-only';

import { logger } from '@/lib/logger';
import { isUnavailable } from '@/lib/osu-api/api';
import { osu } from '@/lib/osu-api/server';

import { type ListsInput, loadMapLists } from './load-lists';

/** The three lists for the page, with the API cache. Public: no session. */
export async function getMapLists(input: ListsInput) {
  try {
    return await loadMapLists(osu, input);
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    logger.warn({ errorName: error.name }, 'osu! API unavailable for the map lists');
    return { status: 'unavailable' as const };
  }
}

export type MapLists = Awaited<ReturnType<typeof getMapLists>>;
