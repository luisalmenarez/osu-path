import { describe, expect, it } from 'vitest';

import { chartOf, niceStep } from './chart';

describe('niceStep', () => {
  it('rounds to 1, 2 or 5 times a power of ten', () => {
    expect(niceStep(30)).toBe(10);
    expect(niceStep(17_000)).toBe(10_000);
    expect(niceStep(4.5)).toBe(2);
  });
});

describe('chartOf', () => {
  const points = [
    { day: '2026-12-01', value: 3000 },
    { day: '2026-12-05', value: 3040 },
    { day: '2026-12-08', value: 3060 },
  ];

  it('places the days by date and the higher pp on top', () => {
    const chart = chartOf(points, {
      from: '2026-12-01',
      to: '2026-12-11',
      invert: false,
      goal: null,
    });
    expect(chart.points.map((p) => p.x)).toEqual([0, 40, 70]);
    expect(chart.points[2]!.y).toBeLessThan(chart.points[0]!.y);
    expect(chart.ticks.map((t) => t.value)).toEqual([3000, 3020, 3040, 3060]);
    expect(chart.line.startsWith('M0 ')).toBe(true);
  });

  it('puts the better (lower) rank on top and widens the scale to the goal', () => {
    const ranks = [
      { day: '2026-12-01', value: 980 },
      { day: '2026-12-08', value: 969 },
    ];
    const chart = chartOf(ranks, { from: '2026-12-01', to: '2026-12-08', invert: true, goal: 900 });
    expect(chart.points[1]!.y).toBeLessThan(chart.points[0]!.y);
    expect(chart.goal!.y).toBeLessThanOrEqual(chart.points[1]!.y);
    expect(chart.goal!.y).toBeGreaterThanOrEqual(0);
    expect(chart.ticks.every((t) => Number.isInteger(t.value))).toBe(true);
  });

  it('draws a single day at today, with a scale around it and no area', () => {
    const chart = chartOf([{ day: '2026-12-08', value: 3142 }], {
      from: '2026-12-08',
      to: '2026-12-08',
      invert: false,
      goal: null,
    });
    expect(chart.points[0]).toMatchObject({ x: 100 });
    expect(chart.points[0]!.y).toBeGreaterThan(0);
    expect(chart.points[0]!.y).toBeLessThan(100);
    expect(chart.area).toBe('');
  });
});
