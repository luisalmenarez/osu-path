import { describe, expect, it } from 'vitest';

import { ATTRIBUTE_PLAYS, buildProfile, toPlay } from '@/features/profile/rules';
import type { OsuAttributes, OsuScore } from '@/lib/osu-api/client';
import fixture from '@/lib/osu-api/fixtures/almeisz.json';
import nearby from '@/lib/osu-api/fixtures/almeisz-nearby.json';
import { canonicalMods } from '@/lib/osu-api/mods';
import { scoreSchema } from '@/lib/osu-api/schema';

import { listsInput } from './load-lists';
import {
  ATTRIBUTE_CANDIDATES,
  collectCandidates,
  downloadCommand,
  estimateStars,
  LIST_ALIASES,
  LIST_SIZE,
  listSentence,
  nearbyPlayerIds,
  nearbyRankingPage,
  onePerSet,
  type PlayerContext,
  POLISH_LOOSEN,
  POLISH_MIN,
  polishChip,
  polishList,
  ppToBeat,
  type RatedCandidate,
  rivalList,
  type RivalPlay,
  shortlist,
  stealList,
  styleList,
} from './rules';

// The snapshot, as the client would read it (src/lib/osu-api/schema.ts).
const SCORES = scoreSchema.array().parse(fixture.scores);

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
  aimReference: 0.621,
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
    expect(nearbyRankingPage(971)).toBe(20); // 951–970 are above: 20 ≥ 15
    expect(nearbyRankingPage(960)).toBe(19); // only 951–959 above on page 20
    expect(nearbyRankingPage(951)).toBe(19); // 951 opens page 20: all above are on 19
    expect(nearbyRankingPage(8)).toBe(1);
    expect(nearbyRankingPage(2)).toBe(1);
  });

  it('keeps the closest players above, at most 15', () => {
    const page = (n: number) => Array.from({ length: 50 }, (_, i) => (n - 1) * 50 + i + 1);
    const ranks = (from: number, to: number) =>
      Array.from({ length: to - from + 1 }, (_, i) => from + i);
    expect(nearbyPlayerIds(20, page(20), 971)).toEqual(ranks(956, 970));
    expect(nearbyPlayerIds(19, page(19), 960)).toEqual(ranks(936, 950));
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
    const stamina = polishList(
      [
        rated('long', { setId: 1, stars: 4.3, length: 90 }),
        rated('almost', { setId: 2, stars: 4.3, length: 45 }),
        rated('short', { setId: 3, stars: 4.3, length: 15 }),
      ],
      { ...PLAYER, skill: 'stamina' },
    );
    // Short of 8, it loosens 5 s at a time, to 30 s under the median (50 s): 15 s stays out.
    expect(stamina.map((m) => m.key)).toEqual(['long', 'almost']);
  });

  it('"Para pulir" loosens its margin a point at a time until it has 8, keeping the order', () => {
    // Speed shares from 45 % down to 33 %, against 37,9 % in the maps of the range.
    const maps = [45, 43, 41, 39, 38.5, 37, 36, 35, 34, 33, 31].map((speed, index) =>
      rated(`s${speed}`, { setId: index, stars: 4.3, aim: 100 - speed, speed }),
    );
    const list = polishList(maps, PLAYER);
    expect(list.map((m) => m.key)).toEqual([
      's45',
      's43',
      's41',
      's39',
      's38.5',
      's37',
      's36',
      's35',
    ]);
    // With 8 above the reference already, it doesn't loosen.
    const enough = [45, 44, 43, 42, 41, 40, 39, 38.5, 36].map((speed, index) =>
      rated(`s${speed}`, { setId: index, stars: 4.3, aim: 100 - speed, speed }),
    );
    expect(polishList(enough, PLAYER)).toHaveLength(8);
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
    // The English page copies the list's English name, which the script also takes.
    expect(downloadCommand('AlmeisZ', 'robar', true)).toBe(
      'bun run maps:download --user AlmeisZ --list steal',
    );
    expect(LIST_ALIASES).toEqual({ estilo: 'style', pulir: 'polish', robar: 'steal' });
  });

  it('builds the three lists for AlmeisZ from the snapshot', () => {
    const profileAttributes: Record<string, OsuAttributes> = fixture.attributes;
    // Like the app (load-profile.ts): attributes for the best plays only, estimates for the rest.
    const plays = SCORES.map((score, index) => {
      const key = `${score.beatmap.id}:${score.mods.map((mod) => mod.acronym).join(',')}`;
      return toPlay(score, index < ATTRIBUTE_PLAYS ? (profileAttributes[key] ?? null) : null);
    });
    const user = fixture.user;
    const input = listsInput(
      { id: user.id, countryCode: user.country_code, country_rank: user.statistics.country_rank },
      buildProfile(plays),
    );
    const player = { ...input, ppToBeat: ppToBeat(SCORES) };
    const tops: OsuScore[][] = Object.values(nearby.tops);
    const attributes: Record<string, OsuAttributes> = nearby.attributes;
    const played = new Set([...nearby.mostPlayed, ...SCORES].map((m) => m.beatmapset.id));
    const short = shortlist(collectCandidates(tops, played), player);
    expect(short.length).toBeLessThanOrEqual(ATTRIBUTE_CANDIDATES);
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
    expect(style.length).toBeGreaterThanOrEqual(10);
    expect(polish.length).toBeGreaterThan(0);
    expect(steal).toHaveLength(LIST_SIZE);
    expect(style.every((m) => m.mods.includes('DT') && !played.has(m.setId))).toBe(true);
    const low = player.comfort.stars?.low ?? 0;
    expect(polish.every((m) => m.stars >= low - 0.8 && m.stars <= low - 0.2)).toBe(true);
    // The snapshot's aim share is even with its range (osu!path 012): longer maps to polish, or
    // close to the median when it had to loosen to reach 8 (osu!path 013).
    expect(player.skill).toBe('stamina');
    const median = player.medianLength ?? Infinity;
    expect(polish.length).toBeGreaterThanOrEqual(POLISH_MIN);
    expect(polish.every((m) => m.length > median - POLISH_LOOSEN.stamina.most)).toBe(true);
    expect(steal.every((m) => m.refPp > player.ppToBeat)).toBe(true);
    for (const list of [style, polish, steal]) {
      expect(new Set(list.map((m) => m.setId)).size).toBe(list.length);
    }
  });
});

