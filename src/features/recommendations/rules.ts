/*
 * Map recommendations from the tops of the players right above in the country ranking
 * (docs/decisions.md, osu!path 006). Pure functions: the loader fetches, these decide.
 */
import { decimal, duration, integer } from '@/lib/format';
import type { OsuScore } from '@/lib/osu-api/client';

/** Players right above the player in their country ranking whose tops are read. */
export const NEARBY_PLAYERS = 40;
/** Players per page of the API's country ranking. */
export const RANKING_PAGE_SIZE = 50;
/** Candidates that get attributes with their mods: one API call each. */
export const ATTRIBUTE_CANDIDATES = 40;
export const LIST_SIZE = 20;
/** How far above the ceiling (top 10 stars with mods) "Robar pp" reaches. */
const STEAL_REACH = 0.3;
/** Slack of the star estimate made before asking for attributes. */
const ESTIMATE_SLACK = 0.5;
/** Rough star multipliers, only to shortlist before the real attributes. */
const STAR_FACTOR: Record<string, number> = { DT: 1.4, HR: 1.1, HT: 0.75, EZ: 0.8 };
/** How far outside the comfort ranges "Para tu estilo" still accepts a map. */
const TOLERANCE = { stars: 0.25, bpm: 0.05, shorter: 0.75, longer: 1.5 };
/** Mods that don't change difficulty or pp enough to split a map in two candidates. */
const IGNORED_MODS = ['CL', 'SD', 'PF', 'NF', 'TD'];

export type Range = { low: number; high: number };
export type StyleKind = 'dt' | 'nomod' | 'mixed';
/** What the lists need from the player's profile. */
export type PlayerContext = {
  style: StyleKind;
  comfort: { stars: Range | null; bpm: Range | null; length: Range | null };
  ceilingStars: number | null;
  ppToBeat: number;
};
export type Candidate = ReturnType<typeof collectCandidates>[number];
export type RatedCandidate = Candidate & { stars: number };
export type Recommendation = ReturnType<typeof styleList>[number];

/** The ranking pages that hold the `count` players right above `countryRank`. */
export function nearbyRankingPages(countryRank: number, count = NEARBY_PLAYERS): number[] {
  const first = Math.max(1, countryRank - count);
  const pages: number[] = [];
  for (let rank = first; rank < countryRank; rank += 1) {
    const page = Math.ceil(rank / RANKING_PAGE_SIZE);
    if (!pages.includes(page)) pages.push(page);
  }
  return pages;
}

/** From those pages (their user IDs in ranking order), the players right above `countryRank`. */
export function nearbyPlayerIds(
  pages: { page: number; userIds: number[] }[],
  countryRank: number,
  count = NEARBY_PLAYERS,
): number[] {
  return pages
    .flatMap(({ page, userIds }) =>
      userIds.map((id, index) => ({ id, rank: (page - 1) * RANKING_PAGE_SIZE + index + 1 })),
    )
    .filter(({ rank }) => rank >= countryRank - count && rank < countryRank)
    .map(({ id }) => id);
}

/** The pp a new play has to beat to enter the top: the #50 play, or the last one in a short top. */
export function ppToBeat(scores: OsuScore[]): number {
  return scores[Math.min(49, scores.length - 1)]?.pp ?? 0;
}

/** NC counts as DT, and mods that don't change difficulty are dropped. */
export function canonicalMods(mods: string[]): string[] {
  const kept = mods
    .map((mod) => (mod === 'NC' ? 'DT' : mod))
    .filter((mod) => !IGNORED_MODS.includes(mod));
  return [...new Set(kept)].sort();
}

// Like the profile (osu!path 002): only DT speeds up; HT isn't adjusted yet.
const rate = (mods: string[]) => (mods.includes('DT') ? 1.5 : 1);
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
};

/**
 * Every beatmap with mods in the nearby tops, except sets the player already played: how many tops
 * have it and its reference pp (the median of theirs).
 */
export function collectCandidates(tops: OsuScore[][], playedSets: Set<number>) {
  const byKey = new Map<string, { score: OsuScore; mods: string[]; pps: number[] }>();
  for (const score of tops.flat()) {
    if (playedSets.has(score.beatmapset.id) || score.pp === null) continue;
    const mods = canonicalMods(score.mods.map((mod) => mod.acronym));
    const key = `${score.beatmap.id}:${mods.join('')}`;
    const entry = byKey.get(key) ?? { score, mods, pps: [] };
    entry.pps.push(score.pp);
    byKey.set(key, entry);
  }
  return [...byKey].map(([key, { score, mods, pps }]) => ({
    key,
    beatmapId: score.beatmap.id,
    setId: score.beatmapset.id,
    artist: score.beatmapset.artist,
    title: score.beatmapset.title,
    version: score.beatmap.version,
    mods,
    baseStars: score.beatmap.difficulty_rating,
    bpm: score.beatmap.bpm * rate(mods),
    length: score.beatmap.total_length / rate(mods),
    holders: pps.length,
    refPp: median(pps),
  }));
}

