import { describe, expect, it } from 'vitest';

import { can, ROLES } from '@/config/permissions';

describe('can', () => {
  it('denies what no role was granted', () => {
    for (const role of ROLES) expect(can(role, 'anything:delete')).toBe(false);
  });
});
