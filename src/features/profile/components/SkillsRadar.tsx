import { useId } from 'react';

import type { radarAxes } from '@/features/profile/rules';
import { duration, formatPercent, integer } from '@/lib/format';

const oneDecimal = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });

type Axes = ReturnType<typeof radarAxes>;

const CENTER = 150;
const RADIUS = 110;
const RINGS = [1, 2 / 3, 1 / 3];
/** Clockwise from the top, with the accent of its dot. */
const AXES = [
  ['aim', 'var(--primary)'],
  ['speed', 'var(--highlight)'],
  ['accuracy', 'var(--highlight)'],
  ['bpm', 'var(--primary)'],
  ['stamina', 'var(--primary)'],
] as const;

/** The point at `value` (0 to 1) of the axis `index`, clockwise from the top. */
function point(index: number, value: number) {
  const angle = ((-90 + 72 * index) * Math.PI) / 180;
  const x = CENTER + RADIUS * value * Math.cos(angle);
  const y = CENTER + RADIUS * value * Math.sin(angle);
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}
const polygon = (values: number[]) => values.map((value, index) => point(index, value)).join(' ');

/**
 * The five skills as a radar drawn by hand (docs/design/mockups/jugador.html), on the scales of
 * the range cards. The gradient and the glow filter get ids unique to this instance.
 */
export function SkillsRadar({
  axes,
  accuracy,
  compact = false,
}: {
  axes: Axes;
  accuracy: number;
  /** The small radar of the home's preview: no labels and no glow, like the mockup. */
  compact?: boolean;
}) {
  const gradient = useId();
  const glow = useId();
  const values = AXES.map(([name]) => axes[name]);
  const labels = {
    aim: formatPercent(axes.aim * 100),
    speed: formatPercent(axes.speed * 100),
    accuracy: formatPercent(accuracy, oneDecimal),
    bpm: axes.bpmValue === null ? '—' : integer.format(axes.bpmValue),
    stamina: axes.lengthValue === null ? '—' : duration(axes.lengthValue),
  };
  const label = `Radar: aim ${labels.aim}, speed ${labels.speed}, precisión ${labels.accuracy}, BPM ${labels.bpm}, stamina con mapas de ${labels.stamina}`;

  return (
    <svg
      viewBox={compact ? '40 30 220 220' : '-70 0 430 280'}
      role='img'
      aria-label={label}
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
      {RINGS.map((ring, index) => (
        <polygon
          key={ring}
          points={polygon(Array(5).fill(ring))}
          fill={index === 0 ? 'var(--muted)' : 'none'}
          stroke='var(--border)'
          strokeWidth='1.5'
        />
      ))}
      <path
        d={[0, 1, 2, 3, 4].map((index) => `M${CENTER} ${CENTER}L${point(index, 1)}`).join('')}
        stroke='var(--border)'
        strokeWidth='1.5'
      />
      <g
        // The preview sits in a 3D-transformed card, where the grow animation stays at its first frame.
        className={
          compact ? undefined : 'origin-[150px_150px] animate-grow [transform-box:view-box]'
        }
        filter={compact ? undefined : `url(#${glow})`}
      >
        <polygon
          points={polygon(values)}
          fill={`url(#${gradient})`}
          fillOpacity='.35'
          stroke={`url(#${gradient})`}
          strokeWidth='3'
          strokeLinejoin='round'
        />
        {AXES.map(([name, color], index) => {
          const [cx, cy] = point(index, axes[name]).split(',');
          return <circle key={name} cx={cx} cy={cy} r='5' fill={color} />;
        })}
      </g>
      {compact ? null : (
        <g fontFamily='var(--font-nunito)' fontWeight='800' fontSize='15' fill='var(--foreground)'>
          <text x='150' y='24' textAnchor='middle'>
            Aim <tspan fill='var(--primary)'>{labels.aim}</tspan>
          </text>
          <text x='262' y='112'>
            Speed <tspan fill='var(--highlight)'>{labels.speed}</tspan>
          </text>
          <text x='220' y='262'>
            Precisión <tspan fill='var(--highlight)'>{labels.accuracy}</tspan>
          </text>
          <text x='80' y='262' textAnchor='end'>
            BPM <tspan fill='var(--primary)'>{labels.bpm}</tspan>
          </text>
          <text x='38' y='112' textAnchor='end'>
            Stamina <tspan fill='var(--primary)'>{labels.stamina}</tspan>
          </text>
        </g>
      )}
    </svg>
  );
}
