import 'server-only';

import { logger } from '@/lib/logger';
import { isUnavailable } from '@/lib/osu-api/api';
import { osu } from '@/lib/osu-api/server';

import { type LadderInput, loadLadder } from './load-ladder';

/** The nearby players and the goal for the page, with the API cache. Public: no session. */
export async function getLadder(input: LadderInput) {
  try {
    return await loadLadder(osu, input);
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    logger.warn({ errorName: error.name }, 'osu! API unavailable for the nearby players');
    return { status: 'unavailable' as const };
  }
}

export type Ladder = Awaited<ReturnType<typeof getLadder>>;
