/*
 * Exploring the map catalog (docs/decisions.md, osu!path 021 and 022): filters, order, the
 * player's level as filters and a set's difficulties. Pure: maps-data.ts reads, these decide.
 */
import { duration } from '@/lib/format';
import { onScale, SCALES } from '@/lib/skill-scales';

import { type Filters, filtersSchema } from './schema';

/** A map of the catalog: one beatmap with one combination of mods ("" without, "DTHD"). */
export type CatalogMap = {
  beatmapId: number;
  mods: string;
  setId: number;
  version: string;
  title: string;
  artist: string;
  creator: string | null;
  stars: number;
  aim: number;
  speed: number;
  bpm: number;
  length: number;
  tops: number;
  pp: number | null;
};

/** Cards per page of /mapas. */
export const PAGE_SIZE = 48;
/**
 * "Más aim" and "más speed": the maps' aim share past their quartiles (0.651 and 0.586), the same
 * spread the next step reads (osu!path 012).
 */
export const SKILL_SHARE = { aim: 0.651, speed: 0.586 };
/** "Más largos": two minutes or more, about the longest fifth of the catalog. */
export const LONG_SECONDS = 120;

export const aimShare = (m: { aim: number; speed: number }) =>
  m.aim + m.speed > 0 ? m.aim / (m.aim + m.speed) : 0.5;

/** "DTHD" → ["DT", "HD"]. */
export const modList = (mods: string): string[] => mods.match(/../g) ?? [];

const within = (value: number, low?: number, high?: number) =>
  (low === undefined || value >= low) && (high === undefined || value <= high);

const MOD_TEST: Record<NonNullable<Filters['mods']>, (mods: string[]) => boolean> = {
  nm: (mods) => mods.length === 0,
  dt: (mods) => mods.includes('DT'),
  hr: (mods) => mods.includes('HR'),
  hd: (mods) => mods.includes('HD'),
};
const SKILL_TEST: Record<NonNullable<Filters['habilidad']>, (m: CatalogMap) => boolean> = {
  aim: (m) => aimShare(m) >= SKILL_SHARE.aim,
  speed: (m) => aimShare(m) <= SKILL_SHARE.speed,
  long: (m) => m.length >= LONG_SECONDS,
};

/** Whether a map passes every filter. */
export function matches(m: CatalogMap, f: Filters): boolean {
  return (
    within(m.stars, f.min, f.max) &&
    within(m.bpm, f['bpm-min'], f['bpm-max']) &&
    within(m.length, f['dur-min'], f['dur-max']) &&
    (!f.mods || MOD_TEST[f.mods](modList(m.mods))) &&
    (!f.habilidad || SKILL_TEST[f.habilidad](m))
  );
}

const byPp = (a: CatalogMap, b: CatalogMap) => (b.pp ?? -1) - (a.pp ?? -1);
const ORDER: Record<Filters['orden'], (a: CatalogMap, b: CatalogMap) => number> = {
  popular: (a, b) => b.tops - a.tops || byPp(a, b) || b.stars - a.stars,
  stars: (a, b) => b.stars - a.stars,
  pp: (a, b) => byPp(a, b) || b.tops - a.tops,
};

/**
 * The maps that pass the filters, in the chosen order, one per set (its first in that order):
 * how many there are, and the ones on view.
 */
export function exploreMaps(maps: CatalogMap[], f: Filters) {
  const seen = new Set<number>();
  const found = maps
    .filter((m) => matches(m, f))
    .sort(ORDER[f.orden])
    .filter((m) => !seen.has(m.setId) && Boolean(seen.add(m.setId)));
  return { total: found.length, maps: found.slice(0, f.pagina * PAGE_SIZE) };
}

/** The filters as a query string, always in the same order, without the defaults; durations as m:ss. */
export function filtersQuery(f: Partial<Filters>): string {
  const query = new URLSearchParams();
  for (const key of Object.keys(filtersSchema.shape) as (keyof Filters)[]) {
    const value = f[key];
    if (value === undefined || (key === 'orden' && value === 'popular')) continue;
    if (key === 'pagina' && value === 1) continue;
    query.set(key, key.startsWith('dur-') ? duration(Number(value)) : String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : '';
}

type Range = { low: number; high: number } | null;
const down = (value: number, step: number) => Math.floor(value / step) * step;
const up = (value: number, step: number) => Math.ceil(value / step) * step;
// Rounded outward, so the URL stays short: 0.1★, 5 BPM and 10 s.
const outward = (range: Range, step: number, digits = 0) =>
  range
    ? [Number(down(range.low, step).toFixed(digits)), Number(up(range.high, step).toFixed(digits))]
    : [undefined, undefined];

/** "Para mi nivel": the player's comfort ranges and their style's mods, as filters. */
export function levelFilters(profile: {
  comfort: { stars: Range; bpm: Range; length: Range };
  style: 'dt' | 'nomod' | 'mixed';
}): Partial<Filters> {
  const [min, max] = outward(profile.comfort.stars, 0.1, 1);
  const [bpmMin, bpmMax] = outward(profile.comfort.bpm, 5);
  const [durMin, durMax] = outward(profile.comfort.length, 10);
  const mods = { dt: 'dt', nomod: 'nm', mixed: undefined } as const;
  return {
    min,
    max,
    'bpm-min': bpmMin,
    'bpm-max': bpmMax,
    'dur-min': durMin,
    'dur-max': durMax,
    mods: mods[profile.style],
  };
}

/**
 * A set's difficulties, easiest first, each with its mods (easiest first), and the one on view:
 * the asked one, or the one in the most tops.
 */
export function setDifficulties(maps: CatalogMap[], asked: { b?: number; m?: string }) {
  const versions = new Map<number, CatalogMap[]>();
  for (const m of [...maps].sort((a, b) => a.stars - b.stars)) {
    versions.set(m.beatmapId, [...(versions.get(m.beatmapId) ?? []), m]);
  }
  const selected =
    maps.find((m) => m.beatmapId === asked.b && m.mods === (asked.m ?? m.mods)) ??
    [...maps].sort(ORDER.popular)[0];
  return { difficulties: [...versions.values()], selected };
}

/** A map on the player radar's scales: aim and speed share, and BPM and length on their rulers. */
export function mapAxes(m: CatalogMap) {
  const aim = aimShare(m);
  return {
    aim,
    speed: 1 - aim,
    bpm: onScale(m.bpm, SCALES.bpm),
    length: onScale(m.length, SCALES.length),
  };
}
