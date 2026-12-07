import { describe, expect, it } from 'vitest';

import { decodeMe, encodeMe } from './rules';

describe('the "mi perfil" cookie', () => {
  it('keeps the ID and the name, and reads them back', () => {
    const me = { id: 14_270_548, name: 'AlmeisZ' };
    expect(encodeMe(me)).toBe('14270548:AlmeisZ');
    expect(decodeMe(encodeMe(me))).toEqual(me);
    expect(decodeMe('2:- ice -')).toEqual({ id: 2, name: '- ice -' });
  });

  it('is nobody when the cookie is missing or broken', () => {
    for (const value of [
      undefined,
      '',
      'AlmeisZ',
      ':AlmeisZ',
      '0:AlmeisZ',
      'x:AlmeisZ',
      '3:',
      '3:   ',
    ])
      expect(decodeMe(value)).toBeNull();
    expect(decodeMe(`3:${'a'.repeat(33)}`)).toBeNull();
  });
});