/** A DT player gets DT maps; a nomod player, maps without DT or HT; a mixed one, any. */
export function fitsStyle(mods: string[], style: StyleKind): boolean {
  if (style === 'dt') return mods.includes('DT');
  if (style === 'nomod') return !mods.includes('DT') && !mods.includes('HT');
  return true;
}

const byHoldersThenPp = (a: Candidate, b: Candidate) => b.holders - a.holders || b.refPp - a.refPp;

const within = (value: number, range: Range | null) =>
  range !== null && value >= range.low && value <= range.high;

/** The comfort ranges with their tolerance: where "Para tu estilo" looks. */
function zoneOf({ stars, bpm, length }: PlayerContext['comfort']) {
  const widen = (range: Range | null, low: (v: number) => number, high: (v: number) => number) =>
    range && { low: low(range.low), high: high(range.high) };
  return {
    stars: widen(
      stars,
      (v) => v - TOLERANCE.stars,
      (v) => v + TOLERANCE.stars,
    ),
    bpm: widen(
      bpm,
      (v) => v * (1 - TOLERANCE.bpm),
      (v) => v * (1 + TOLERANCE.bpm),
    ),
    length: widen(
      length,
      (v) => v * TOLERANCE.shorter,
      (v) => v * TOLERANCE.longer,
    ),
  };
}

/**
 * The candidates worth their attributes, with base stars times a rough mod factor between the
 * bottom of the comfort range and the "Robar pp" reach (with slack): up to LIST_SIZE of the
 * player's style whose BPM and length already fit, then the most held for "Robar pp".
 */
export function shortlist(candidates: Candidate[], player: PlayerContext): Candidate[] {
  const low = (player.comfort.stars?.low ?? 0) - ESTIMATE_SLACK;
  const high = (player.ceilingStars ?? Infinity) + STEAL_REACH + ESTIMATE_SLACK;
  const estimate = (c: Candidate) =>
    c.mods.reduce((stars, mod) => stars * (STAR_FACTOR[mod] ?? 1), c.baseStars);
  const zone = zoneOf(player.comfort);
  const reachable = candidates
    .filter((c) => estimate(c) >= low && estimate(c) <= high)
    .sort(byHoldersThenPp);
  const forStyle = reachable
    .filter((c) => fitsStyle(c.mods, player.style))
    .filter((c) => within(c.bpm, zone.bpm) && within(c.length, zone.length))
    .slice(0, LIST_SIZE);
  const rest = reachable.filter((c) => !forStyle.includes(c));
  return [...forStyle, ...rest.slice(0, ATTRIBUTE_CANDIDATES - forStyle.length)];
}

/** 0 at the middle of the range, 1 at its edges. */
const offCenter = (value: number, range: Range | null) =>
  range
    ? Math.abs(value - (range.low + range.high) / 2) / Math.max((range.high - range.low) / 2, 1e-9)
    : 0;
const holdersText = (n: number) =>
  `${n} jugador${n === 1 ? '' : 'es'} cercano${n === 1 ? '' : 's'}`;

/**
 * "Para tu estilo": of the player's style and, with its mods, inside the three comfort ranges (with
 * their tolerance); the closest to the middle of the ranges first, stars counting double.
 */
export function styleList(rated: RatedCandidate[], player: PlayerContext) {
  const { stars, bpm, length } = player.comfort;
  const zone = zoneOf(player.comfort);
  return rated
    .filter((m) => fitsStyle(m.mods, player.style))
    .filter((m) => within(m.stars, zone.stars) && within(m.bpm, zone.bpm))
    .filter((m) => within(m.length, zone.length))
    .map((m) => ({
      m,
      fit: 2 * offCenter(m.stars, stars) + offCenter(m.bpm, bpm) + offCenter(m.length, length),
    }))
    .sort((a, b) => a.fit - b.fit)
    .slice(0, LIST_SIZE)
    .map(({ m }) => ({
      ...m,
      reason: `En tu zona: ${decimal.format(m.stars)}★ a ${integer.format(m.bpm)} BPM en ${duration(m.length)}, y lo tienen ${holdersText(m.holders)}.`,
    }));
}

/** "Robar pp": reference pp above the play to beat, up to the ceiling + 0.3★; the most held first. */
export function stealList(rated: RatedCandidate[], player: PlayerContext) {
  const reach = (player.ceilingStars ?? 0) + STEAL_REACH;
  return rated
    .filter((m) => m.refPp > player.ppToBeat && m.stars <= reach)
    .sort(byHoldersThenPp)
    .slice(0, LIST_SIZE)
    .map((m) => ({
      ...m,
      reason: `Lo tienen ${holdersText(m.holders)} con ~${integer.format(m.refPp)} pp; tu play #50 da ${integer.format(player.ppToBeat)} pp.`,
    }));
}
