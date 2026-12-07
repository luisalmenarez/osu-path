import { z } from 'zod';

const PROFILE_LINK = /^(?:https?:\/\/)?(?:www\.)?osu\.ppy\.sh\/(?:users|u)\/([^/?#]+)/i;

/** The username or ID out of a profile link (osu.ppy.sh/users/…); anything else as it is. */
function fromProfileLink(value: string): string {
  const match = PROFILE_LINK.exec(value)?.[1];
  if (!match) return /osu\.ppy\.sh\//i.test(value) ? '' : value; // a link without a player

  try {
    return decodeURIComponent(match);
  } catch {
    return match;
  }
}

/** What the search sends: an osu! username, a numeric ID or the link to a profile. */
export const playerQuerySchema = z
  .string()
  .trim()
  .transform(fromProfileLink)
  .pipe(z.string().min(1).max(32));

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
