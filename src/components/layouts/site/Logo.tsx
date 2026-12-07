import { useId } from 'react';

/**
 * The osu!path mark: a hit circle with its approach ring. The gradient's id is unique per instance.
 * The ring animates on an HTML box of its own: the browser runs the animation of an HTML box on
 * the GPU, while one of any SVG element (even <svg>) restyles, lays out and repaints every frame
 * (docs/decisions.md, osu!path 027).
 */
export function Logo({ size = 38 }: { size?: number }) {
  const gradient = useId();
  return (
    <span
      aria-hidden
      className='relative inline-block shrink-0'
      style={{ width: size, height: size }}
    >
      <span className='absolute inset-0 animate-approach'>
        <svg width={size} height={size} viewBox='0 0 36 36' className='absolute inset-0'>
          <circle cx='18' cy='18' r='15' fill='none' stroke={`url(#${gradient})`} strokeWidth='2' />
        </svg>
      </span>
      <svg width={size} height={size} viewBox='0 0 36 36' className='absolute inset-0'>
        <defs>
          <linearGradient id={gradient} x1='0' y1='0' x2='1' y2='1'>
            <stop offset='0' stopColor='var(--primary)' />
            <stop offset='1' stopColor='var(--highlight)' />
          </linearGradient>
        </defs>
        <circle cx='18' cy='18' r='11' fill={`url(#${gradient})`} />
        <path
          d='M12 21 L16 15 L20 19 L24 13'
          fill='none'
          stroke='var(--art)'
          strokeWidth='2.4'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
      </svg>
    </span>
  );
}
