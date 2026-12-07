import { describe, expect, it } from 'vitest';

import {
  type CatalogMap,
  exploreMaps,
  filtersQuery,
  levelFilters,
  mapAxes,
  matches,
  PAGE_SIZE,
  setDifficulties,
} from './rules';
import { type Filters, parseFilters, selectionSchema } from './schema';

const map = (extra: Partial<CatalogMap>): CatalogMap => ({
  beatmapId: 1,
  mods: '',
  setId: 10,
  version: 'Insane',
  title: 'Song',
  artist: 'Artist',
  creator: 'Mapper',
  stars: 5,
  aim: 2.5,
  speed: 1.5,
  bpm: 180,
  length: 90,
  tops: 0,
  pp: null,
  ...extra,
});
const none = parseFilters({});
const only = (extra: Partial<Filters>): Filters => ({ ...none, ...extra });

describe('filters in the URL', () => {
  it('reads ranges, mods, skill, order and page, and drops what does not parse', () => {
    expect(
      parseFilters({
        min: '4.5',
        max: ['5.5', '9'],
        'bpm-min': '',
        'dur-min': '1:30',
        'dur-max': '200',
        mods: 'dt',
        habilidad: 'tapping',
        orden: 'pp',
        pagina: '2',
      }),
    ).toEqual({
      min: 4.5,
      max: 5.5,
      'bpm-min': undefined,
      'bpm-max': undefined,
      'dur-min': 90,
      'dur-max': 200,
      mods: 'dt',
      habilidad: undefined,
      orden: 'pp',
      pagina: 2,
    });
    expect(parseFilters({ min: '-1', orden: 'x', pagina: '0' })).toMatchObject({
      min: undefined,
      orden: 'popular',
      pagina: 1,
    });
  });

  it('writes them back without the defaults, durations as m:ss', () => {
    expect(filtersQuery(only({ min: 4.5, 'dur-max': 95, mods: 'nm', orden: 'stars' }))).toBe(
      '?min=4.5&dur-max=1%3A35&mods=nm&orden=stars',
    );
    expect(filtersQuery(none)).toBe('');
    expect(parseFilters(Object.fromEntries(new URLSearchParams('dur-max=1%3A35')))).toMatchObject({
      'dur-max': 95,
    });
  });

  it('reads the difficulty a set opens on', () => {
    expect(selectionSchema.parse({ b: '123', m: 'NM' })).toEqual({ b: 123, m: '' });
    expect(selectionSchema.parse({ b: 'x', m: 'DTHD' })).toEqual({ b: undefined, m: 'DTHD' });
    expect(selectionSchema.parse({ m: 'dt; drop' })).toEqual({ b: undefined, m: undefined });
  });
});

describe('matching a map', () => {
  it('keeps it inside every range, edges included', () => {
    const m = map({ stars: 5, bpm: 180, length: 90 });
    expect(matches(m, only({ min: 5, max: 5, 'bpm-min': 180, 'dur-max': 90 }))).toBe(true);
    expect(matches(m, only({ min: 5.01 }))).toBe(false);
    expect(matches(m, only({ 'bpm-max': 179 }))).toBe(false);
    expect(matches(m, only({ 'dur-min': 91 }))).toBe(false);
  });

  it('filters by mods', () => {
    expect(matches(map({ mods: '' }), only({ mods: 'nm' }))).toBe(true);
    expect(matches(map({ mods: 'HD' }), only({ mods: 'nm' }))).toBe(false);
    expect(matches(map({ mods: 'DTHD' }), only({ mods: 'dt' }))).toBe(true);
    expect(matches(map({ mods: 'HDHR' }), only({ mods: 'hr' }))).toBe(true);
    expect(matches(map({ mods: 'DT' }), only({ mods: 'hd' }))).toBe(false);
  });

  it('filters by skill: aim and speed past the quartiles, long from two minutes', () => {
    const aimy = map({ aim: 2.7, speed: 1.3 }); // 67.5 % aim
    const speedy = map({ aim: 2.2, speed: 1.8 }); // 55 % aim
    expect([aimy, speedy].map((m) => matches(m, only({ habilidad: 'aim' })))).toEqual([
      true,
      false,
    ]);
    expect([aimy, speedy].map((m) => matches(m, only({ habilidad: 'speed' })))).toEqual([
      false,
      true,
    ]);
    expect(matches(map({ length: 120 }), only({ habilidad: 'long' }))).toBe(true);
    expect(matches(map({ length: 119 }), only({ habilidad: 'long' }))).toBe(false);
  });
});

