import { describe, expect, it } from 'vitest';

import { buildProfile, toPlay } from '@/features/profile/rules';
import type { OsuAttributes, OsuScore } from '@/lib/osu-api/client';
import fixture from '@/lib/osu-api/fixtures/almeisz.json';
import nearby from '@/lib/osu-api/fixtures/almeisz-nearby.json';

import { listsInput } from './load-lists';
import {
  canonicalMods,
  collectCandidates,
  downloadCommand,
  LIST_SIZE,
  listSentence,
  nearbyPlayerIds,
  nearbyRankingPage,
  onePerSet,
  type PlayerContext,
  polishChip,
  polishList,
  ppToBeat,
  type RatedCandidate,
  sharePercents,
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
  medianLength: 50,
  styleShares: { dt: 0.9, noSpeed: 0.1 },
  aimShare: 0.61,
  skill: 'speed',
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
  aim: 3,
  speed: 2,
  ...extra,
});

describe('nearby players', () => {
  it('reads one ranking page: the one right above, or the one before when it holds too few', () => {
    expect(nearbyRankingPage(971)).toBe(20); // 951–970 are above: 20 ≥ 10
    expect(nearbyRankingPage(955)).toBe(19); // only 951–954 above on page 20
    expect(nearbyRankingPage(951)).toBe(19); // 951 opens page 20: all above are on 19
    expect(nearbyRankingPage(8)).toBe(1);
    expect(nearbyRankingPage(2)).toBe(1);
  });

  it('keeps the closest players above, at most 10', () => {
    const page = (n: number) => Array.from({ length: 50 }, (_, i) => (n - 1) * 50 + i + 1);
    expect(nearbyPlayerIds(20, page(20), 971)).toEqual([
      961, 962, 963, 964, 965, 966, 967, 968, 969, 970,
    ]);
    expect(nearbyPlayerIds(19, page(19), 955)).toEqual([
      941, 942, 943, 944, 945, 946, 947, 948, 949, 950,
    ]);
    expect(nearbyPlayerIds(1, page(1), 4)).toEqual([1, 2, 3]);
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
      rated('edge', { setId: 1, stars: 5.5, bpm: 199 }),
      rated('middle', { setId: 2, stars: 5.05, bpm: 192 }),
      rated('nomod', { setId: 3, mods: [] }),
      rated('too-hard', { setId: 4, stars: 5.7 }),
      rated('too-long', { setId: 5, length: 120 }),
    ];
    const list = styleList(maps, PLAYER);
    expect(list.map((m) => m.key)).toEqual(['middle', 'edge']);
    expect(list[0]?.reason).toBe(
      'En tu zona: 5,05★ a 192\u00a0BPM en 0:50, y lo tienen 1 jugador cercano.',
    );
  });

  it('"Robar pp" beats the play to beat up to the ceiling + 0.3★, weighted by the mod family', () => {
    const maps = [
      rated('one', { setId: 1, refPp: 180, holders: 1 }),
      rated('three', { setId: 2, refPp: 120, holders: 3 }),
      rated('three-more-pp', { setId: 3, refPp: 150, holders: 3 }),
      rated('nomod-six', { setId: 4, mods: [], refPp: 130, holders: 6 }),
      rated('low-pp', { setId: 5, refPp: 100, holders: 5 }),
      rated('too-hard', { setId: 6, stars: 5.5, refPp: 200, holders: 5 }),
    ];
    // 3 × 150 × 0.9, 3 × 120 × 0.9, 1 × 180 × 0.9, then 6 × 130 × 0.1: down, not out.
    expect(stealList(maps, PLAYER).map((m) => m.key)).toEqual([
      'three-more-pp',
      'three',
      'one',
      'nomod-six',
    ]);
    expect(stealList(maps, PLAYER)[1]?.reason).toBe(
      'Lo tienen 3 jugadores cercanos con ~120\u00a0pp; tu play #50 da 106\u00a0pp.',
    );
  });

  it('keeps one difficulty per set: the first, which fits the list best', () => {
    const maps = [rated('a', { setId: 1 }), rated('b', { setId: 2 }), rated('c', { setId: 1 })];
    expect(onePerSet(maps).map((m) => m.key)).toEqual(['a', 'b']);
    const sameSet = [rated('worse', { stars: 5.4 }), rated('better', { stars: 5.05 })];
    expect(styleList(sameSet, PLAYER).map((m) => m.key)).toEqual(['better']);
  });

  it('"Para pulir" goes 0.8★ to 0.2★ below the comfort range, asking more of the skill first', () => {
    const maps = [
      rated('more-speed', { setId: 1, stars: 4.3, aim: 1, speed: 1 }),
      rated('a-bit-more', { setId: 2, stars: 4.5, aim: 1.5, speed: 1 }),
      rated('less-speed', { setId: 3, stars: 4.3, aim: 3, speed: 1 }),
      rated('too-easy', { setId: 4, stars: 3.9, aim: 1, speed: 1 }),
      rated('in-the-zone', { setId: 5, stars: 4.7, aim: 1, speed: 1 }),
    ];
    const speed = polishList(maps, PLAYER);
    expect(speed.map((m) => m.key)).toEqual(['more-speed', 'a-bit-more']);
    expect(speed[0]?.reason).toBe(
      'El 50\u00a0% de su dificultad es speed, más que en tu top, a 4,30★: un poco por debajo de tu zona.',
    );
    const stamina = polishList(
      [
        rated('long', { setId: 1, stars: 4.3, length: 90 }),
        rated('short', { setId: 2, stars: 4.3 }),
      ],
      { ...PLAYER, skill: 'stamina' },
    );
    expect(stamina.map((m) => m.key)).toEqual(['long']);
  });

  it('copies a command that quotes the username for the shell when it needs it', () => {
    expect(downloadCommand('AlmeisZ', 'pulir')).toBe(
      'bun run maps:download --user AlmeisZ --list pulir',
    );
    expect(downloadCommand('- ice -', 'robar')).toBe(
      "bun run maps:download --user '- ice -' --list robar",
    );
    expect(downloadCommand("it's", 'estilo')).toBe(
      "bun run maps:download --user 'it'\\''s' --list estilo",
    );
  });

  it('builds the three lists for AlmeisZ from the snapshot', () => {
    const profileAttributes: Record<string, OsuAttributes> = fixture.attributes;
    const plays = fixture.scores.map((score) => {
      const key = `${score.beatmap.id}:${score.mods.map((mod) => mod.acronym).join(',')}`;
      return toPlay(score, profileAttributes[key] ?? null);
    });
    const user = fixture.user;
    const input = listsInput(
      { id: user.id, countryCode: user.country_code, country_rank: user.statistics.country_rank },
      buildProfile(plays),
    );
    const player = { ...input, ppToBeat: ppToBeat(fixture.scores) };
    const tops: OsuScore[][] = Object.values(nearby.tops);
    const attributes: Record<string, OsuAttributes> = nearby.attributes;
    const played = new Set([...nearby.mostPlayed, ...fixture.scores].map((m) => m.beatmapset.id));
    const short = shortlist(collectCandidates(tops, played), player);
    expect(short.length).toBeLessThanOrEqual(50);
    const all = short.flatMap((c) => {
      const found = attributes[`${c.beatmapId}:${c.mods.join(',')}`];
      return found
        ? [
            {
              ...c,
              stars: found.star_rating,
              aim: found.aim_difficulty,
              speed: found.speed_difficulty,
            },
          ]
        : [];
    });
    const [style, polish, steal] = [
      styleList(all, player),
      polishList(all, player),
      stealList(all, player),
    ];
    expect(style.length).toBeGreaterThan(0);
    expect(polish.length).toBeGreaterThan(0);
    expect(steal).toHaveLength(LIST_SIZE);
    expect(style.every((m) => m.mods.includes('DT') && !played.has(m.setId))).toBe(true);
    const low = player.comfort.stars?.low ?? 0;
    expect(polish.every((m) => m.stars >= low - 0.8 && m.stars <= low - 0.2)).toBe(true);
    expect(polish.every((m) => m.speed / (m.aim + m.speed) > 1 - (player.aimShare ?? 0))).toBe(
      true,
    );
    expect(steal.every((m) => m.refPp > player.ppToBeat)).toBe(true);
    for (const list of [style, polish, steal]) {
      expect(new Set(list.map((m) => m.setId)).size).toBe(list.length);
    }
  });
});

