/*
 * The skills radar's drawing, shared by the page (components/SkillsRadar.tsx) and the card image
 * (components/card/): five axes clockwise from the top, in a 300 × 300 box around (150, 150), and
 * their labels in the viewBox's coordinates.
 */
import { duration, formatPercent, integer } from '@/lib/format';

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
  { name: 'aim', label: 'Aim', accent: 'primary', x: 150, y: 24, anchor: 'middle' },
  { name: 'speed', label: 'Speed', accent: 'highlight', x: 262, y: 112, anchor: 'start' },
  { name: 'accuracy', label: 'Precisión', accent: 'highlight', x: 220, y: 262, anchor: 'start' },
  { name: 'bpm', label: 'BPM', accent: 'primary', x: 80, y: 262, anchor: 'end' },
  { name: 'stamina', label: 'Stamina', accent: 'primary', x: 38, y: 112, anchor: 'end' },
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

const oneDecimal = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });

/** Each axis's value as the label shows it: "61 %", "97,7 %", "193", "0:51". */
export function radarValues(axes: RadarAxes, accuracy: number): Record<RadarAxisName, string> {
  return {
    aim: formatPercent(axes.aim * 100),
    speed: formatPercent(axes.speed * 100),
    accuracy: formatPercent(accuracy, oneDecimal),
    bpm: axes.bpmValue === null ? '—' : integer.format(axes.bpmValue),
    stamina: axes.lengthValue === null ? '—' : duration(axes.lengthValue),
  };
}

/** The radar read out, for its accessible name. */
export function radarDescription(axes: RadarAxes, accuracy: number): string {
  const v = radarValues(axes, accuracy);
  return `Radar: aim ${v.aim}, speed ${v.speed}, precisión ${v.accuracy}, BPM ${v.bpm}, stamina con mapas de ${v.stamina}`;
}
