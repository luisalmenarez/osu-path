import { LANGUAGE_TAG, type Locale } from '@/lib/i18n/locales';

/*
 * Numbers, units and durations as each language writes them: 3.137 pp and 97,70 % in Spanish,
 * 3,137 pp and 97.70% in English. A number and its unit are joined by a no-break space, so a line
 * never splits them.
 */

/** No-break space. */
export const NBSP = '\u00a0';

/** m:ss, rounded to the second first, so 59.6 s is 1:00 and never 0:60. */
export function duration(seconds: number): string {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** The units of "ago", largest first, with their length in seconds (a month is 30 days). */
const AGO_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 86_400],
  ['month', 30 * 86_400],
  ['week', 7 * 86_400],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
];

function createFormat(locale: Locale) {
  const tag = LANGUAGE_TAG[locale];
  const withDigits = new Map<number, Intl.NumberFormat>();
  const number = (value: number, digits: number) => {
    if (!withDigits.has(digits)) {
      withDigits.set(
        digits,
        new Intl.NumberFormat(tag, {
          minimumFractionDigits: digits,
          maximumFractionDigits: digits,
        }),
      );
    }
    return withDigits.get(digits)!.format(value);
  };
  const percentSign = locale === 'es' ? `${NBSP}%` : '%';
  const regions = new Intl.DisplayNames([tag], { type: 'region' });
  const percent = (points: number, digits = 0) => `${number(points, digits)}${percentSign}`;
  const relative = new Intl.RelativeTimeFormat(tag, { numeric: 'auto' });
  const shortDay = new Intl.DateTimeFormat(tag, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  /** "+12", "−3,5" (a true minus sign), "0": a change, with its sign. */
  const signed = (value: number, digits = 0) => {
    const text = number(Math.abs(value), digits);
    return Number(text.replace(/\D/g, '')) === 0 ? text : `${value > 0 ? '+' : '−'}${text}`;
  };

  return {
    locale,
    integer: (value: number) => number(value, 0),
    /** With two decimals unless told otherwise: "4,78" / "4.78". */
    decimal: (value: number, digits = 2) => number(value, digits),
    /** Points from 0 to 100: "61 %" / "61%". */
    percent,
    pp: (value: number) => `${number(value, 0)}${NBSP}pp`,
    bpm: (value: number) => `${number(value, 0)}${NBSP}BPM`,
    /** A file size in MB (10⁶ bytes), with a decimal under 10: "4,5 MB", "45 MB". */
    megabytes: (bytes: number) => `${number(bytes / 1e6, bytes < 1e7 ? 1 : 0)}${NBSP}MB`,
    /** "4,78★": right after the number, where a line can't break. */
    stars: (value: number, digits = 2) => `${number(value, digits)}★`,
    /** "4,80–5,30★". */
    starsRange: (low: number, high: number) => `${number(low, 2)}–${number(high, 2)}★`,
    /** "#971", or a dash without a rank. */
    rank: (value: number | null | undefined) => (value == null ? '—' : `#${number(value, 0)}`),
    signed,
    /** pp gained or lost, with a decimal: "+12,3 pp". */
    ppChange: (value: number) => `${signed(value, 1)}${NBSP}pp`,
    /** A calendar day (YYYY-MM-DD) short: "8 de dic" / "Dec 8". */
    day: (day: string) => shortDay.format(new Date(`${day}T00:00:00Z`)),
    /** The country's name in this language ("CO" → "Colombia"), or the code without one. */
    country(code: string): string {
      try {
        return regions.of(code) ?? code;
      } catch {
        return code; // not a region code at all
      }
    },
    duration,
    /** How long ago `date` was, at `now`, in the largest unit that fits: "hace 3 meses" / "3 months ago". */
    ago(date: string, now: number): string {
      const seconds = (Date.parse(date) - now) / 1000;
      const unit = AGO_UNITS.find(([, size]) => Math.abs(seconds) >= size) ?? AGO_UNITS.at(-1)!;
      return relative.format(Math.round(seconds / unit[1]), unit[0]);
    },
    /** Shares (0 to 1) as percents: whole, or with one decimal when two round to the same whole. */
    shares(values: number[]): string[] {
      const wholes = new Set(values.map((value) => Math.round(value * 100)));
      const digits = wholes.size < values.length ? 1 : 0;
      return values.map((value) => percent(value * 100, digits));
    },
  };
}

export type Format = ReturnType<typeof createFormat>;

const formats = new Map<Locale, Format>();

/** The format of a language, made once. */
export function formatFor(locale: Locale): Format {
  if (!formats.has(locale)) formats.set(locale, createFormat(locale));
  return formats.get(locale)!;
}
