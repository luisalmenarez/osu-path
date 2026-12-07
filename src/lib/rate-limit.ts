import 'server-only';

import { prisma } from '@/lib/prisma';

/*
 * The counter behind the API's rate limit (src/api/middleware/rate-limit.ts),
 * in the rate_limits table that Better Auth uses for the login, so every
 * instance shares it (docs/decisions.md, 032).
 *
 * Better Auth deletes the rows of that table whose lastRequest is older than
 * its longest window, 60 seconds. Here lastRequest holds the window's start,
 * so a window up to 60 seconds is never cut short, and the same cleanup
 * removes the API's old rows.
 */

/** The longest window the table keeps a counter for. */
export const MAX_WINDOW_SECONDS = 60;

/**
 * Counts one request for `key` and returns the count and when its window
 * started (ms). One statement counts and reads the count, so two requests at
 * the same instant can't both slip under the limit.
 */
export async function hit(
  key: string,
  windowMs: number,
  now: number,
): Promise<{ count: number; windowStart: number }> {
  const [row] = await prisma.$queryRaw<{ count: number; windowStart: bigint }[]>`
    INSERT INTO rate_limits (id, key, count, "lastRequest")
    VALUES (gen_random_uuid()::text, ${key}, 1, ${now})
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits."lastRequest" <= ${now - windowMs} THEN 1
                   ELSE rate_limits.count + 1 END,
      "lastRequest" = CASE WHEN rate_limits."lastRequest" <= ${now - windowMs} THEN ${now}
                           ELSE rate_limits."lastRequest" END
    RETURNING count, "lastRequest" AS "windowStart"`;
  if (!row) throw new Error('rate_limits returned no row');
  return { count: row.count, windowStart: Number(row.windowStart) };
}
