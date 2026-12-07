import type { OsuAttributes, OsuScore } from '@/lib/osu-api/client';
import { canonicalMods, speedRate } from '@/lib/osu-api/mods';

/*
 * What the map catalog keeps of the maps the site measured (docs/decisions.md, osu!path 017).
 * Pure: the profile and the lists build the entries from what they already read, and
 * src/lib/map-catalog.ts writes them.
 */

/** A player whose top has the map: their public osu! name and the play's pp. */
export type CatalogTop = { userId: number; username: string; pp: number };

/** One beatmap with one combination of mods, with every top it was seen in. */
export type CatalogEntry = {
  beatmapId: number;
  /** Canonical, joined: "" without mods, "DTHD". */
  mods: string;
  setId: number;
  version: string;
  title: string;
  artist: string;
  creator: string | null;
  stars: number;
  aim: number;
  speed: number;
  /** Effective, with the mods: DT × 1.5. */
  bpm: number;
  /** Effective seconds. */
  length: number;
  tops: CatalogTop[];
};

/** A play measured with its mods, and whose top it is. */
export type MeasuredPlay = {
  score: OsuScore;
  player: { id: number; username: string };
  attributes: OsuAttributes;
};

/** The catalog's key of a play: its beatmap and canonical mods. */
export const catalogKey = (beatmapId: number, mods: string[]) =>
  `${beatmapId}:${canonicalMods(mods).join('')}`;

/** One entry per beatmap and mods; a player counts once, with their best pp on it. */
export function catalogEntries(plays: MeasuredPlay[]): CatalogEntry[] {
  const entries = new Map<string, CatalogEntry>();
  for (const { score, player, attributes } of plays) {
    const mods = canonicalMods(score.mods.map((mod) => mod.acronym));
    const key = `${score.beatmap.id}:${mods.join('')}`;
    const entry = entries.get(key) ?? {
      beatmapId: score.beatmap.id,
      mods: mods.join(''),
      setId: score.beatmapset.id,
      version: score.beatmap.version,
      title: score.beatmapset.title,
      artist: score.beatmapset.artist,
      creator: score.beatmapset.creator ?? null,
      stars: attributes.star_rating,
      aim: attributes.aim_difficulty,
      speed: attributes.speed_difficulty,
      bpm: score.beatmap.bpm * speedRate(mods),
      length: score.beatmap.total_length / speedRate(mods),
      tops: [],
    };
    entries.set(key, entry);
    if (score.pp === null) continue;
    const top = entry.tops.find((t) => t.userId === player.id);
    if (!top) entry.tops.push({ userId: player.id, username: player.username, pp: score.pp });
    else top.pp = Math.max(top.pp, score.pp);
  }
  return [...entries.values()];
}
