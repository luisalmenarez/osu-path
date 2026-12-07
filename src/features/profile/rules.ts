/*
 * The player's profile from their top 100, each play weighted like pp: 0.95^position
 * (docs/decisions.md, osu!path 002).
 */
import type { AxisGap, NextStep } from '@/lib/i18n/messages';
import type { OsuAttributes, OsuScore } from '@/lib/osu-api/client';

import mapsAimShareTable from './maps-aim-share.json';

/** The top plays the profile lists: the first 10 on view, the rest behind "Ver más". */
export const TOP_PLAYS_SHOWN = 50;
export const TOP_PLAYS_FIRST = 10;
/** Fewer scores than this and there is no profile to compute. */
export const MIN_SCORES = 10;
/**
 * Only the best plays get difficulty attributes from the API, one call each: they carry the aim
 * and speed share and teach the star estimate for the rest (docs/decisions.md, osu!path 011).
 */
export const ATTRIBUTE_PLAYS = 10;
/** The plays the comfort range of stars reads: past ATTRIBUTE_PLAYS, their stars are estimated. */
const STAR_PLAYS = 50;
/** Mods that change a beatmap's star rating (HD too, by about 6 %), by which stars are estimated. */
const STAR_MODS = ['DT', 'HD', 'HT', 'HR', 'EZ', 'FL'];
/** The weighted share of plays a style needs for its label. */
const STYLE_SHARE = 0.6;
const SPEED_UP = ['DT', 'NC'];
const SPEED_MODS = [...SPEED_UP, 'HT', 'DC'];

/** One play of the top, best first. `attributes` are with its mods, when the API gave them. */
export type Play = {
  pp: number | null;
  mods: string[];
  bpm: number;
  length: number;
  /** The beatmap's stars without mods. */
  baseStars: number;
  attributes: { stars: number; aim: number; speed: number } | null;
};
export type Range = { low: number; high: number };
export type Skill = 'aim' | 'speed' | 'stamina';
/**
 * The median aim share (aim / (aim + speed)) of the maps, by stars with mods, from each `from`
 * up to the next: maps-aim-share.json, written by `bun run osu:reference` from the attributes in
 * scripts/data/map-attributes.json (docs/decisions.md, osu!path 012 and 013).
 */
export const MAPS_AIM_SHARE: readonly { from: number; share: number; maps: number }[] =
  mapsAimShareTable;
/** Buckets of stars with mods of the table, and the maps a bucket needs to stand alone. */
export const AIM_SHARE_TABLE = { bucket: 0.5, minMaps: 30 };
/**
 * How far the player's aim share must be from the maps' median to make one skill the one to
 * polish: half the spread between the maps' quartiles (0.586 and 0.651).
 */
export const SKILL_MARGIN = 0.03;
export type StyleKind = 'dt' | 'nomod' | 'mixed';
export type Profile = ReturnType<typeof buildProfile>;

const weightOf = (position: number) => 0.95 ** position;

/** A score of the API as a play, with the attributes of its beatmap and mods if there are. */
export function toPlay(score: OsuScore, attributes: OsuAttributes | null): Play {
  return {
    pp: score.pp,
    mods: score.mods.map((mod) => mod.acronym),
    bpm: score.beatmap.bpm,
    length: score.beatmap.total_length,
    baseStars: score.beatmap.difficulty_rating,
    attributes: attributes && {
      stars: attributes.star_rating,
      aim: attributes.aim_difficulty,
      speed: attributes.speed_difficulty,
    },
  };
}

/** The mods of a play that change its stars, as one key: NC counts as DT. */
const starModsKey = (mods: string[]) =>
  [...new Set(mods.map((mod) => (mod === 'NC' ? 'DT' : mod)))]
    .filter((mod) => STAR_MODS.includes(mod))
    .sort()
    .join('');

/**
 * The stars of a play without attributes, from the player's own plays with the same star mods:
 * its base stars times their median ratio of stars with mods to base stars. Without mods that
 * change stars, the base stars are exact; without a play to learn the ratio from, null.
 */
export function starEstimator(plays: Play[]) {
  const ratios = new Map<string, number[]>();
  for (const play of plays) {
    if (!play.attributes || play.baseStars <= 0) continue;
    const key = starModsKey(play.mods);
    ratios.set(key, [...(ratios.get(key) ?? []), play.attributes.stars / play.baseStars]);
  }
  return (play: Play): number | null => {
    if (play.attributes) return play.attributes.stars;
    const key = starModsKey(play.mods);
    if (key === '') return play.baseStars;
    const found = ratios.get(key);
    return found ? play.baseStars * medianOf(found) : null;
  };
}

const medianOf = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
};

const hasAny = (mods: string[], wanted: string[]) => mods.some((mod) => wanted.includes(mod));

