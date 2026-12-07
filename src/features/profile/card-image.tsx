import 'server-only';

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { ImageResponse } from 'next/og';

import { CompareBanner } from '@/features/profile/components/card/CompareBanner';
import {
  BANNER_SIZE,
  PlayerCardBanner,
  SiteBanner,
} from '@/features/profile/components/card/PlayerCardBanner';
import { CARD_SIZE, PlayerCardImage } from '@/features/profile/components/card/PlayerCardImage';
import { env } from '@/lib/env';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { Locale } from '@/lib/i18n/locales';

import { cardContent, imageType, siteAddress } from './card-content';
import type { getPlayerProfile } from './profile-data';

/*
 * The player's card as a PNG, drawn on the server with next/og (docs/decisions.md, osu!path 010).
 * The fonts and the grain are read once, when the module loads, from the repo.
 */
const ASSETS = join(process.cwd(), 'src/features/profile/card');
const asset = (name: string) => readFile(join(ASSETS, name));
const [fredokaSemiBold, fredokaBold, nunitoBold, nunitoExtraBold, grainPng] = await Promise.all([
  asset('fonts/Fredoka-SemiBold.ttf'),
  asset('fonts/Fredoka-Bold.ttf'),
  asset('fonts/Nunito-Bold.ttf'),
  asset('fonts/Nunito-ExtraBold.ttf'),
  asset('grain.png'),
]);
const FONTS = [
  { name: 'Fredoka', data: fredokaSemiBold, weight: 600 as const, style: 'normal' as const },
  { name: 'Fredoka', data: fredokaBold, weight: 700 as const, style: 'normal' as const },
  { name: 'Nunito', data: nunitoBold, weight: 700 as const, style: 'normal' as const },
  { name: 'Nunito', data: nunitoExtraBold, weight: 800 as const, style: 'normal' as const },
];
const GRAIN = `data:image/png;base64,${grainPng.toString('base64')}`;
const SITE = siteAddress(env.SITE_URL);

const AVATAR_ORIGIN = 'https://a.ppy.sh';
const AVATAR_MAX_BYTES = 2_000_000;

/**
 * The osu! avatar as a data URL, so a failure is ours to handle: null (the initial) if it isn't
 * from a.ppy.sh, doesn't load in 3 s, is too big or isn't a PNG or a JPEG. Kept a day.
 */
async function avatarDataUrl(url: string): Promise<string | null> {
  if (!URL.canParse(url) || new URL(url).origin !== AVATAR_ORIGIN) return null;
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(3_000),
      next: { revalidate: 86_400 },
    });
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    const type = imageType(bytes);
    if (!type || bytes.length > AVATAR_MAX_BYTES) return null;
    return `data:${type};base64,${Buffer.from(bytes).toString('base64')}`;
  } catch {
    return null; // timeout or network: the initial
  }
}

type Ok = Extract<Awaited<ReturnType<typeof getPlayerProfile>>, { status: 'ok' }>;

/**
 * The card (1080 × 1350) or its Open Graph banner (1200 × 630) of a player with a profile, in the
 * language of the page that asks for it.
 */
export async function renderPlayerCard(
  variant: 'card' | 'banner',
  { player, profile }: Pick<Ok, 'player' | 'profile'>,
  locale: Locale,
  headers?: Record<string, string>,
) {
  const props = {
    content: cardContent(player, profile, getDictionary(locale)),
    avatar: await avatarDataUrl(player.avatarUrl),
    grain: GRAIN,
    site: SITE,
  };
  return variant === 'card'
    ? new ImageResponse(<PlayerCardImage {...props} />, { ...CARD_SIZE, fonts: FONTS, headers })
    : new ImageResponse(<PlayerCardBanner {...props} />, {
        ...BANNER_SIZE,
        fonts: FONTS,
        headers,
      });
}

/** The Open Graph banner of a comparison: both players' cards facing each other. */
export async function renderCompareBanner(
  players: [Pick<Ok, 'player' | 'profile'>, Pick<Ok, 'player' | 'profile'>],
  locale: Locale,
) {
  const messages = getDictionary(locale);
  const side = async ({ player, profile }: Pick<Ok, 'player' | 'profile'>) => ({
    content: cardContent(player, profile, messages),
    accuracy: {
      label: messages.t.player.accuracy,
      value: messages.f.percent(player.hit_accuracy, 2),
    },
    avatar: await avatarDataUrl(player.avatarUrl),
  });
  const [first, second] = await Promise.all([side(players[0]), side(players[1])]);
  return new ImageResponse(
    <CompareBanner
      first={first}
      second={second}
      grain={GRAIN}
      site={SITE}
      footer={messages.t.card.findYourPath}
    />,
    { ...BANNER_SIZE, fonts: FONTS },
  );
}

/** The Open Graph banner of a page without a card: no such player, or osu! didn't answer. */
export function renderSiteBanner(locale: Locale) {
  const { t } = getDictionary(locale);
  return new ImageResponse(<SiteBanner grain={GRAIN} site={SITE} title={t.card.bannerTitle} />, {
    ...BANNER_SIZE,
    fonts: FONTS,
  });
}
