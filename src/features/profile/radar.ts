/*
 * The skills radar's drawing, shared by the page (components/SkillsRadar.tsx) and the card image
 * (components/card/): five axes clockwise from the top, in a 300 × 300 box around (150, 150), and
 * their labels in the viewBox's coordinates.
 */
import type { Format } from '@/lib/format';

import type { radarAxes } from './rules';

export type RadarAxes = ReturnType<typeof radarAxes>;

export const RADAR = {
  center: 150,
  radius: 110,
  /** With room for the labels on the sides and below. */
  viewBox: { x: -70, y: 0, width: 430, height: 280 },
  /** The outer ring, then the inner ones. */
  rings: [1, 2 / 3, 1 / 3],
} as const;

/** Clockwise from the top, with the accent of its dot and label. */
export const RADAR_AXES = [
  { name: 'aim', accent: 'primary', x: 150, y: 24, anchor: 'middle' },
  { name: 'speed', accent: 'highlight', x: 262, y: 112, anchor: 'start' },
  { name: 'accuracy', accent: 'highlight', x: 220, y: 262, anchor: 'start' },
  { name: 'bpm', accent: 'primary', x: 80, y: 262, anchor: 'end' },
  { name: 'stamina', accent: 'primary', x: 38, y: 112, anchor: 'end' },
] as const;

export type RadarAxisName = (typeof RADAR_AXES)[number]['name'];

/** The point at `value` (0 to 1) of the axis `index`. */
export function radarPoint(index: number, value: number): [number, number] {
  const angle = ((-90 + 72 * index) * Math.PI) / 180;
  return [
    RADAR.center + RADAR.radius * value * Math.cos(angle),
    RADAR.center + RADAR.radius * value * Math.sin(angle),
  ];
}

/** A polygon's `points`, one value per axis. */
export const radarPolygon = (values: readonly number[]) =>
  values
    .map((value, index) =>
      radarPoint(index, value)
        .map((n) => n.toFixed(1))
        .join(','),
    )
    .join(' ');

/** The five spokes from the center, as a path. */
export const radarSpokes = () =>
  RADAR_AXES.map((_, index) => {
    const [x, y] = radarPoint(index, 1);
    return `M${RADAR.center} ${RADAR.center}L${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join('');

/** Each axis's value as the label shows it, in the page's language: "61 %", "97,7 %", "193", "0:51". */
export function radarValues(
  axes: RadarAxes,
  accuracy: number,
  f: Format,
): Record<RadarAxisName, string> {
  return {
    aim: f.percent(axes.aim * 100),
    speed: f.percent(axes.speed * 100),
    accuracy: f.percent(accuracy, 1),
    bpm: axes.bpmValue === null ? '—' : f.integer(axes.bpmValue),
    stamina: axes.lengthValue === null ? '—' : f.duration(axes.lengthValue),
  };
}
