import { describe, expect, it } from 'vitest';

import { formatFor } from '@/lib/format';

import { RADAR_AXES, radarPoint, radarPolygon, radarValues } from './radar';

const AXES = {
  aim: 0.61,
  speed: 0.39,
  accuracy: 0.77,
  bpm: 0.5,
  stamina: 0.3,
  bpmValue: 193,
  lengthValue: 51,
};

describe('radar', () => {
  it('puts the axes clockwise from the top, 110 from the center at full value', () => {
    expect(radarPoint(0, 1)).toEqual([150, 40]);
    expect(radarPoint(0, 0)).toEqual([150, 150]);
    const [x, y] = radarPoint(1, 1);
    expect([x.toFixed(1), y.toFixed(1)]).toEqual(['254.6', '116.0']);
    expect(radarPolygon([1, 1, 1, 1, 1])).toBe(
      '150.0,40.0 254.6,116.0 214.7,239.0 85.3,239.0 45.4,116.0',
    );
  });

  it('labels each axis as the page and the card show it', () => {
    expect(RADAR_AXES.map((axis) => axis.name)).toEqual([
      'aim',
      'speed',
      'accuracy',
      'bpm',
      'stamina',
    ]);
    expect(radarValues(AXES, 97.6997, formatFor('es'))).toEqual({
      aim: '61\u00a0%',
      speed: '39\u00a0%',
      accuracy: '97,7\u00a0%',
      bpm: '193',
      stamina: '0:51',
    });
    expect(radarValues(AXES, 97.6997, formatFor('en'))).toMatchObject({
      aim: '61%',
      accuracy: '97.7%',
    });
    expect(
      radarValues({ ...AXES, bpmValue: null, lengthValue: null }, 97, formatFor('es')),
    ).toMatchObject({ bpm: '—', stamina: '—' });
  });
});
