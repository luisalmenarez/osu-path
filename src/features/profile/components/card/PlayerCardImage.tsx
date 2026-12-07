import { PALETTE } from '@/features/profile/card/palette';
import type { CardContent } from '@/features/profile/card-content';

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

export const CARD_SIZE = { width: 1080, height: 1350 } as const;

export type CardImageProps = {
  content: CardContent;
  /** The avatar as a data URL, or null for the initial. */
  avatar: string | null;
  /** The grain tile as a data URL. */
  grain: string;
  /** The site's address, printed at the bottom: "osu-path.app". */
  site: string;
};

/** The player's card, 1080 × 1350 (docs/design/mockups/carta.html), for next/og. */
export function PlayerCardImage({ content, avatar, grain, site }: CardImageProps) {
  return (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        width: CARD_SIZE.width,
        height: CARD_SIZE.height,
        padding: 56,
        backgroundColor: PALETTE.background,
        color: PALETTE.foreground,
        fontFamily: FONT.sans,
        overflow: 'hidden',
      }}
    >
      <Backdrop grain={grain} {...CARD_SIZE} />
      {/* The gradient border: a 2 px frame of the gradient around the card's surface. */}
      <div
        style={{
          display: 'flex',
          flex: 1,
          padding: 2,
          borderRadius: 48,
          backgroundImage: `linear-gradient(140deg, ${PALETTE.primary}, ${PALETTE.border} 45%, ${PALETTE.highlight})`,
          boxShadow: '0 60px 140px -50px rgba(255,94,168,.55)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            position: 'relative',
            flex: 1,
            padding: 50,
            borderRadius: 46,
            backgroundColor: PALETTE.card,
            overflow: 'hidden',
          }}
        >
          <Rings size={560} style={{ right: -210, top: -210 }} />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Brand size={46} />
            <span
              style={{
                fontWeight: 800,
                fontSize: 18,
                color: PALETTE.mutedForeground,
                textTransform: 'uppercase',
                letterSpacing: '0.12em',
              }}
            >
              {content.texts.playerCard}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 30 }}>
            <Avatar src={avatar} initial={content.initial} size={160} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
              <span
                style={{
                  fontFamily: FONT.heading,
                  fontWeight: 700,
                  fontSize: content.username.length > 12 ? 68 : 88,
                  lineHeight: 1,
                }}
              >
                {content.username}
              </span>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <Pill filled fontSize={22}>
                  {content.style}
                </Pill>
                <Pill fontSize={22}>{content.country}</Pill>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 16 }}>
            {content.stats.map((stat) => (
              <Stat key={stat.label} {...stat} />
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 26,
              padding: '26px 30px',
              borderRadius: 32,
              backgroundColor: PALETTE.muted,
              border: `1px solid ${PALETTE.border}`,
            }}
          >
            <RadarFigure radar={content.radar} width={470} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {content.ranges.map((range) => (
                <Figure key={range.label} label={range.label}>
                  {range.value}
                  {range.star ? <Star size={28} color={PALETTE.foreground} /> : null}
                </Figure>
              ))}
              <Figure label={content.aimSpeed.label}>
                <span style={{ color: PALETTE.primary }}>{content.aimSpeed.values[0]}</span>
                <span>/</span>
                <span style={{ color: PALETTE.highlight }}>{content.aimSpeed.values[1]}</span>
              </Figure>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 10 }}>
              {content.chips.map((chip) => (
                <Pill key={chip.label} tone={chip.tone} fontSize={20}>
                  {chip.label}
                </Pill>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <GradientText style={{ fontFamily: FONT.heading, fontWeight: 600, fontSize: 24 }}>
                {content.texts.findYourPath}
              </GradientText>
              <span style={{ fontWeight: 700, fontSize: 18, color: PALETTE.mutedForeground }}>
                {site}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
