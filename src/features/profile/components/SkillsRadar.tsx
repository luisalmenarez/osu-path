import { useId } from 'react';

import {
  RADAR,
  RADAR_AXES,
  type RadarAxes,
  radarPoint,
  radarPolygon,
  radarSpokes,
  radarValues,
} from '@/features/profile/radar';
import type { Messages } from '@/lib/i18n/dictionaries';

const ACCENTS = { primary: 'var(--primary)', highlight: 'var(--highlight)' } as const;
const { x, y, width, height } = RADAR.viewBox;

/**
 * The five skills as a radar drawn by hand (docs/design/mockups/jugador.html), on the scales of
 * the range cards. The gradient and the glow filter get ids unique to this instance.
 */
export function SkillsRadar({
  axes,
  accuracy,
  messages: { t, f },
  compact = false,
}: {
  axes: RadarAxes;
  accuracy: number;
  messages: Pick<Messages, 't' | 'f'>;
  /** The small radar of the home's preview: no labels and no glow, like the mockup. */
  compact?: boolean;
}) {
  const gradient = useId();
  const glow = useId();
  const values = radarValues(axes, accuracy, f);

  return (
    <svg
      viewBox={compact ? '40 30 220 220' : `${x} ${y} ${width} ${height}`}
      role='img'
      aria-label={t.radar.description(values)}
      className={compact ? 'w-[150px] self-center' : 'w-full'}
    >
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
      {RADAR.rings.map((ring, index) => (
        <polygon
          key={ring}
          points={radarPolygon(Array(5).fill(ring))}
          fill={index === 0 ? 'var(--muted)' : 'none'}
          stroke='var(--border)'
          strokeWidth='1.5'
        />
      ))}
      <path d={radarSpokes()} stroke='var(--border)' strokeWidth='1.5' />
      <g
        // The preview sits in a 3D-transformed card, where the grow animation stays at its first frame.
        className={
          compact ? undefined : 'origin-[150px_150px] animate-grow [transform-box:view-box]'
        }
        filter={compact ? undefined : `url(#${glow})`}
      >
        <polygon
          points={radarPolygon(RADAR_AXES.map((axis) => axes[axis.name]))}
          fill={`url(#${gradient})`}
          fillOpacity='.35'
          stroke={`url(#${gradient})`}
          strokeWidth='3'
          strokeLinejoin='round'
        />
        {RADAR_AXES.map((axis, index) => {
          const [cx, cy] = radarPoint(index, axes[axis.name]);
          return (
            <circle
              key={axis.name}
              cx={cx.toFixed(1)}
              cy={cy.toFixed(1)}
              r='5'
              fill={ACCENTS[axis.accent]}
            />
          );
        })}
      </g>
      {compact ? null : (
        <g fontFamily='var(--font-nunito)' fontWeight='800' fontSize='15' fill='var(--foreground)'>
          {RADAR_AXES.map((axis) => (
            <text key={axis.name} x={axis.x} y={axis.y} textAnchor={axis.anchor}>
              {t.radar.axes[axis.name]}{' '}
              <tspan fill={ACCENTS[axis.accent]}>{values[axis.name]}</tspan>
            </text>
          ))}
        </g>
      )}
    </svg>
  );
}
