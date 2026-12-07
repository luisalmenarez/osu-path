/* eslint-disable @next/next/no-img-element -- next/og draws plain <img>; next/image doesn't exist there. */
import type { CSSProperties, ReactNode } from 'react';

import { BRAND, BRAND_TEXT, PALETTE, TONES } from '@/features/profile/card/palette';
import type { CardContent, Tone } from '@/features/profile/card-content';
import { RADAR, RADAR_AXES, radarPoint, radarPolygon, radarSpokes } from '@/features/profile/radar';

/*
 * The pieces of the card image (docs/design/mockups/carta.html) for next/og: inline styles only,
 * flexbox everywhere (no grid) and fixed colors from the palette, never CSS variables.
 */

export const FONT = { heading: 'Fredoka', sans: 'Nunito' } as const;

/** Text painted with the brand gradient (.text-gradient). */
export function GradientText({ children, style }: { children: ReactNode; style: CSSProperties }) {
  return (
    <span
      style={{
        backgroundImage: BRAND_TEXT,
        backgroundClip: 'text',
        color: 'transparent',
        ...style,
      }}
    >
      {children}
    </span>
  );
}

/** A light: its color, fading to nothing `reach` px from its center (x, y). */
function light(color: string, x: number, y: number, reach: number, width: number, height: number) {
  const corner = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  return `radial-gradient(circle at ${x}px ${y}px, ${color}, transparent ${Math.round((100 * reach) / corner)}%)`;
}

/**
 * The ambient lights (pink at the top left, cyan at the bottom right), the grain (a PNG tile
 * instead of the mockup's SVG noise) over the whole image of `width` × `height`.
 */
export function Backdrop({
  grain,
  width,
  height,
}: {
  grain: string;
  width: number;
  height: number;
}) {
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: [
            light('rgba(255,94,168,.3)', 130, 90, 480, width, height),
            light('rgba(61,214,245,.22)', width - 70, height - 90, 480, width, height),
          ].join(', '),
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.08,
          backgroundImage: `url(${grain})`,
          backgroundRepeat: 'repeat',
          backgroundSize: '128px 128px',
        }}
      />
    </div>
  );
}

/** The approach rings in the card's corner. */
export function Rings({ size, style }: { size: number; style: CSSProperties }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 560 560'
      style={{ position: 'absolute', opacity: 0.22, ...style }}
    >
      <circle cx='280' cy='280' r='270' fill='none' stroke={PALETTE.primary} strokeWidth='4' />
      <circle cx='280' cy='280' r='190' fill='none' stroke={PALETTE.highlight} strokeWidth='4' />
      <circle cx='280' cy='280' r='110' fill='none' stroke={PALETTE.primary} strokeWidth='4' />
    </svg>
  );
}

/** The logo (components/layouts/site/Logo.tsx) and the name. */
export function Brand({ size }: { size: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: size * 0.26 }}>
      <svg width={size} height={size} viewBox='0 0 36 36'>
        <defs>
          <linearGradient id='logo' x1='0' y1='0' x2='1' y2='1'>
            <stop offset='0' stopColor={PALETTE.primary} />
            <stop offset='1' stopColor={PALETTE.highlight} />
          </linearGradient>
        </defs>
        <circle cx='18' cy='18' r='15' fill='none' stroke='url(#logo)' strokeWidth='2' />
        <circle cx='18' cy='18' r='11' fill='url(#logo)' />
        <path
          d='M12 21 L16 15 L20 19 L24 13'
          fill='none'
          stroke={PALETTE.art}
          strokeWidth='2.4'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
      </svg>
      <span style={{ fontFamily: FONT.heading, fontWeight: 600, fontSize: size * 0.65 }}>
        osu!path
      </span>
    </div>
  );
}

