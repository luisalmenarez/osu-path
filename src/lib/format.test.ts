import { describe, expect, it } from 'vitest';

import { duration, formatFor } from './format';

const es = formatFor('es');
const en = formatFor('en');

describe('duration', () => {
  it('rounds to the second before splitting minutes and seconds', () => {
    expect([0, 59.4, 59.6, 65, 130.2].map(duration)).toEqual([
      '0:00',
      '0:59',
      '1:00',
      '1:05',
      '2:10',
    ]);
  });
});

describe('formatFor', () => {
  it('writes numbers as each language does, with a no-break space before the unit', () => {
    expect([es.pp(3137), en.pp(3137)]).toEqual(['3.137\u00a0pp', '3,137\u00a0pp']);
    expect([es.percent(97.7, 2), en.percent(97.7, 2)]).toEqual(['97,70\u00a0%', '97.70%']);
    expect([es.bpm(193), en.bpm(193)]).toEqual(['193\u00a0BPM', '193\u00a0BPM']);
    expect([es.stars(4.78), en.stars(4.78)]).toEqual(['4,78★', '4.78★']);
    expect([es.starsRange(4.8, 5.3), en.starsRange(4.8, 5.3)]).toEqual([
      '4,80–5,30★',
      '4.80–5.30★',
    ]);
    expect([es.decimal(5.091), en.integer(290872)]).toEqual(['5,09', '290,872']);
    expect([
      es.megabytes(4_480_000),
      en.megabytes(45_200_000),
      es.megabytes(1_234_000_000),
    ]).toEqual(['4,5\u00a0MB', '45\u00a0MB', '1.234\u00a0MB']);
  });

  it('writes a change with its sign, and zero without one', () => {
    expect([es.signed(1250), en.signed(-3.46, 1), es.signed(0), es.signed(-0.04, 1)]).toEqual([
      '+1.250',
      '−3.5',
      '0',
      '0,0',
    ]);
    expect([es.ppChange(12.34), en.ppChange(-2)]).toEqual(['+12,3\u00a0pp', '−2.0\u00a0pp']);
  });

  it('writes a calendar day short, whatever the zone', () => {
    expect([es.day('2026-12-08'), en.day('2026-12-08')]).toEqual(['8 de dic', 'Dec 8']);
  });

  it('writes a rank with its sign, or a dash without one', () => {
    expect([es.rank(290872), en.rank(290872), es.rank(null)]).toEqual([
      '#290.872',
      '#290,872',
      '—',
    ]);
  });

  it('names the country in the language, or keeps the code', () => {
    expect([es.country('CO'), en.country('CO'), es.country('DE')]).toEqual([
      'Colombia',
      'Colombia',
      'Alemania',
    ]);
    expect(en.country('DE')).toBe('Germany');
    expect(es.country('not a code')).toBe('not a code');
  });

  it('shows shares whole, or all with one decimal when two round to the same whole', () => {
    expect(es.shares([0.41, 0.39])).toEqual(['41\u00a0%', '39\u00a0%']);
    expect(es.shares([0.394, 0.39])).toEqual(['39,4\u00a0%', '39,0\u00a0%']);
    expect(en.shares([0.376, 0.45, 0.379])).toEqual(['37.6%', '45.0%', '37.9%']);
  });
});

describe('ago', () => {
  const now = Date.parse('2026-12-07T12:00:00Z');
  it('says how long ago, in the largest unit that fits, in each language', () => {
    expect(es.ago('2026-09-05T12:00:00Z', now)).toBe('hace 3 meses');
    expect(en.ago('2026-09-05T12:00:00Z', now)).toBe('3 months ago');
    expect(es.ago('2025-10-25T00:09:02Z', now)).toBe('el año pasado');
    expect(en.ago('2026-12-05T12:00:00Z', now)).toBe('2 days ago');
    expect(en.ago('2026-12-07T11:59:50Z', now)).toBe('this minute');
  });
});
