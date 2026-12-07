import { describe, expect, it } from 'vitest';

import { decimal, duration, formatBpm, formatPercent, formatPp, formatStars } from './format';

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
    expect(formatPercent(39)).toBe('39 %');
    expect(formatPercent(97.7, decimal)).toBe('97,70 %');
    expect(formatPp(3137)).toBe('3.137 pp');
    expect(formatBpm(193)).toBe('193 BPM');
    expect(formatStars(4.78)).toBe('4,78★');
  });
});
