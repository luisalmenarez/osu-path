import { useId } from 'react';

import type { mapAxes } from '@/features/maps/rules';

const C = 150;
const R = 110;
/** Clockwise from the top, like the player's radar: aim on top, speed to the right. */
const AXES = [
  { name: 'aim', accent: 'var(--primary)', x: 150, y: 22, anchor: 'middle' },
  { name: 'speed', accent: 'var(--highlight)', x: 272, y: 155, anchor: 'start' },
  { name: 'length', accent: 'var(--primary)', x: 150, y: 296, anchor: 'middle' },
  { name: 'bpm', accent: 'var(--highlight)', x: 28, y: 155, anchor: 'end' },
] as const;
type Axis = (typeof AXES)[number]['name'];

const point = (index: number, value: number) => {
  const angle = (Math.PI / 2) * index - Math.PI / 2;
  return `${(C + R * value * Math.cos(angle)).toFixed(1)},${(C + R * value * Math.sin(angle)).toFixed(1)}`;
};
const polygon = (values: number[]) => values.map((value, i) => point(i, value)).join(' ');

/**
 * A map on the player radar's scales (src/lib/skill-scales.ts): aim and speed share, effective
 * BPM and length. Four axes, drawn like SkillsRadar: rings, a gradient polygon that grows, glow.
 */
export function MapRadar({
  axes,
  labels,
  values,
  description,
}: {
  axes: ReturnType<typeof mapAxes>;
  labels: Record<Axis, string>;
  /** Each axis's value as written: "61 %", "190", "1:30". */
  values: Record<Axis, string>;
  description: string;
}) {
  const gradient = useId();
  const glow = useId();
  return (
    <svg viewBox='-80 0 460 310' role='img' aria-label={description} className='w-full'>
      <defs>
        <linearGradient id={gradient} x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0' stopColor='var(--primary)' />
          <stop offset='1' stopColor='var(--highlight)' />
        </linearGradient>
        <filter id={glow} x='-30%' y='-30%' width='160%' height='160%'>
          <feGaussianBlur stdDeviation='7' result='b' />
          <feMerge>
            <feMergeNode in='b' />
            <feMergeNode in='SourceGraphic' />
          </feMerge>
        </filter>
      </defs>
      {[1, 2 / 3, 1 / 3].map((ring, index) => (
        <polygon
          key={ring}
          points={polygon(Array(4).fill(ring))}
          fill={index === 0 ? 'var(--muted)' : 'none'}
          stroke='var(--border)'
          strokeWidth='1.5'
        />
      ))}
      <path
        d={`M${C} ${C - R}V${C + R}M${C - R} ${C}H${C + R}`}
        stroke='var(--border)'
        strokeWidth='1.5'
      />
      <g
        className='origin-[150px_150px] animate-grow [transform-box:view-box]'
        filter={`url(#${glow})`}
      >
        <polygon
          points={polygon(AXES.map((axis) => axes[axis.name]))}
          fill={`url(#${gradient})`}
          fillOpacity='.35'
          stroke={`url(#${gradient})`}
          strokeWidth='3'
          strokeLinejoin='round'
        />
        {AXES.map((axis, index) => {
          const [cx, cy] = point(index, axes[axis.name]).split(',');
          return <circle key={axis.name} cx={cx} cy={cy} r='5' fill={axis.accent} />;
        })}
      </g>
      <g fontFamily='var(--font-nunito)' fontWeight='800' fontSize='15' fill='var(--foreground)'>
        {AXES.map((axis) => (
          <text key={axis.name} x={axis.x} y={axis.y} textAnchor={axis.anchor}>
            {labels[axis.name]} <tspan fill={axis.accent}>{values[axis.name]}</tspan>
          </text>
        ))}
      </g>
    </svg>
  );
}
