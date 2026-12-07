import 'server-only';

import { logger } from '@/lib/logger';
import { keepInCatalog } from '@/lib/map-catalog';
import { isUnavailable } from '@/lib/osu-api/api';
import { osu } from '@/lib/osu-api/server';

import { type ListsInput, loadMapLists } from './load-lists';

/** The three lists for the page, with the API cache. Public: no session. */
export async function getMapLists(input: ListsInput) {
  try {
    const result = await loadMapLists(osu, input);
    if (result.status !== 'ok') return result;
    const { measured, ...lists } = result;
    keepInCatalog(measured);
    return lists;
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    logger.warn({ errorName: error.name }, 'osu! API unavailable for the map lists');
    return { status: 'unavailable' as const };
  }
}

export type MapLists = Awaited<ReturnType<typeof getMapLists>>;
