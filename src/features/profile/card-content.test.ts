import { describe, expect, it } from 'vitest';

import { getDictionary } from '@/lib/i18n/dictionaries';

import { cardContent, cardFileName, imageType, siteAddress } from './card-content';
import { buildProfile, type Play } from './rules';

const play = (mods: string[], pp: number): Play => ({
  pp,
  mods,
  bpm: 130,
  length: 90,
  baseStars: 3.5,
  attributes: { stars: 5, aim: 3, speed: 2 },
});
const PLAYER = {
  username: 'AlmeisZ',
  countryCode: 'CO',
  pp: 3137.4,
  country_rank: 971,
  hit_accuracy: 97.6997,
};

describe('cardContent', () => {
  it('writes the card from the player and their profile', () => {
    const profile = buildProfile([play(['DT', 'HD'], 185), play(['DT'], 150), play([], 120)]);
    const content = cardContent(PLAYER, profile, getDictionary('es'));
    expect(content).toMatchObject({
      username: 'AlmeisZ',
      initial: 'A',
      style: 'Jugador de DT',
      country: 'Colombia',
      aimSpeed: { label: 'Aim / Speed', values: ['60', '40'] },
      texts: { playerCard: 'Carta de jugador', findYourPath: 'Encuentra tu ruta en osu!path' },
    });
    expect(content.stats).toEqual([
      { label: 'Performance', value: '3.137\u00a0pp', tone: 'primary' },
      // eslint-disable-next-line no-restricted-syntax -- a rank, not a hex color
      { label: 'Colombia', value: '#971', tone: 'muted' },
      { label: 'Mejor play', value: '185\u00a0pp', tone: 'highlight' },
    ]);
    expect(content.ranges.map((range) => [range.value, range.star])).toEqual([
      ['5,00 – 5,00', true],
      ['130 – 195', false],
    ]);
    expect(content.chips.map((chip) => chip.label)).toEqual([
      'DT 68\u00a0%',
      'HD 35\u00a0%',
      'Sin mods 32\u00a0%',
    ]);
  });

  it('writes it in English for the English page', () => {
    const profile = buildProfile([play(['DT', 'HD'], 185), play(['DT'], 150), play([], 120)]);
    const content = cardContent(PLAYER, profile, getDictionary('en'));
    expect(content).toMatchObject({ style: 'DT player', country: 'Colombia' });
    expect(content.stats.map((stat) => stat.value)).toEqual([
      '3,137\u00a0pp',
      // eslint-disable-next-line no-restricted-syntax -- a rank, not a hex color
      '#971',
      '185\u00a0pp',
    ]);
    expect(content.chips.map((chip) => chip.label)).toEqual(['DT 68%', 'HD 35%', 'Nomod 32%']);
    expect(content.radar.labels.accuracy).toBe('Accuracy');
  });

  it('shows a dash without a rank or a range', () => {
    // A DT play without attributes, and no other to learn DT's stars from: no range.
    const profile = buildProfile([{ ...play(['DT'], 100), attributes: null }]);
    const content = cardContent({ ...PLAYER, country_rank: null }, profile, getDictionary('es'));
    expect(content.stats[1]?.value).toBe('—');
    expect(content.ranges[0]).toEqual({ label: 'Estrellas con mods', value: '—', star: false });
  });
});

describe('card helpers', () => {
  it('names the file after the player and prints the site without its scheme', () => {
    expect(cardFileName('AlmeisZ')).toBe('osu-path-AlmeisZ.png');
    expect(siteAddress('https://osu-path.app/')).toBe('osu-path.app');
    expect(siteAddress('http://localhost:3000')).toBe('localhost:3000');
  });

  it('tells a PNG and a JPEG by their first bytes, and nothing else', () => {
    expect(imageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]))).toBe('image/png');
    expect(imageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(imageType(new Uint8Array([0x47, 0x49, 0x46, 0x38]))).toBeNull(); // GIF
    expect(imageType(new Uint8Array([]))).toBeNull();
  });
});