/** The value where the cumulative weight reaches `p` of the total, over values sorted ascending. */
export function weightedPercentile(values: { value: number; weight: number }[], p: number) {
  const sorted = [...values].sort((a, b) => a.value - b.value);
  const target = p * sorted.reduce((sum, { weight }) => sum + weight, 0);
  let cumulative = 0;
  for (const { value, weight } of sorted) {
    cumulative += weight;
    if (cumulative >= target) return value;
  }
  return sorted.at(-1)?.value ?? null;
}

/** From the 25th to the 75th weighted percentile; null without values. */
function comfortRange(values: { value: number; weight: number }[]): Range | null {
  const low = weightedPercentile(values, 0.25);
  const high = weightedPercentile(values, 0.75);
  return low === null || high === null ? null : { low, high };
}

export function buildProfile(plays: Play[]) {
  const weighted = plays.map((play, position) => ({ play, weight: weightOf(position) }));
  const totalWeight = weighted.reduce((sum, { weight }) => sum + weight, 0);
  const share = (test: (play: Play) => boolean) =>
    weighted.reduce((sum, { play, weight }) => sum + (test(play) ? weight : 0), 0) / totalWeight;

  const style = {
    dt: share((play) => hasAny(play.mods, SPEED_UP)),
    hr: share((play) => play.mods.includes('HR')),
    hd: share((play) => play.mods.includes('HD')),
    noSpeed: share((play) => !hasAny(play.mods, SPEED_MODS)),
  };
  const kind: StyleKind =
    style.dt >= STYLE_SHARE ? 'dt' : style.noSpeed >= STYLE_SHARE ? 'nomod' : 'mixed';

  const rate = (play: Play) => (hasAny(play.mods, SPEED_UP) ? 1.5 : 1);
  const rated = weighted.flatMap(({ play, weight }) =>
    play.attributes ? [{ ...play.attributes, weight }] : [],
  );
  const starsOf = starEstimator(plays);
  const stars = weighted.slice(0, STAR_PLAYS).flatMap(({ play, weight }) => {
    const value = starsOf(play);
    return value === null ? [] : [{ value, weight }];
  });
  const aimShares = rated.map(({ aim, speed, weight }) => ({
    value: aim + speed > 0 ? aim / (aim + speed) : 0.5,
    weight,
  }));
  const aimWeight = aimShares.reduce((sum, { weight }) => sum + weight, 0);
  const lengths = weighted.map(({ play, weight }) => ({ value: play.length / rate(play), weight }));
  const aimShare =
    aimWeight > 0 ? aimShares.reduce((sum, s) => sum + s.value * s.weight, 0) / aimWeight : null;
  const top10 = plays
    .slice(0, 10)
    .flatMap((play) => (play.attributes ? [play.attributes.stars] : []));

  const comfortStars = comfortRange(stars);
  return {
    style: { ...style, kind },
    comfort: {
      stars: comfortStars,
      bpm: comfortRange(
        weighted.map(({ play, weight }) => ({ value: play.bpm * rate(play), weight })),
      ),
      length: comfortRange(lengths),
    },
    medianLength: weightedPercentile(lengths, 0.5),
    aimShare,
    aimReference: mapsAimShare(comfortStars),
    nextStep: nextStep(aimShare, mapsAimShare(comfortStars), comfortStars),
    ceiling: {
      bestPp: Math.max(0, ...plays.map((play) => play.pp ?? 0)),
      top10Stars: top10.length > 0 ? top10.reduce((a, b) => a + b, 0) / top10.length : null,
    },
  };
}

/**
 * The table of MAPS_AIM_SHARE from measured maps: their median aim share by 0.5★ of stars with
 * mods. A bucket with fewer than `minMaps` maps joins the next one up (the last ones, the one
 * below), and the first starts at 0, so every range has a value.
 */
export function aimShareTable(
  maps: { stars: number; aim: number; speed: number }[],
  { bucket, minMaps } = AIM_SHARE_TABLE,
): { from: number; share: number; maps: number }[] {
  const byBucket = new Map<number, number[]>();
  for (const { stars, aim, speed } of maps) {
    if (aim + speed <= 0) continue;
    const start = Math.floor(stars / bucket) * bucket;
    byBucket.set(start, [...(byBucket.get(start) ?? []), aim / (aim + speed)]);
  }
  const groups: { from: number; shares: number[] }[] = [];
  let open: { from: number; shares: number[] } | null = null;
  for (const start of [...byBucket.keys()].sort((a, b) => a - b)) {
    open ??= { from: start, shares: [] };
    open.shares.push(...byBucket.get(start)!);
    if (open.shares.length >= minMaps) {
      groups.push(open);
      open = null;
    }
  }
  if (open) {
    const last = groups.at(-1);
    if (last) last.shares.push(...open.shares);
    else groups.push(open);
  }
  return groups.map(({ from, shares }, index) => ({
    from: index === 0 ? 0 : from,
    share: Math.round(medianOf(shares) * 1000) / 1000,
    maps: shares.length,
  }));
}

