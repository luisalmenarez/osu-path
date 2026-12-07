import { PALETTE } from '@/features/profile/card/palette';

import {
  Avatar,
  Backdrop,
  Brand,
  Figure,
  FONT,
  GradientText,
  Pill,
  RadarFigure,
  Rings,
  Star,
  Stat,
} from './CardParts';
import type { CardImageProps } from './PlayerCardImage';

export const BANNER_SIZE = { width: 1200, height: 630 } as const;

/**
 * The card laid out wide, 1200 × 630: the Open Graph image of /u/[usuario], so the link looks like
 * the card in WhatsApp and Discord. The player on the left, the radar and the ranges on the right.
 */
export function PlayerCardBanner({ content, avatar, grain, site }: CardImageProps) {
  return (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        width: BANNER_SIZE.width,
        height: BANNER_SIZE.height,
        padding: 28,
        backgroundColor: PALETTE.background,
        color: PALETTE.foreground,
        fontFamily: FONT.sans,
        overflow: 'hidden',
      }}
    >
      <Backdrop grain={grain} {...BANNER_SIZE} />
      <div
        style={{
          display: 'flex',
          flex: 1,
          padding: 2,
          borderRadius: 36,
          backgroundImage: `linear-gradient(140deg, ${PALETTE.primary}, ${PALETTE.border} 45%, ${PALETTE.highlight})`,
        }}
      >
        <div
          style={{
            display: 'flex',
            position: 'relative',
            flex: 1,
            gap: 32,
            padding: 34,
            borderRadius: 34,
            backgroundColor: PALETTE.card,
            overflow: 'hidden',
          }}
        >
          <Rings size={420} style={{ left: 330, top: -230 }} />

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              flex: 1,
              minWidth: 0,
            }}
          >
            <Brand size={36} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              <Avatar src={avatar} initial={content.initial} size={118} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
                <span
                  style={{
                    fontFamily: FONT.heading,
                    fontWeight: 700,
                    fontSize: content.username.length > 12 ? 44 : 60,
                    lineHeight: 1,
                  }}
                >
                  {content.username}
                </span>
                <div style={{ display: 'flex', gap: 10 }}>
                  <Pill filled fontSize={18}>
                    {content.style}
                  </Pill>
                  <Pill fontSize={18}>{content.country}</Pill>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              {content.stats.map((stat) => (
                <Stat key={stat.label} {...stat} scale={0.66} />
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <GradientText style={{ fontFamily: FONT.heading, fontWeight: 600, fontSize: 26 }}>
                Encuentra tu ruta en osu!path
              </GradientText>
              <span style={{ fontWeight: 700, fontSize: 18, color: PALETTE.mutedForeground }}>
                {site}
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 14,
              width: 452,
              padding: '20px 22px',
              borderRadius: 28,
              backgroundColor: PALETTE.muted,
              border: `1px solid ${PALETTE.border}`,
            }}
          >
            <RadarFigure axes={content.axes} accuracy={content.accuracy} width={408} />
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              {content.ranges.map((range) => (
                <Figure key={range.label} label={range.label} scale={0.78}>
                  {range.value}
                  {range.star ? <Star size={22} color={PALETTE.foreground} /> : null}
                </Figure>
              ))}
              <Figure label='Aim / Speed' scale={0.78}>
                <span style={{ color: PALETTE.primary }}>{content.aimSpeed[0]}</span>
                <span>/</span>
                <span style={{ color: PALETTE.highlight }}>{content.aimSpeed[1]}</span>
              </Figure>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The banner without a player: the brand and what the site does. */
export function SiteBanner({ grain, site }: Pick<CardImageProps, 'grain' | 'site'>) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 28,
        position: 'relative',
        width: BANNER_SIZE.width,
        height: BANNER_SIZE.height,
        padding: 80,
        backgroundColor: PALETTE.background,
        color: PALETTE.foreground,
        fontFamily: FONT.sans,
        overflow: 'hidden',
      }}
    >
      <Backdrop grain={grain} {...BANNER_SIZE} />
      <Rings size={560} style={{ right: -160, top: -160 }} />
      <Brand size={64} />
      <span style={{ fontFamily: FONT.heading, fontWeight: 700, fontSize: 64, lineHeight: 1.1 }}>
        Descubre qué mapa jugar para subir tu pp
      </span>
      <GradientText style={{ fontFamily: FONT.heading, fontWeight: 600, fontSize: 30 }}>
        {site}
      </GradientText>
    </div>
  );
}