describe('exploring', () => {
  const maps = [
    map({ beatmapId: 1, setId: 1, tops: 2, pp: 150, stars: 4 }),
    map({ beatmapId: 2, setId: 2, tops: 5, pp: 120, stars: 6 }),
    map({ beatmapId: 3, setId: 3, tops: 0, pp: null, stars: 7 }),
    map({ beatmapId: 4, setId: 2, mods: 'DT', tops: 1, pp: 300, stars: 8 }),
  ];
  const ids = (f: Filters) => exploreMaps(maps, f).maps.map((m) => m.beatmapId);

  it('orders by tops, stars or pp, one map per set', () => {
    expect(ids(only({ orden: 'popular' }))).toEqual([2, 1, 3]);
    expect(ids(only({ orden: 'stars' }))).toEqual([4, 3, 1]);
    expect(ids(only({ orden: 'pp' }))).toEqual([4, 1, 3]);
  });

  it('counts every set found and shows a page at a time', () => {
    const many = Array.from({ length: PAGE_SIZE + 3 }, (_, i) => map({ beatmapId: i, setId: i }));
    expect(exploreMaps(many, none)).toMatchObject({ total: PAGE_SIZE + 3 });
    expect(exploreMaps(many, none).maps).toHaveLength(PAGE_SIZE);
    expect(exploreMaps(many, only({ pagina: 2 })).maps).toHaveLength(PAGE_SIZE + 3);
    expect(exploreMaps([], none)).toEqual({ total: 0, maps: [] });
  });
});

describe('for my level', () => {
  it('turns the comfort ranges into filters, rounded outward, with the style mods', () => {
    const profile = {
      comfort: {
        stars: { low: 4.83, high: 5.31 },
        bpm: { low: 183, high: 226 },
        length: { low: 41, high: 88 },
      },
      style: 'dt' as const,
    };
    expect(levelFilters(profile)).toEqual({
      min: 4.8,
      max: 5.4,
      'bpm-min': 180,
      'bpm-max': 230,
      'dur-min': 40,
      'dur-max': 90,
      mods: 'dt',
    });
    const empty = { stars: null, bpm: null, length: null };
    expect(levelFilters({ comfort: empty, style: 'mixed' })).toEqual({
      min: undefined,
      max: undefined,
      'bpm-min': undefined,
      'bpm-max': undefined,
      'dur-min': undefined,
      'dur-max': undefined,
      mods: undefined,
    });
  });
});

describe("a set's page", () => {
  const set = [
    map({ beatmapId: 1, mods: 'DT', stars: 6, tops: 1 }),
    map({ beatmapId: 1, mods: '', stars: 4.5, tops: 3 }),
    map({ beatmapId: 2, mods: '', stars: 3.8, tops: 0 }),
  ];

  it('lists its difficulties easiest first and opens the asked one or the most played', () => {
    const { difficulties, selected } = setDifficulties(set, {});
    expect(difficulties.map((d) => d.map((m) => `${m.beatmapId}${m.mods}`))).toEqual([
      ['2'],
      ['1', '1DT'],
    ]);
    expect(selected).toMatchObject({ beatmapId: 1, mods: '' });
    expect(setDifficulties(set, { b: 1, m: 'DT' }).selected).toMatchObject({ mods: 'DT' });
    expect(setDifficulties(set, { b: 2 }).selected).toMatchObject({ beatmapId: 2 });
    expect(setDifficulties(set, { b: 9 }).selected).toMatchObject({ beatmapId: 1, mods: '' });
  });

  it('puts the map on the radar scales of the player', () => {
    expect(mapAxes(map({ aim: 3, speed: 1, bpm: 190, length: 270 }))).toEqual({
      aim: 0.75,
      speed: 0.25,
      bpm: 0.5,
      length: 1,
    });
  });
});
