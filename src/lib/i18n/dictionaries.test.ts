import { describe, expect, it } from 'vitest';

import { en } from './dictionaries/en';
import { es } from './dictionaries/es';

/** Every key path of a dictionary, with what kind of value it holds. */
function shape(value: unknown, path = ''): string[] {
  if (Array.isArray(value)) {
    return [`${path}[${value.length}]`, ...value.flatMap((item, i) => shape(item, `${path}.${i}`))];
  }
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, item]) =>
      shape(item, path ? `${path}.${key}` : key),
    );
  }
  return [`${path}:${typeof value}`];
}

describe('dictionaries', () => {
  it('have the same keys in Spanish and English, each a text or a function in both', () => {
    expect(shape(en)).toEqual(shape(es));
  });

  it('leave no text empty', () => {
    const texts = (dictionary: unknown) =>
      JSON.stringify(dictionary, (_key, value: unknown) =>
        typeof value === 'function' ? 'fn' : value,
      );
    expect(texts(es)).not.toContain('""');
    expect(texts(en)).not.toContain('""');
  });
});
