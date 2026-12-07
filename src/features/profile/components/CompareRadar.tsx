import {
  RADAR,
  RADAR_AXES,
  type RadarAxes,
  radarPoint,
  radarPolygon,
  radarSpokes,
} from '@/features/profile/radar';

const TONES = { first: 'var(--primary)', second: 'var(--highlight)' } as const;
const { x, y, width, height } = RADAR.viewBox;

/**
 * Two players on the skills radar, one polygon each (pink the first, cyan the second), on the same
 * rings and scales as the profile's (SkillsRadar). The labels only name the axes: the values are
 * in the gaps next to it, and in `label` for screen readers.
 */
export function CompareRadar({
  first,
  second,
  axisNames,
  label,
}: {
  first: RadarAxes;
  second: RadarAxes;
  axisNames: Record<(typeof RADAR_AXES)[number]['name'], string>;
  label: string;
}) {
  return (
    <svg viewBox={`${x} ${y} ${width} ${height}`} role='img' aria-label={label} className='w-full'>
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
      {(['second', 'first'] as const).map((side, order) => {
        const axes = side === 'first' ? first : second;
        return (
          <g
            key={side}
            className='origin-[150px_150px] animate-grow [transform-box:view-box]'
            style={{ animationDelay: `${0.25 + order * 0.15}s` }}
          >
            <polygon
              points={radarPolygon(RADAR_AXES.map((axis) => axes[axis.name]))}
              fill={TONES[side]}
              fillOpacity='.2'
              stroke={TONES[side]}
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
                  r='4.5'
                  fill={TONES[side]}
                  stroke='var(--card)'
                  strokeWidth='1.5'
                />
              );
            })}
          </g>
        );
      })}
      <g fontFamily='var(--font-nunito)' fontWeight='800' fontSize='16' fill='var(--foreground)'>
        {RADAR_AXES.map((axis) => (
          <text key={axis.name} x={axis.x} y={axis.y} textAnchor={axis.anchor}>
            {axisNames[axis.name]}
          </text>
        ))}
      </g>
    </svg>
  );
}
