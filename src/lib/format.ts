/** Numbers and durations as the app shows them, in es-CO. */
export const integer = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
export const decimal = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** No-break space: a number and its unit never split at the end of a line. */
export const NBSP = ' ';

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

/** m:ss, rounded to the second first, so 59.6 s is 1:00 and never 0:60. */
export function duration(seconds: number): string {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
