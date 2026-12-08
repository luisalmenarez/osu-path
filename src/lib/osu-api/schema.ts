import { z } from 'zod';

// Only the fields osu!path uses, in the format of x-api-version 20220705; the rest is dropped.
const int = z.number().int();
const beatmap = z.object({
  id: int,
  version: z.string(),
  difficulty_rating: z.number(),
  bpm: z.number(),
  total_length: int,
});
// The mapper: optional, the snapshots of the mock mode were recorded without it.
const beatmapset = z.object({
  id: int,
  artist: z.string(),
  title: z.string(),
  creator: z.string().optional(),
});
const player = z.object({ id: int, username: z.string(), country_code: z.string() });

export const tokenSchema = z.object({
  access_token: z.string().min(1),
  expires_in: int.positive(),
});

export const userSchema = player.extend({
  avatar_url: z.string(),
  statistics: z.object({
    pp: z.number(),
    global_rank: int.nullish(),
    country_rank: int.nullish(),
    hit_accuracy: z.number(),
    // Optional: the snapshots of the mock mode were recorded without them.
    play_count: int.optional(),
  }),
  /** The global rank of the last 90 days, oldest first; the history's seed reads it. */
  rank_history: z.object({ data: z.array(int) }).nullish(),
});

/** The letter grade of a play: XH and SH are SS and S with HD (or FL), silver in the game. */
export const GRADES = ['XH', 'X', 'SH', 'S', 'A', 'B', 'C', 'D', 'F'] as const;

export const scoreSchema = z.object({
  id: int,
  pp: z.number().nullable(),
  accuracy: z.number(),
  mods: z.array(z.object({ acronym: z.string() })),
  ended_at: z.string(),
  // On the player's own top only: the snapshot of nearby tops leaves them out.
  rank: z.enum(GRADES).optional(),
  /** How much of its pp counts in the player's total: 0.95^position. */
  weight: z.object({ percentage: z.number(), pp: z.number() }).nullish(),
  beatmap,
  beatmapset,
});

// Only the set: what a player already played is excluded by set.
export const mostPlayedSchema = z.object({
  beatmap_id: int,
  count: int,
  beatmapset: z.object({ id: int }),
});

export const rankingSchema = z.object({
  cursor: z.object({ page: int }).nullish(),
  ranking: z.array(z.object({ pp: z.number(), global_rank: int.nullish(), user: player })),
});

export const attributesSchema = z.object({
  attributes: z.object({
    star_rating: z.number(),
    aim_difficulty: z.number(),
    speed_difficulty: z.number(),
  }),
});

/** A play of the last 24 hours, failed ones too: its misses, combo and how far it got. */
const hits = z.number().int().nonnegative().default(0);
export const recentScoreSchema = scoreSchema.extend({
  rank: z.enum(GRADES),
  passed: z.boolean(),
  max_combo: int,
  statistics: z.object({ great: hits, ok: hits, meh: hits, miss: hits }),
  // Its great is every hit object of the map, failed or not.
  maximum_statistics: z.object({ great: hits }),
});

/** Beatmaps by ID (GET /beatmaps, up to 50), with their set: the catalog's seed reads them. */
export const beatmapsSchema = z.object({ beatmaps: z.array(beatmap.extend({ beatmapset })) });
