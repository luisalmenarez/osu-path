/*
 * What the player's card image says (docs/design/mockups/carta.html), as text ready to draw: the
 * card and its Open Graph version only lay it out.
 */
import type { Messages } from '@/lib/i18n/dictionaries';

import { radarValues } from './radar';
import { type buildProfile, radarAxes, type Range } from './rules';

type CardPlayer = {
  username: string;
  countryCode: string;
  pp: number;
  country_rank?: number | null;
  hit_accuracy: number;
};
type CardProfile = ReturnType<typeof buildProfile>;
export type Tone = 'primary' | 'highlight' | 'muted';

const range = (value: Range | null, format: (n: number) => string) =>
  value ? `${format(value.low)} – ${format(value.high)}` : '—';

/** The file the "Descargar mi carta" button saves: the same in every language. */
export const cardFileName = (username: string) => `osu-path-${username}.png`;

/** The card's texts in the page's language, from the player and their profile. */
export function cardContent(player: CardPlayer, profile: CardProfile, { t, f }: Messages) {
  const country = f.country(player.countryCode);
  const aim = Math.round((profile.aimShare ?? 0.5) * 100);
  const { style } = profile;
  const axes = radarAxes(profile, player.hit_accuracy);
  return {
    username: player.username,
    initial: player.username.charAt(0).toUpperCase(),
    style: t.style[style.kind],
    country,
    stats: [
      { label: t.player.performance, value: f.pp(player.pp), tone: 'primary' },
      { label: country, value: f.rank(player.country_rank), tone: 'muted' },
      { label: t.card.bestPlay, value: f.pp(profile.ceiling.bestPp), tone: 'highlight' },
    ] satisfies { label: string; value: string; tone: Tone }[],
    ranges: [
      // The star goes as a drawing: the card's fonts have no ★.
      {
        label: t.card.starsWithMods,
        value: range(profile.comfort.stars, (n) => f.decimal(n)),
        star: profile.comfort.stars !== null,
      },
      {
        label: t.card.bpm,
        value: range(profile.comfort.bpm, (n) => f.integer(n)),
        star: false,
      },
    ],
    aimSpeed: { label: t.card.aimSpeed, values: [f.integer(aim), f.integer(100 - aim)] as const },
    chips: [
      { label: `DT ${f.percent(style.dt * 100)}`, tone: 'primary' },
      { label: `HD ${f.percent(style.hd * 100)}`, tone: 'highlight' },
      { label: `${t.card.noSpeedChip} ${f.percent(style.noSpeed * 100)}`, tone: 'muted' },
    ] satisfies { label: string; tone: Tone }[],
    radar: { axes, labels: t.radar.axes, values: radarValues(axes, player.hit_accuracy, f) },
    texts: { playerCard: t.card.playerCard, findYourPath: t.card.findYourPath },
  };
}

export type CardContent = ReturnType<typeof cardContent>;

/** The site's address as the card prints it: no scheme, no trailing slash. */
export const siteAddress = (url: string) => new URL(url).host;

/** A PNG or a JPEG, by their first bytes: the formats the card draws for sure; null otherwise. */
export function imageType(bytes: Uint8Array): 'image/png' | 'image/jpeg' | null {
  const starts = (...head: number[]) => head.every((byte, index) => bytes[index] === byte);
  if (starts(0x89, 0x50, 0x4e, 0x47)) return 'image/png';
  if (starts(0xff, 0xd8, 0xff)) return 'image/jpeg';
  return null;
}
