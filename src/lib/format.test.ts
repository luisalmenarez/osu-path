import { describe, expect, it } from 'vitest';

import {
  countryName,
  decimal,
  duration,
  formatBpm,
  formatPercent,
  formatPp,
  formatRank,
  formatStars,
  sharePercents,
  sharesText,
} from './format';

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

describe('units', () => {
  it('joins the number and its unit with a no-break space, so a line never splits them', () => {
    expect(formatPercent(39)).toBe('39\u00a0%');
    expect(formatPercent(97.7, decimal)).toBe('97,70\u00a0%');
    expect(formatPp(3137)).toBe('3.137\u00a0pp');
    expect(formatBpm(193)).toBe('193\u00a0BPM');
    expect(formatStars(4.78)).toBe('4,78★');
  });
});

describe('ranks and countries', () => {
  it('writes a rank with its sign, or a dash without one', () => {
    // eslint-disable-next-line no-restricted-syntax -- ranks, not hex colors
    expect([971, 290872, null, undefined].map(formatRank)).toEqual(['#971', '#290.872', '—', '—']);
  });

  it('names the country in es-CO, or keeps the code', () => {
    expect(countryName('CO')).toBe('Colombia');
    expect(countryName('not a code')).toBe('not a code');
  });
});

describe('sharePercents', () => {
  it('shows one decimal only when the two shares round to the same whole', () => {
    expect(sharePercents(0.41, 0.39)).toEqual(['41\u00a0%', '39\u00a0%']);
    expect(sharePercents(0.394, 0.39)).toEqual(['39,4\u00a0%', '39,0\u00a0%']);
  });
});

describe('sharesText', () => {
  it('uses one decimal for all when any two round to the same whole', () => {
    expect(sharesText([0.35, 0.45, 0.379])).toEqual(['35\u00a0%', '45\u00a0%', '38\u00a0%']);
    expect(sharesText([0.376, 0.45, 0.379])).toEqual(['37,6\u00a0%', '45,0\u00a0%', '37,9\u00a0%']);
  });
});