describe('"Para pulir" in the page', () => {
  it('shows one decimal only when the two shares round to the same whole', () => {
    expect(sharePercents(0.41, 0.39)).toEqual(['41\u00a0%', '39\u00a0%']);
    expect(sharePercents(0.394, 0.39)).toEqual(['39,4\u00a0%', '39,0\u00a0%']);
  });

  it('puts the skill on each card and compares the list with the top', () => {
    expect(polishChip({ aim: 1.5, speed: 1, length: 90 }, PLAYER)).toBe('Speed 40\u00a0%');
    expect(polishChip({ aim: 1, speed: 1, length: 90 }, { ...PLAYER, skill: 'stamina' })).toBe(
      'Dura 1:30',
    );
    const player = { ...PLAYER, nearby: 40 };
    expect(listSentence('pulir', [{ aim: 1.44, speed: 1 }], player)).toBe(
      'Un poco por debajo de tu zona (4,00–4,60★ con mods) y con más speed que tu top: en tus plays es el 39\u00a0% de la dificultad, y estos mapas llegan al 41\u00a0%.',
    );
    expect(listSentence('pulir', [{ aim: 1.55, speed: 1 }], player)).toContain(
      'en tus plays es el 39,0\u00a0% de la dificultad, y estos mapas llegan al 39,2\u00a0%.',
    );
    expect(listSentence('robar', [], player)).toBe(
      'Del top de los 40 jugadores justo encima de ti en tu país. Dan más que tu play #50 (106\u00a0pp) y llegan hasta tu techo + 0,3★; primero los de los mods que más juegas.',
    );
  });
});
