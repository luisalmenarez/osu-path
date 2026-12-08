import { z } from 'zod';

/*
 * "Mi perfil" without accounts (docs/decisions.md, osu!path 026): the player someone said they
 * are, kept in a cookie as "id:name". Read by the "me" feature and by the practice list (033).
 */

/** "Este soy yo": the player's osu! ID and name, from the card's form. */
export const meSchema = z.object({
  id: z.coerce.number().int().positive(),
  name: z.string().trim().min(1).max(32),
});

export type Me = z.infer<typeof meSchema>;

/** The cookie's value: osu! names have no colon, so the first one splits them. */
export const encodeMe = (me: Me) => `${me.id}:${me.name}`;

/** The cookie's player, or null when it is missing or isn't one. */
export function decodeMe(value: string | undefined): Me | null {
  const split = value?.indexOf(':') ?? -1;
  if (!value || split < 1) return null;
  const parsed = meSchema.safeParse({ id: value.slice(0, split), name: value.slice(split + 1) });
  return parsed.success ? parsed.data : null;
}
