import { describe, expect, it } from 'vitest';

import { catalogEntries, catalogKey } from './map-catalog-entries';
import type { OsuScore } from './osu-api/client';

const score = (map: number, mods: string[], pp: number | null): OsuScore => ({
  id: map * 1000 + (pp ?? 0),
  pp,
  accuracy: 0.97,
  mods: mods.map((acronym) => ({ acronym })),
  ended_at: '2026-12-01T00:00:00Z',
  beatmap: { id: map, version: 'Insane', difficulty_rating: 3.5, bpm: 120, total_length: 90 },
  beatmapset: { id: map * 10, artist: 'Artist', title: `Song ${map}`, creator: 'Mapper' },
});
const attributes = { star_rating: 5.1, aim_difficulty: 2.6, speed_difficulty: 1.9 };
const ana = { id: 1, username: 'Ana' };
const bo = { id: 2, username: 'Bo' };

describe('catalog entries', () => {
  it('keys a map by its canonical mods', () => {
    expect(catalogKey(7, ['NC', 'HD', 'CL'])).toBe('7:DTHD');
    expect(catalogKey(7, [])).toBe('7:');
  });

  it('groups plays by beatmap and mods, with effective BPM and length', () => {
    const [entry, ...rest] = catalogEntries([
      { score: score(7, ['NC', 'HD'], 200), player: ana, attributes },
      { score: score(7, ['HD', 'DT', 'SD'], 180), player: bo, attributes },
    ]);
    expect(rest).toEqual([]);
    expect(entry).toMatchObject({
      beatmapId: 7,
      mods: 'DTHD',
      setId: 70,
      creator: 'Mapper',
      stars: 5.1,
      bpm: 180,
      length: 60,
      tops: [
        { userId: 1, username: 'Ana', pp: 200 },
        { userId: 2, username: 'Bo', pp: 180 },
      ],
    });
  });

  it('counts a player once, with their best pp, and keeps maps without pp out of the tops', () => {
    const entries = catalogEntries([
      { score: score(7, [], 150), player: ana, attributes },
      { score: score(7, ['CL'], 170), player: ana, attributes },
      { score: score(8, [], null), player: ana, attributes },
    ]);
    expect(entries.map((e) => [e.beatmapId, e.mods, e.bpm, e.tops])).toEqual([
      [7, '', 120, [{ userId: 1, username: 'Ana', pp: 170 }]],
      [8, '', 120, []],
    ]);
  });

  it('leaves the mapper empty when osu! did not send it', () => {
    const { beatmapset } = score(9, [], 100);
    const noCreator = { ...score(9, [], 100), beatmapset: { ...beatmapset, creator: undefined } };
    expect(catalogEntries([{ score: noCreator, player: ana, attributes }])[0]?.creator).toBeNull();
  });
});