/** The maps' median aim share at the middle of a range of stars with mods. */
export function mapsAimShare(stars: Range | null): number {
  const middle = stars ? (stars.low + stars.high) / 2 : 0;
  return MAPS_AIM_SHARE.findLast((bucket) => middle >= bucket.from)!.share;
}

/**
 * The skill next to the player's, v2: their aim share against the maps of their range of stars
 * (`reference`), not against 50/50, because aim weighs more in almost every map. Clearly above
 * (by SKILL_MARGIN or more), speed is what lags; clearly below, aim; close, stamina. The skill is
 * the key of its text in the dictionaries.
 */
export function nextStep(
  aimShare: number | null,
  reference: number,
  stars: Range | null = null,
): NextStep {
  const aim = aimShare ?? reference;
  const values = { aim, reference, stars };
  if (aim - reference >= SKILL_MARGIN) return { key: 'speed', values };
  if (reference - aim >= SKILL_MARGIN) return { key: 'aim', values };
  return { key: 'stamina', values };
}

/** The fixed scales of the range cards and the radar (docs/design/mockups/jugador.html). */
export const SCALES = {
  stars: { min: 3, max: 7 },
  bpm: { min: 120, max: 260 },
  length: { min: 0, max: 180 },
  accuracy: { min: 90, max: 100 },
} as const;
type Scale = { min: number; max: number };

/** Where a value sits on a scale, from 0 to 1. */
export const onScale = (value: number, { min, max }: Scale) =>
  Math.min(1, Math.max(0, (value - min) / (max - min)));

/** A range on a scale, as the left edge and the width of its bar (fractions of the track). */
export function spanOnScale(range: Range, scale: Scale) {
  const left = onScale(range.low, scale);
  return { left, width: onScale(range.high, scale) - left };
}

const middle = (range: Range | null) => (range ? (range.low + range.high) / 2 : null);

/**
 * The radar's five axes, each from 0 to 1 on the same scales as the cards: aim and speed are their
 * share; accuracy is the account's, on 90–100 %; BPM and stamina, the middle of their comfort range.
 */
export function radarAxes(
  profile: { aimShare: number | null; comfort: { bpm: Range | null; length: Range | null } },
  accuracy: number,
) {
  const aim = profile.aimShare ?? 0.5;
  const bpm = middle(profile.comfort.bpm);
  const length = middle(profile.comfort.length);
  return {
    aim,
    speed: 1 - aim,
    accuracy: onScale(accuracy, SCALES.accuracy),
    bpm: bpm === null ? 0 : onScale(bpm, SCALES.bpm),
    stamina: length === null ? 0 : onScale(length, SCALES.length),
    bpmValue: bpm,
    lengthValue: length,
  };
}

/**
 * Another player's top read without attributes (from the cache "Robar pp" fills, no new calls):
 * their style and the radar axes that don't need aim and speed. The accuracy is the top's,
 * weighted like pp, so the player and the others compare on the same footing. Null without plays.
 */
export function topSummary(scores: OsuScore[]) {
  if (scores.length === 0) return null;
  const { style, comfort } = buildProfile(scores.map((score) => toPlay(score, null)));
  const weights = scores.map((_, position) => weightOf(position));
  const total = weights.reduce((a, b) => a + b, 0);
  const accuracy = (100 * scores.reduce((sum, s, i) => sum + s.accuracy * weights[i]!, 0)) / total;
  const axes = radarAxes({ aimShare: null, comfort }, accuracy);
  return {
    style: style.kind,
    accuracy,
    bpm: axes.bpmValue,
    length: axes.lengthValue,
    axes: { accuracy: axes.accuracy, bpm: axes.bpm, stamina: axes.stamina },
  };
}

/** How each axis's gap is rounded, as the sentence writes it: 0 after rounding is "the same". */
const GAP_DIGITS = { aim: 0, speed: 0, accuracy: 1, bpm: 0, stamina: 0 } as const;

/**
 * The comparison's five gaps, the first player minus the second, in the radar's order: aim and
 * speed in points of share, accuracy in points, BPM and stamina (the middle of the comfort range,
 * in seconds) as they are. Rounded like the text, so a gap that reads 0 is 0.
 */
export function axisGaps(
  first: { axes: ReturnType<typeof radarAxes>; accuracy: number },
  second: { axes: ReturnType<typeof radarAxes>; accuracy: number },
): AxisGap[] {
  const raw = (side: typeof first) => ({
    aim: side.axes.aim * 100,
    speed: side.axes.speed * 100,
    accuracy: side.accuracy,
    bpm: side.axes.bpmValue,
    stamina: side.axes.lengthValue,
  });
  const [a, b] = [raw(first), raw(second)];
  return (Object.keys(GAP_DIGITS) as AxisGap['axis'][]).map((axis) => {
    const [x, y] = [a[axis], b[axis]];
    if (x === null || y === null) return { axis, diff: null };
    const unit = 10 ** GAP_DIGITS[axis];
    // + 0 turns a rounded -0 into 0.
    return { axis, diff: Math.round((x - y) * unit) / unit + 0 };
  });
}
