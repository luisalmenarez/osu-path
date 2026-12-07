import { PALETTE } from '@/features/profile/card/palette';
import type { CardContent } from '@/features/profile/card-content';

import { Avatar, Backdrop, Brand, FONT, GradientText, Pill, Rings, Stat } from './CardParts';
import { BANNER_SIZE } from './PlayerCardBanner';

/** One side of the comparison's banner: the card's content, the accuracy and the avatar. */
export type BannerSide = {
  content: CardContent;
  accuracy: { label: string; value: string };
  avatar: string | null;
};

const CARD_WIDTH = 478;

function SideCard({ side, tone }: { side: BannerSide; tone: 'primary' | 'highlight' }) {
  const { content } = side;
  const color = tone === 'primary' ? PALETTE.primary : PALETTE.highlight;
  const glow = tone === 'primary' ? PALETTE.glowPrimary : PALETTE.glowHighlight;
  return (
    <div
      style={{
        display: 'flex',
        width: CARD_WIDTH,
        padding: 2,
        borderRadius: 34,
        backgroundImage:
          tone === 'primary'
            ? `linear-gradient(140deg, ${color}, ${PALETTE.border} 60%)`
            : `linear-gradient(140deg, ${PALETTE.border} 40%, ${color})`,
        boxShadow: `0 30px 80px -40px ${glow}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          flex: 1,
          gap: 24,
          padding: 30,
          borderRadius: 32,
          backgroundColor: PALETTE.card,
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <Avatar src={side.avatar} initial={content.initial} size={104} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
            <span
              style={{
                fontFamily: FONT.heading,
                fontWeight: 700,
                fontSize: content.username.length > 11 ? 36 : 48,
                lineHeight: 1,
              }}
            >
              {content.username}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <Pill filled tone={tone} fontSize={16}>
                {content.style}
              </Pill>
              <Pill fontSize={16}>{content.country}</Pill>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {/* The card's pp and country rank, then the accuracy, like the page's cards. */}
          {[...content.stats.slice(0, 2), side.accuracy].map((stat, index) => (
            <Stat
              key={stat.label}
              label={stat.label}
              value={stat.value}
              tone={index === 0 ? tone : 'muted'}
              scale={0.56}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * The Open Graph image of /comparar/[a]/[b], 1200 × 630: the two cards facing each other with "vs"
 * between them, so the link looks like the comparison in WhatsApp and Discord.
 */
export function CompareBanner({
  first,
  second,
  grain,
  site,
  footer,
}: {
  first: BannerSide;
  second: BannerSide;
  grain: string;
  site: string;
  footer: string;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        width: BANNER_SIZE.width,
        height: BANNER_SIZE.height,
        padding: '40px 48px',
        backgroundColor: PALETTE.background,
        color: PALETTE.foreground,
        fontFamily: FONT.sans,
        overflow: 'hidden',
      }}
    >
      <Backdrop grain={grain} {...BANNER_SIZE} />
      <Rings size={520} style={{ left: 340, top: 55 }} />
      <Brand size={38} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <SideCard side={first} tone='primary' />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 108,
            height: 108,
            borderRadius: 999,
            backgroundImage: `linear-gradient(140deg, ${PALETTE.primary}, ${PALETTE.highlight})`,
            boxShadow: `0 0 48px ${PALETTE.glowPrimary}, 0 0 64px ${PALETTE.glowHighlight}`,
            fontFamily: FONT.heading,
            fontWeight: 700,
            fontSize: 44,
            color: PALETTE.primaryForeground,
          }}
        >
          VS
        </div>
        <SideCard side={second} tone='highlight' />
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <GradientText style={{ fontFamily: FONT.heading, fontWeight: 600, fontSize: 28 }}>
          {footer}
        </GradientText>
        <span style={{ fontWeight: 700, fontSize: 20, color: PALETTE.mutedForeground }}>
          {site}
        </span>
      </div>
    </div>
  );
}
