import { describe, expect, it } from 'vitest';

import type { OsuAttributes, OsuScore } from '@/lib/osu-api/client';
import fixture from '@/lib/osu-api/fixtures/almeisz.json';
import nearby from '@/lib/osu-api/fixtures/almeisz-nearby.json';

import {
  canonicalMods,
  collectCandidates,
  LIST_SIZE,
  nearbyPlayerIds,
  nearbyRankingPages,
  type PlayerContext,
  ppToBeat,
  type RatedCandidate,
  shortlist,
  stealList,
  styleList,
} from './rules';

const score = (
  map: number,
  set: number,
  mods: string[],
  pp: number | null,
  extra = {},
): OsuScore => ({
  id: map * 1000 + (pp ?? 0),
  pp,
  accuracy: 0.97,
  mods: mods.map((acronym) => ({ acronym })),
  ended_at: '2026-12-01T00:00:00Z',
  beatmap: {
    id: map,
    version: 'Insane',
    difficulty_rating: 3.5,
    bpm: 130,
    total_length: 75,
    ...extra,
  },
  beatmapset: { id: set, artist: 'Artist', title: `Song ${map}` },
});

const PLAYER: PlayerContext = {
  style: 'dt',
  comfort: {
    stars: { low: 4.8, high: 5.3 },
    bpm: { low: 187, high: 198 },
    length: { low: 35, high: 67 },
  },
  ceilingStars: 5.1,
  ppToBeat: 106,
};
const rated = (key: string, extra: Partial<RatedCandidate>): RatedCandidate => ({
  key,
  beatmapId: 1,
  setId: 1,
  artist: 'A',
  title: 'T',
  version: 'V',
  mods: ['DT'],
  baseStars: 3.5,
  bpm: 192,
  length: 50,
  holders: 1,
  refPp: 100,
  stars: 5.05,
  ...extra,
});

describe('nearby players', () => {
  it('reads the ranking pages that hold the 40 players right above', () => {
    expect(nearbyRankingPages(971)).toEqual([19, 20]);
    expect(nearbyRankingPages(45)).toEqual([1]);
    expect(nearbyRankingPages(60)).toEqual([1, 2]);
    expect(nearbyRankingPages(1)).toEqual([]);
  });

  it('keeps only the ranks from 40 above to the one right above', () => {
    const page = (n: number) => ({
      page: n,
      userIds: Array.from({ length: 50 }, (_, i) => (n - 1) * 50 + i + 1),
    });
    const ids = nearbyPlayerIds([page(19), page(20)], 971);
    expect(ids).toHaveLength(40);
    expect([ids[0], ids.at(-1)]).toEqual([931, 970]);
  });

  it('beats the #50 play, or the last one of a short top', () => {
    const top = Array.from({ length: 100 }, (_, i) => score(i, i, [], 300 - i));
    expect(ppToBeat(top)).toBe(251);
    expect(ppToBeat(top.slice(0, 10))).toBe(291);
    expect(ppToBeat([])).toBe(0);
  });
});

describe('candidates', () => {
  it('groups a map by its difficulty mods across tops, without the sets already played', () => {
    expect(canonicalMods(['NC', 'HD', 'CL'])).toEqual(['DT', 'HD']);
    const candidates = collectCandidates(
      [
        [score(1, 10, ['DT', 'HD'], 120), score(2, 20, [], 90)],
        [score(1, 10, ['NC', 'HD', 'CL'], 140), score(3, 30, ['DT'], 200)],
        [score(1, 10, ['HD', 'DT'], 100), score(1, 10, [], 80)],
      ],
      new Set([30]),
    );
    const dtHd = candidates.find((c) => c.key === '1:DTHD');
    expect(dtHd).toMatchObject({ holders: 3, refPp: 120, bpm: 195, length: 50 });
    expect(candidates.map((c) => c.key).sort()).toEqual(['1:', '1:DTHD', '2:']);
  });

  it("shortlists the player's style that fits their BPM and length first, then the most held", () => {
    const tops = [
      [
        score(1, 1, ['DT'], 120),
        score(2, 2, [], 130, { difficulty_rating: 4.9 }),
        score(3, 3, [], 110, { difficulty_rating: 9 }),
      ],
      [score(2, 2, [], 125, { difficulty_rating: 4.9 })],
    ];
    const keys = shortlist(collectCandidates(tops, new Set()), PLAYER).map((c) => c.key);
    expect(keys).toEqual(['1:DT', '2:']);
  });
});

describe('lists', () => {
  it('"Para tu estilo" keeps maps of the style inside the zone, closest to its middle first', () => {
    const maps = [
      rated('edge', { stars: 5.5, bpm: 199 }),
      rated('middle', { stars: 5.05, bpm: 192 }),
      rated('nomod', { mods: [] }),
      rated('too-hard', { stars: 5.7 }),
      rated('too-long', { length: 120 }),
    ];
    const list = styleList(maps, PLAYER);
    expect(list.map((m) => m.key)).toEqual(['middle', 'edge']);
    expect(list[0]?.reason).toBe(
      'En tu zona: 5,05★ a 192 BPM en 0:50, y lo tienen 1 jugador cercano.',
    );
  });

  it('"Robar pp" beats the play to beat up to the ceiling + 0.3★, the most held first', () => {
    const maps = [
      rated('one', { refPp: 180, holders: 1 }),
      rated('three', { refPp: 120, holders: 3 }),
      rated('three-more-pp', { refPp: 150, holders: 3 }),
      rated('low-pp', { refPp: 100, holders: 5 }),
      rated('too-hard', { stars: 5.5, refPp: 200, holders: 5 }),
    ];
    expect(stealList(maps, PLAYER).map((m) => m.key)).toEqual(['three-more-pp', 'three', 'one']);
    expect(stealList(maps, PLAYER)[1]?.reason).toBe(
      'Lo tienen 3 jugadores cercanos con ~120 pp; tu play #50 da 106 pp.',
    );
  });

  it('builds both lists for AlmeisZ from the snapshot', () => {
    const tops: OsuScore[][] = Object.values(nearby.tops);
    const attributes: Record<string, OsuAttributes> = nearby.attributes;
    const played = new Set([...nearby.mostPlayed, ...fixture.scores].map((m) => m.beatmapset.id));
    const short = shortlist(collectCandidates(tops, played), PLAYER);
    const all = short.flatMap((c) => {
      const found = attributes[`${c.beatmapId}:${c.mods.join(',')}`];
      return found ? [{ ...c, stars: found.star_rating }] : [];
    });
    const [style, steal] = [styleList(all, PLAYER), stealList(all, PLAYER)];
    expect(style.length).toBeGreaterThan(0);
    expect(steal).toHaveLength(LIST_SIZE);
    expect(style.every((m) => m.mods.includes('DT') && !played.has(m.setId))).toBe(true);
    expect(steal.every((m) => m.refPp > PLAYER.ppToBeat && m.stars <= 5.4)).toBe(true);
  });
});
