/** Numbers and durations as the app shows them, in es-CO. */
export const integer = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
export const decimal = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const percent = new Intl.NumberFormat('es-CO', {
  style: 'percent',
  maximumFractionDigits: 0,
});

/** m:ss, rounded to the second first, so 59.6 s is 1:00 and never 0:60. */
export function duration(seconds: number): string {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
