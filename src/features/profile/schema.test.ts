import { describe, expect, it } from 'vitest';

import { playerParamSchema } from './schema';

describe('playerParamSchema', () => {
  it('decodes the URL segment once, and refuses a malformed or empty one', () => {
    expect(playerParamSchema.parse('-%20ice%20-')).toBe('- ice -');
    expect(playerParamSchema.parse('100%25')).toBe('100%');
    expect(playerParamSchema.safeParse('%').success).toBe(false);
    expect(playerParamSchema.safeParse('%20').success).toBe(false);
  });
});
