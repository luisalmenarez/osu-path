/*
 * The player's profile from their top 100, each play weighted like pp: 0.95^position
 * (docs/decisions.md, osu!path 002).
 */
import { formatPercent } from '@/lib/format';
import type { OsuAttributes, OsuScore } from '@/lib/osu-api/client';

/** Fewer scores than this and there is no profile to compute. */
export const MIN_SCORES = 10;
/** Only the best plays get difficulty attributes from the API: one call each. */
export const ATTRIBUTE_PLAYS = 50;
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
  attributes: { stars: number; aim: number; speed: number } | null;
};
export type Range = { low: number; high: number };
export type Skill = 'aim' | 'speed' | 'stamina';
/** Points (out of 100) aim must lead speed by, or the other way round, to be the skill to polish. */
const SKILL_GAP = 10;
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
    attributes: attributes && {
      stars: attributes.star_rating,
      aim: attributes.aim_difficulty,
      speed: attributes.speed_difficulty,
    },
  };
}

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
  const label = { dt: 'Jugador de DT', nomod: 'Jugador nomod', mixed: 'Mixto' }[kind];

  const rate = (play: Play) => (hasAny(play.mods, SPEED_UP) ? 1.5 : 1);
  const rated = weighted.flatMap(({ play, weight }) =>
    play.attributes ? [{ ...play.attributes, weight }] : [],
  );
  const stars = rated.map(({ stars, weight }) => ({ value: stars, weight }));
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

  return {
    style: { ...style, kind, label },
    comfort: {
      stars: comfortRange(stars),
      bpm: comfortRange(
        weighted.map(({ play, weight }) => ({ value: play.bpm * rate(play), weight })),
      ),
      length: comfortRange(lengths),
    },
    medianLength: weightedPercentile(lengths, 0.5),
    aimShare,
    nextStep: nextStep(aimShare),
    ceiling: {
      bestPp: Math.max(0, ...plays.map((play) => play.pp ?? 0)),
      top10Stars: top10.length > 0 ? top10.reduce((a, b) => a + b, 0) / top10.length : null,
    },
  };
}

/**
 * The skill next to the player's, v1: speed when aim leads it by SKILL_GAP points or more, aim
 * when speed does, and stamina (longer maps) when they are even.
 */
export function nextStep(aimShare: number | null): { skill: Skill; title: string; reason: string } {
  const aim = Math.round((aimShare ?? 0.5) * 100);
  const speed = 100 - aim;
  if (aim - speed >= SKILL_GAP) {
    return {
      skill: 'speed',
      title: 'Sube tu speed',
      reason: `Tu aim (${formatPercent(aim)}) le saca ${aim - speed} puntos a tu speed (${formatPercent(speed)}): los mapas que piden más speed te dan el siguiente salto.`,
    };
  }
  if (speed - aim >= SKILL_GAP) {
    return {
      skill: 'aim',
      title: 'Sube tu aim',
      reason: `Tu speed (${formatPercent(speed)}) le saca ${speed - aim} puntos a tu aim (${formatPercent(aim)}): los mapas que piden más aim te dan el siguiente salto.`,
    };
  }
  return {
    skill: 'stamina',
    title: 'Aguanta mapas más largos',
    reason: `Tu aim y tu speed están parejos (${formatPercent(aim)} y ${formatPercent(speed)}): el siguiente paso es sostener tu nivel en mapas más largos.`,
  };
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
