/*
 * Dates (standard v2.1, section 5). Instants travel as UTC (Date, ISO 8601);
 * a calendar day travels as a YYYY-MM-DD string. Turning one into the other
 * needs a time zone, which is always explicit: the server passes
 * env.APP_TIMEZONE (America/Bogota by default), and a Client Component gets
 * it as a prop. Nothing here reads the process's own zone: Vercel runs in UTC,
 * where a day in Colombia turns at 7 p.m.
 *
 * Pure functions, safe on the server and in the browser.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const LOCAL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Whether `value` is an IANA time zone this runtime knows ("America/Bogota"). */
export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Whether `value` is a real YYYY-MM-DD day ("2026-02-30" isn't). */
export function isLocalDate(value: string): boolean {
  if (!LOCAL_DATE.test(value)) return false;
  const time = Date.parse(value);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/** The wall-clock parts of `instant` in `timeZone`. */
function partsIn(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  };
}

/** Minutes `timeZone` is ahead of UTC at `instant` (Bogotá: -300). Follows daylight saving. */
export function offsetMinutesAt(instant: Date, timeZone: string): number {
  const p = partsIn(instant, timeZone);
  const wallClockAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const wholeSeconds = Math.floor(instant.getTime() / 1000) * 1000;
  return Math.round((wallClockAsUtc - wholeSeconds) / 60_000);
}

/** The calendar day (YYYY-MM-DD) that `instant` falls on in `timeZone`. */
export function localDateOf(instant: Date, timeZone: string): string {
  const { year, month, day } = partsIn(instant, timeZone);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** The instant a calendar day starts in `timeZone`. */
export function startOfLocalDay(localDate: string, timeZone: string): Date {
  const match = LOCAL_DATE.exec(localDate);
  if (!match || !isLocalDate(localDate)) throw new RangeError(`Not a YYYY-MM-DD day: ${localDate}`);
  const [, year, month, day] = match;
  const utcMidnight = Date.UTC(Number(year), Number(month) - 1, Number(day));
  // Twice: the first guess may sit on the other side of a daylight-saving change.
  let instant = utcMidnight - offsetMinutesAt(new Date(utcMidnight), timeZone) * 60_000;
  instant = utcMidnight - offsetMinutesAt(new Date(instant), timeZone) * 60_000;
  return new Date(instant);
}

/**
 * The instants a calendar day spans in `timeZone`, end excluded: what a
 * query over "that day" filters with (createdAt >= start AND < end).
 */
export function localDayRange(localDate: string, timeZone: string): { start: Date; end: Date } {
  return {
    start: startOfLocalDay(localDate, timeZone),
    end: startOfLocalDay(addLocalDays(localDate, 1), timeZone),
  };
}

/** `localDate` moved by `days` calendar days. */
export function addLocalDays(localDate: string, days: number): string {
  return new Date(Date.parse(localDate) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Calendar days from `from` to `to` (both YYYY-MM-DD). */
export function localDaysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

/** The first and last day of a calendar month as YYYY-MM-DD (month is 0-based, like Date's). */
export function localMonthRange(year: number, month: number): { from: string; to: string } {
  const pad = (n: number) => String(n).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return { from: `${year}-${pad(month + 1)}-01`, to: `${year}-${pad(month + 1)}-${pad(lastDay)}` };
}

/** Day of the week of a calendar day: 1 = Monday … 7 = Sunday. */
export function dayOfWeekOf(localDate: string): number {
  return new Date(Date.parse(localDate)).getUTCDay() || 7;
}

/** The Monday (YYYY-MM-DD) of the week that contains `localDate`. */
export function mondayOf(localDate: string): string {
  return addLocalDays(localDate, 1 - dayOfWeekOf(localDate));
}

/** An instant as the person reads it, in `timeZone`. Presentation only. */
export function formatInstant(
  instant: Date | string,
  timeZone: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' },
  locale = 'es-CO',
): string {
  const date = typeof instant === 'string' ? new Date(instant) : instant;
  return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(date);
}

/*
 * Date-only columns (@db.Date) reach the app as UTC midnight, e.g.
 * "2026-10-07T00:00:00.000Z". Read in a zone west of UTC that instant is the
 * previous evening (Colombia shows Oct 6), so these read the UTC calendar
 * parts instead. Only for those columns: real timestamps (createdAt…) go
 * through the time zone.
 */

/** The YYYY-MM-DD calendar day stored in a @db.Date column. */
export function calendarDay(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return date.toISOString().slice(0, 10);
}

/** Formats a @db.Date column as its calendar day, whatever the viewer's zone. */
export function formatCalendarDay(
  value: string | Date,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' },
  locale = 'es-CO',
): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return date.toLocaleDateString(locale, { ...options, timeZone: 'UTC' });
}
