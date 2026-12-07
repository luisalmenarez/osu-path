import { describe, expect, it } from 'vitest';

import { duration } from './format';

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
