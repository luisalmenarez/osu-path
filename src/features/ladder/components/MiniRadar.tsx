/** Three axes of a top: accuracy, BPM and stamina, each from 0 to 1 (profile's radar scales). */
export type Triad = { accuracy: number; bpm: number; stamina: number };

const CENTER = { x: 50, y: 56 };
const RADIUS = 40;
// Clockwise from the top: accuracy, BPM (bottom right), stamina (bottom left).
const ANGLES = [-90, 30, 150].map((degrees) => (degrees * Math.PI) / 180);

const polygon = ({ accuracy, bpm, stamina }: Triad) =>
  [accuracy, bpm, stamina]
    .map((value, index) => {
      const r = RADIUS * Math.max(0.06, value); // a sliver still shows at 0
      const angle = ANGLES[index]!;
      return `${(CENTER.x + r * Math.cos(angle)).toFixed(1)},${(CENTER.y + r * Math.sin(angle)).toFixed(1)}`;
    })
    .join(' ');

const FULL = { accuracy: 1, bpm: 1, stamina: 1 };
const HALF = { accuracy: 0.5, bpm: 0.5, stamina: 0.5 };

/**
 * A nearby player's mini radar, with the player's own as a line on top to compare. Aim and speed
 * are left out: they need each map's attributes, calls the nearby tops don't have (osu!path 019).
 */
export function MiniRadar({ axes, own, label }: { axes: Triad; own?: Triad; label?: string }) {
  // Without a label it is the legend's sample: decoration next to its text.
  const named = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return (
    <svg viewBox='0 0 100 100' {...named} className='size-[52px] shrink-0 sm:size-[60px]'>
      <polygon points={polygon(FULL)} fill='var(--muted)' stroke='var(--border)' strokeWidth='2' />
      <polygon points={polygon(HALF)} fill='none' stroke='var(--border)' strokeWidth='2' />
      <polygon
        points={polygon(axes)}
        fill='var(--primary)'
        fillOpacity='.32'
        stroke='var(--primary)'
        strokeWidth='3'
        strokeLinejoin='round'
      />
      {own ? (
        <polygon
          points={polygon(own)}
          fill='none'
          stroke='var(--highlight)'
          strokeWidth='2.5'
          strokeDasharray='5 4'
          strokeLinejoin='round'
        />
      ) : null}
    </svg>
  );
}
