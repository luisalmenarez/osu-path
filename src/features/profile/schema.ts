import { z } from 'zod';

/** What the search sends: an osu! username or a numeric ID. */
export const playerQuerySchema = z.string().trim().min(1).max(32);

/** The profile URL's segment, which Next leaves percent-encoded ("-%20ice%20-"). */
export const playerParamSchema = z
  .string()
  .transform((value) => {
    try {
      return decodeURIComponent(value);
    } catch {
      return ''; // a malformed escape, such as a lone "%": no such player
    }
  })
  .pipe(playerQuerySchema);
