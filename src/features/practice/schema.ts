import { z } from 'zod';

/** "Por jugar", "Jugando" and "Dominado" (docs/decisions.md, osu!path 033). */
export const PRACTICE_STATUSES = ['TO_PLAY', 'PLAYING', 'MASTERED'] as const;

const id = z.coerce.number().int().positive();
const text = z.string().trim().min(1).max(200);

/** A map with its difficulty and mods, as "Practicar" saves it; `mods` canonical ("" or "DTHD"). */
export const practiceTargetSchema = z.object({
  beatmapId: id,
  setId: id,
  mods: z
    .string()
    .regex(/^(?:[A-Z0-9]{2})*$/)
    .max(20),
  title: text,
  artist: text,
  version: text,
});

/** Which map of the list: by difficulty and mods. */
export const practiceKeySchema = practiceTargetSchema.pick({ beatmapId: true, mods: true });

/** A status set by hand, or AUTO to let the site work it out again. */
export const practiceStatusSchema = practiceKeySchema.extend({
  status: z.enum([...PRACTICE_STATUSES, 'AUTO']),
});

/** A map of the list: in Postgres, or in this browser's localStorage when there is no database. */
export const practiceMapSchema = practiceTargetSchema.extend({
  status: z.enum(PRACTICE_STATUSES).nullable(),
});

export type PracticeTarget = z.infer<typeof practiceTargetSchema>;
export type PracticeKey = z.infer<typeof practiceKeySchema>;
export type PracticeMap = z.infer<typeof practiceMapSchema>;
export type PracticeStatus = (typeof PRACTICE_STATUSES)[number];