/** The avatar in the gradient ring, or the initial when there is no image. */
export function Avatar({
  src,
  initial,
  size,
}: {
  src: string | null;
  initial: string;
  size: number;
}) {
  const ring = Math.round(size / 32);
  const inner = size - 2 * ring;
  return (
    <div
      style={{
        display: 'flex',
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: 999,
        padding: ring,
        backgroundImage: BRAND,
        boxShadow: `0 0 60px ${PALETTE.glowPrimary}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          width: inner,
          height: inner,
          borderRadius: 999,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: PALETTE.muted,
        }}
      >
        {src ? (
          <img src={src} alt='' width={inner} height={inner} style={{ objectFit: 'cover' }} />
        ) : (
          <GradientText
            style={{ fontFamily: FONT.heading, fontWeight: 700, fontSize: inner * 0.47 }}
          >
            {initial}
          </GradientText>
        )}
      </div>
    </div>
  );
}

/** A pill: the style (filled pink) or the country and the style chips (muted surface). */
export function Pill({
  children,
  filled = false,
  tone = 'muted',
  fontSize,
}: {
  children: ReactNode;
  filled?: boolean;
  tone?: Tone;
  fontSize: number;
}) {
  return (
    <span
      style={{
        display: 'flex',
        fontFamily: FONT.sans,
        fontWeight: 800,
        fontSize,
        padding: `${fontSize * 0.36}px ${fontSize * 0.85}px`,
        borderRadius: 999,
        // Filled: pink, or cyan with the highlight tone (the comparison's second player).
        ...(filled
          ? {
              backgroundColor: tone === 'highlight' ? PALETTE.highlight : PALETTE.primary,
              color: PALETTE.primaryForeground,
              boxShadow: `0 10px 30px -10px ${tone === 'highlight' ? PALETTE.glowHighlight : PALETTE.glowPrimary}`,
            }
          : {
              backgroundColor: PALETTE.muted,
              border: `1px solid ${PALETTE.border}`,
              color: TONES[tone],
            }),
      }}
    >
      {children}
    </span>
  );
}

/** One of the three figures: its label and its value. */
export function Stat({
  label,
  value,
  tone,
  scale = 1,
}: {
  label: string;
  value: string;
  tone: Tone;
  scale?: number;
}) {
  const color = tone === 'muted' ? PALETTE.foreground : TONES[tone];
  const glow = tone === 'primary' ? PALETTE.glowPrimary : PALETTE.glowHighlight;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        minWidth: 0,
        backgroundColor: PALETTE.muted,
        border: `1px solid ${PALETTE.border}`,
        borderRadius: 26 * scale,
        padding: `${22 * scale}px ${26 * scale}px`,
      }}
    >
      <span
        style={{
          fontFamily: FONT.sans,
          fontWeight: 700,
          fontSize: 20 * scale,
          color: PALETTE.mutedForeground,
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontFamily: FONT.heading,
          fontWeight: 700,
          fontSize: 50 * scale,
          color,
          // next/og fails on an undefined style value: the key goes only with a value.
          ...(tone === 'muted' ? {} : { textShadow: `0 0 30px ${glow}` }),
        }}
      >
        {value}
      </span>
    </div>
  );
}

/**
 * The radar (components/SkillsRadar.tsx) at `width` px: the shapes as SVG, and the labels as text
 * over it, because next/og draws an SVG without the fonts it was given.
 */
export function RadarFigure({
  radar: { axes, labels, values },
  width,
}: {
  radar: CardContent['radar'];
  width: number;
}) {
  const { x, y, width: boxWidth, height: boxHeight } = RADAR.viewBox;
  const scale = width / boxWidth;
  const height = boxHeight * scale;
  const fontSize = 15 * scale;
  const labelWidth = 220;
  return (
    <div style={{ display: 'flex', position: 'relative', width, height, flexShrink: 0 }}>
      <svg width={width} height={height} viewBox={`${x} ${y} ${boxWidth} ${boxHeight}`}>
        <defs>
          <linearGradient id='radar' x1='0' y1='0' x2='1' y2='1'>
            <stop offset='0' stopColor={PALETTE.primary} />
            <stop offset='1' stopColor={PALETTE.highlight} />
          </linearGradient>
          <filter id='glow' x='-30%' y='-30%' width='160%' height='160%'>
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
            fill={index === 0 ? PALETTE.card : 'none'}
            stroke='rgba(255,255,255,.1)'
            strokeWidth='1.5'
          />
        ))}
        <path d={radarSpokes()} stroke='rgba(255,255,255,.1)' strokeWidth='1.5' />
        <g filter='url(#glow)'>
          <polygon
            points={radarPolygon(RADAR_AXES.map((axis) => axes[axis.name]))}
            fill='url(#radar)'
            fillOpacity='.35'
            stroke='url(#radar)'
            strokeWidth='3'
            strokeLinejoin='round'
          />
          {RADAR_AXES.map((axis, index) => {
            const [cx, cy] = radarPoint(index, axes[axis.name]);
            return <circle key={axis.name} cx={cx} cy={cy} r='5' fill={TONES[axis.accent]} />;
          })}
        </g>
      </svg>
      {RADAR_AXES.map((axis) => {
        const left = (axis.x - x) * scale;
        const offset = { start: 0, middle: labelWidth / 2, end: labelWidth }[axis.anchor];
        return (
          <div
            key={axis.name}
            style={{
              position: 'absolute',
              display: 'flex',
              gap: fontSize * 0.3,
              width: labelWidth,
              left: left - offset,
              top: (axis.y - y) * scale - fontSize * 1.05,
              justifyContent: { start: 'flex-start', middle: 'center', end: 'flex-end' }[
                axis.anchor
              ],
              fontFamily: FONT.sans,
              fontWeight: 800,
              fontSize,
              color: PALETTE.foreground,
            }}
          >
            <span>{labels[axis.name]}</span>
            <span style={{ color: TONES[axis.accent] }}>{values[axis.name]}</span>
          </div>
        );
      })}
    </div>
  );
}

/** A range of the radar's panel: its label and its value. */
export function Figure({
  label,
  children,
  scale = 1,
}: {
  label: string;
  children: ReactNode;
  scale?: number;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <span
        style={{
          fontFamily: FONT.sans,
          fontWeight: 700,
          fontSize: 18 * scale,
          color: PALETTE.mutedForeground,
        }}
      >
        {label}
      </span>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10 * scale,
          fontFamily: FONT.heading,
          fontWeight: 700,
          fontSize: 32 * scale,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** A five-point star, for the ★ the card's fonts don't have. */
export function Star({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox='0 0 24 24' style={{ marginLeft: -size * 0.15 }}>
      <path
        d='M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z'
        fill={color}
      />
    </svg>
  );
}
