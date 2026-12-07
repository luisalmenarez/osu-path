/** Numbers and durations as the app shows them, in es-CO. */
export const integer = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
export const decimal = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** No-break space: a number and its unit never split at the end of a line. */
export const NBSP = '\u00a0';

/** "61 %": points from 0 to 100, whole unless another format is given. */
export const formatPercent = (points: number, format: Intl.NumberFormat = integer) =>
  `${format.format(points)}${NBSP}%`;

/** "3.137 pp". */
export const formatPp = (value: number) => `${integer.format(value)}${NBSP}pp`;

/** "193 BPM". */
export const formatBpm = (value: number) => `${integer.format(value)}${NBSP}BPM`;

/** "4,78★": the star goes right after the number, where a line can't break. */
export const formatStars = (value: number, format: Intl.NumberFormat = decimal) =>
  `${format.format(value)}★`;

/** Two shares as percents: whole, or with one decimal when both would round to the same whole. */
export function sharePercents(share: number, other: number): [string, string] {
  const digits = Math.round(share * 100) === Math.round(other * 100) ? 1 : 0;
  const format = new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return [formatPercent(share * 100, format), formatPercent(other * 100, format)];
}

/** "#971", or a dash without a rank. */
export const formatRank = (value: number | null | undefined) =>
  value == null ? '—' : `#${integer.format(value)}`;

const regions = new Intl.DisplayNames(['es-CO'], { type: 'region' });

/** The country's name in es-CO ("CO" → "Colombia"), or the code if it has none. */
export function countryName(code: string): string {
  try {
    return regions.of(code) ?? code;
  } catch {
    return code; // not a region code at all
  }
}

/** m:ss, rounded to the second first, so 59.6 s is 1:00 and never 0:60. */
export function duration(seconds: number): string {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
