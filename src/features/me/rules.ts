import { type Me, meSchema } from './schema';

/**
 * "Mi perfil" without accounts (docs/decisions.md, osu!path 026): the player someone said they
 * are, kept in a cookie as "id:name". osu! names have no colon, so the first one splits them.
 */
export const encodeMe = (me: Me) => `${me.id}:${me.name}`;

/** The cookie's player, or null when it is missing or isn't one. */
export function decodeMe(value: string | undefined): Me | null {
  const split = value?.indexOf(':') ?? -1;
  if (!value || split < 1) return null;
  const parsed = meSchema.safeParse({ id: value.slice(0, split), name: value.slice(split + 1) });
  return parsed.success ? parsed.data : null;
}
