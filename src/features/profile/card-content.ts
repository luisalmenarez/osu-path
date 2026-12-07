/*
 * What the player's card image says (docs/design/mockups/carta.html), as text ready to draw: the
 * card and its Open Graph version only lay it out.
 */
import { countryName, decimal, formatPercent, formatPp, formatRank, integer } from '@/lib/format';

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

/** The file the "Descargar mi carta" button saves. */
export const cardFileName = (username: string) => `osu-path-${username}.png`;

export function cardContent(player: CardPlayer, profile: CardProfile) {
  const country = countryName(player.countryCode);
  const aim = Math.round((profile.aimShare ?? 0.5) * 100);
  const { style } = profile;
  return {
    username: player.username,
    initial: player.username.charAt(0).toUpperCase(),
    style: style.label,
    country,
    stats: [
      { label: 'Performance', value: formatPp(player.pp), tone: 'primary' },
      { label: country, value: formatRank(player.country_rank), tone: 'muted' },
      { label: 'Mejor play', value: formatPp(profile.ceiling.bestPp), tone: 'highlight' },
    ] satisfies { label: string; value: string; tone: Tone }[],
    ranges: [
      // The star goes as a drawing: the card's fonts have no ★.
      {
        label: 'Estrellas con mods',
        value: range(profile.comfort.stars, (n) => decimal.format(n)),
        star: profile.comfort.stars !== null,
      },
      {
        label: 'BPM efectivo',
        value: range(profile.comfort.bpm, (n) => integer.format(n)),
        star: false,
      },
    ],
    aimSpeed: [integer.format(aim), integer.format(100 - aim)] as const,
    chips: [
      { label: `DT ${formatPercent(style.dt * 100)}`, tone: 'primary' },
      { label: `HD ${formatPercent(style.hd * 100)}`, tone: 'highlight' },
      { label: `Sin mods ${formatPercent(style.noSpeed * 100)}`, tone: 'muted' },
    ] satisfies { label: string; tone: Tone }[],
    axes: radarAxes(profile, player.hit_accuracy),
    accuracy: player.hit_accuracy,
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
