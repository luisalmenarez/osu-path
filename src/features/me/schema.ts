import { z } from 'zod';

/** "Este soy yo": the player's osu! ID and name, from the card's form. */
export const meSchema = z.object({
  id: z.coerce.number().int().positive(),
  name: z.string().trim().min(1).max(32),
});

export type Me = z.infer<typeof meSchema>;
