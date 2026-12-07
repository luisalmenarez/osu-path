import { describe, expect, it } from 'vitest';

import { playerParamSchema, playerQuerySchema } from './schema';

describe('playerParamSchema', () => {
  it('decodes the URL segment once, and refuses a malformed or empty one', () => {
    expect(playerParamSchema.parse('-%20ice%20-')).toBe('- ice -');
    expect(playerParamSchema.parse('100%25')).toBe('100%');
    expect(playerParamSchema.safeParse('%').success).toBe(false);
    expect(playerParamSchema.safeParse('%20').success).toBe(false);
  });
});

describe('playerQuerySchema', () => {
  it('takes a username, an ID or the link to a profile', () => {
    expect(playerQuerySchema.parse('  AlmeisZ ')).toBe('AlmeisZ');
    expect(playerQuerySchema.parse('https://osu.ppy.sh/users/33426458')).toBe('33426458');
    expect(playerQuerySchema.parse('osu.ppy.sh/users/AlmeisZ/osu')).toBe('AlmeisZ');
    expect(playerQuerySchema.parse('https://osu.ppy.sh/u/-%20ice%20-')).toBe('- ice -');
    expect(playerQuerySchema.safeParse('https://osu.ppy.sh/users/').success).toBe(false);
  });
});
