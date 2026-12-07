import { describe, expect, it } from 'vitest';

import { localePath, negotiateLocale, splitLocale } from './locales';

describe('locales', () => {
  it('writes Spanish paths without prefix and English ones under /en', () => {
    expect(localePath('es', '/u/AlmeisZ')).toBe('/u/AlmeisZ');
    expect(localePath('en', '/u/AlmeisZ')).toBe('/en/u/AlmeisZ');
    expect(localePath('en', '/')).toBe('/en');
  });

  it('reads the prefix of a path, if it names one of our languages', () => {
    expect(splitLocale('/en/u/AlmeisZ')).toEqual({ prefix: 'en', path: '/u/AlmeisZ' });
    expect(splitLocale('/en')).toEqual({ prefix: 'en', path: '/' });
    expect(splitLocale('/es/u')).toEqual({ prefix: 'es', path: '/u' });
    expect(splitLocale('/u/en')).toEqual({ prefix: null, path: '/u/en' });
    expect(splitLocale('/english')).toEqual({ prefix: null, path: '/english' });
  });

  it("takes the browser's first language we have, by weight, and Spanish otherwise", () => {
    expect(negotiateLocale('en-US,en;q=0.9,es;q=0.8')).toBe('en');
    expect(negotiateLocale('es-CO,es;q=0.9,en;q=0.8')).toBe('es');
    expect(negotiateLocale('de-DE,de;q=0.9,en;q=0.7')).toBe('en');
    expect(negotiateLocale('fr;q=0.5,es;q=0.9')).toBe('es');
    expect(negotiateLocale('pt-BR,pt;q=0.9')).toBe('es');
    expect(negotiateLocale('en;q=0')).toBe('es');
    expect(negotiateLocale(null)).toBe('es');
  });
});
