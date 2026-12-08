import { localDaysBetween } from '@/lib/dates';

/*
 * The geometry of a progress chart, in percent of the plot (0 to 100, y from the top), so the SVG
 * stretches to any width and the labels sit in HTML over it. Days go by date, not by index: a gap
 * in the history is a gap on the axis.
 */

export type Point = { day: string; value: number };

/** A round step for about `count` gridlines over `span`: 1, 2 or 5 times a power of ten. */
export function niceStep(span: number, count = 3): number {
  const raw = span / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((m) => m * power).find((step) => step >= raw)!;
}

/**
 * Where each point, gridline and the goal go between the days `from` and `to`. `invert` puts the
 * lower values on top (a rank: #1 is the best); the goal widens the scale so its line shows.
 */
export function chartOf(
  points: readonly Point[],
  { from, to, invert, goal }: { from: string; to: string; invert: boolean; goal: number | null },
) {
  const values = [...points.map((p) => p.value), ...(goal === null ? [] : [goal])];
  let low = Math.min(...values);
  let high = Math.max(...values);
  if (low === high) {
    const pad = Math.max(1, Math.abs(low) * 0.005);
    [low, high] = [low - pad, high + pad];
  }
  // Ranks are whole: never a gridline between two of them.
  const step = Math.max(niceStep(high - low), invert ? 1 : 0);
  const bottom = Math.floor(low / step) * step;
  const top = Math.ceil(high / step) * step;
  const y = (value: number) => ((invert ? value - bottom : top - value) / (top - bottom)) * 100;
  const span = localDaysBetween(from, to);
  const x = (day: string) => (span > 0 ? (localDaysBetween(from, day) / span) * 100 : 100);

  const placed = points.map((p) => ({ ...p, x: x(p.day), y: y(p.value) }));
  const ticks: { value: number; y: number }[] = [];
  for (let value = bottom; value <= top + step / 2; value += step) {
    if (!invert || value >= 1) ticks.push({ value, y: y(value) });
  }
  const line = placed.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
  const area = placed.length > 1 ? `${line} L${placed.at(-1)!.x} 100 L${placed[0]!.x} 100 Z` : '';
  return {
    points: placed,
    ticks,
    goal: goal === null ? null : { value: goal, y: y(goal) },
    line,
    area,
  };
}