describe('"Para pulir" in the page', () => {
  const BAND = { low: 4, high: 4.6 };

  it('gives each card the skill it asks, or its length', () => {
    expect(polishChip({ aim: 1.5, speed: 1, length: 90 }, PLAYER)).toEqual({
      key: 'share',
      values: { skill: 'speed', share: 0.4, reference: 1 - 0.621 },
    });
    expect(polishChip({ aim: 1, speed: 1, length: 90 }, { ...PLAYER, skill: 'stamina' })).toEqual({
      key: 'length',
      values: { seconds: 90 },
    });
  });

  it('says what each list holds, loosened or not, with its values', () => {
    const player = { ...PLAYER, nearby: 15 };
    expect(listSentence('pulir', [{ aim: 1.44, speed: 1, length: 60 }], player)).toEqual({
      key: 'polishMore',
      values: { band: BAND, skill: 'speed', most: 1 / 2.44, reference: 1 - 0.621 },
    });
    expect(
      listSentence(
        'pulir',
        [
          { aim: 55, speed: 45, length: 60 },
          { aim: 65, speed: 35, length: 60 },
        ],
        player,
      ),
    ).toMatchObject({ key: 'polishLoosened', values: { least: 0.35, most: 0.45 } });
    expect(listSentence('pulir', [], player).key).toBe('polishEmpty');
    const stamina = { ...player, skill: 'stamina' as const };
    expect(listSentence('pulir', [{ aim: 1, speed: 1, length: 90 }], stamina)).toEqual({
      key: 'polishStamina',
      values: { band: BAND, median: 50 },
    });
    expect(
      listSentence(
        'pulir',
        [
          { aim: 1, speed: 1, length: 90 },
          { aim: 1, speed: 1, length: 45 },
        ],
        stamina,
      ),
    ).toEqual({
      key: 'polishStaminaLoosened',
      values: { band: BAND, median: 50, shortest: 45, longest: 90 },
    });
    expect(listSentence('estilo', [], player)).toEqual({
      key: 'style',
      values: { style: 'dt', zone: PLAYER.comfort },
    });
    expect(listSentence('robar', [], player)).toEqual({
      key: 'steal',
      values: { nearby: 15, ppToBeat: 106, reach: 0.3 },
    });
  });
});

describe('estimateStars', () => {
  it('uses the measured ratio of the mods, or the product of theirs, before the attributes', () => {
    expect(estimateStars(4, ['DT'])).toBeCloseTo(5.612, 3);
    expect(estimateStars(4, ['DT', 'HD'])).toBeCloseTo(5.844, 3);
    expect(estimateStars(4, ['HD'])).toBeCloseTo(4.264, 3); // HD raises stars too
    expect(estimateStars(4, ['DT', 'HR'])).toBeCloseTo(4 * 1.403 * 1.05, 3);
    expect(estimateStars(4, [])).toBe(4);
  });
});

describe('rivalList', () => {
  // The rival's plays as their profile lists them: BPM and length without mods.
  const rival = (id: number, set: number, extra: Partial<RivalPlay> = {}): RivalPlay => ({
    id,
    beatmapId: id,
    setId: set,
    title: `Song ${id}`,
    version: 'Insane',
    mods: ['DT'],
    stars: 5.05,
    pp: 150,
    bpm: 128,
    length: 75,
    ...extra,
  });

  it('leaves out the sets the player played and keeps one map per set', () => {
    const maps = rivalList(
      [rival(1, 10), rival(2, 20), rival(3, 20, { mods: ['HD', 'DT'] }), rival(4, 30)],
      new Set([10]),
      PLAYER.comfort,
    );
    expect(maps.map((m) => m.beatmapId)).toEqual([2, 4]);
  });

  it('orders by fit in the player ranges, stars counting double, and keeps the top position', () => {
    const maps = rivalList(
      [
        rival(1, 1, { stars: 6.5 }), // far in stars
        rival(2, 2, { bpm: 160 }), // DT 240: far in BPM
        rival(3, 3), // DT: 5.05★, 192 BPM, 50 s, dead center
        rival(4, 4, { mods: [], bpm: 180, length: 60 }), // nomod: a little off in BPM
      ],
      new Set(),
      PLAYER.comfort,
    );
    expect(maps.map((m) => [m.beatmapId, m.position])).toEqual([
      [3, 3],
      [4, 4],
      [2, 2],
      [1, 1],
    ]);
    expect(maps[0]).toMatchObject({ key: '3:DT', bpm: 192, length: 50 });
  });

  it('counts NC as DT, drops plays without pp and caps the list', () => {
    const many = Array.from({ length: LIST_SIZE + 5 }, (_, i) => rival(i + 1, i + 1));
    expect(rivalList(many, new Set(), PLAYER.comfort)).toHaveLength(LIST_SIZE);
    const [nc] = rivalList(
      [rival(1, 1, { mods: ['NC', 'HD'] }), rival(2, 2, { pp: null })],
      new Set(),
      PLAYER.comfort,
    );
    expect(nc).toMatchObject({ mods: ['DT', 'HD'], bpm: 192 });
  });
});
