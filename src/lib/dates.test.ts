import { describe, expect, it } from 'vitest';

import {
  addLocalDays,
  calendarDay,
  dayOfWeekOf,
  formatCalendarDay,
  formatInstant,
  isLocalDate,
  isTimeZone,
  localDateOf,
  localDayRange,
  localDaysBetween,
  localMonthRange,
  mondayOf,
  offsetMinutesAt,
  startOfLocalDay,
} from '@/lib/dates';

const BOGOTA = 'America/Bogota';
const NEW_YORK = 'America/New_York';
const KOLKATA = 'Asia/Kolkata';
const HOUR_MS = 60 * 60 * 1000;

describe('isTimeZone', () => {
  it('knows IANA zones and rejects anything else', () => {
    expect(isTimeZone(BOGOTA)).toBe(true);
    expect(isTimeZone('UTC')).toBe(true);
    expect(isTimeZone('Bogota')).toBe(false);
    expect(isTimeZone('GMT-5 please')).toBe(false);
  });
});

describe('localDateOf', () => {
  it("gives Bogotá's day, which turns five hours after UTC's", () => {
    // 2026-10-07 23:30 in UTC is still 18:30 on the 7th in Bogotá...
    expect(localDateOf(new Date('2026-10-07T23:30:00Z'), BOGOTA)).toBe('2026-10-07');
    // ...and 03:00 UTC on the 8th is still the evening of the 7th.
    expect(localDateOf(new Date('2026-10-08T03:00:00Z'), BOGOTA)).toBe('2026-10-07');
    expect(localDateOf(new Date('2026-10-08T05:00:00Z'), BOGOTA)).toBe('2026-10-08');
  });

  it('follows the zone it is given', () => {
    const instant = new Date('2026-10-07T20:00:00Z');
    expect(localDateOf(instant, KOLKATA)).toBe('2026-10-08');
    expect(localDateOf(instant, BOGOTA)).toBe('2026-10-07');
  });
});

describe('offsetMinutesAt', () => {
  it('reads fixed, half-hour and daylight-saving offsets', () => {
    expect(offsetMinutesAt(new Date('2026-07-01T12:00:00Z'), BOGOTA)).toBe(-300);
    expect(offsetMinutesAt(new Date('2026-07-01T12:00:00Z'), KOLKATA)).toBe(330);
    expect(offsetMinutesAt(new Date('2026-01-15T12:00:00Z'), NEW_YORK)).toBe(-300);
    expect(offsetMinutesAt(new Date('2026-07-15T12:00:00Z'), NEW_YORK)).toBe(-240);
  });
});

describe('startOfLocalDay and localDayRange', () => {
  it("starts Bogotá's day at 05:00 UTC", () => {
    expect(startOfLocalDay('2026-10-07', BOGOTA).toISOString()).toBe('2026-10-07T05:00:00.000Z');
    const { start, end } = localDayRange('2026-10-07', BOGOTA);
    expect(end.getTime() - start.getTime()).toBe(24 * HOUR_MS);
  });

  it('spans 23 hours on the day New York springs forward', () => {
    const { start, end } = localDayRange('2026-03-08', NEW_YORK);
    expect(start.toISOString()).toBe('2026-03-08T05:00:00.000Z');
    expect(end.toISOString()).toBe('2026-03-09T04:00:00.000Z');
    expect(end.getTime() - start.getTime()).toBe(23 * HOUR_MS);
  });

  it('refuses a day that does not exist', () => {
    expect(() => startOfLocalDay('2026-02-30', BOGOTA)).toThrow(RangeError);
  });
});

describe('calendar days', () => {
  it('validates YYYY-MM-DD days', () => {
    expect(isLocalDate('2026-02-28')).toBe(true);
    expect(isLocalDate('2028-02-29')).toBe(true);
    expect(isLocalDate('2026-02-29')).toBe(false);
    expect(isLocalDate('2026-2-1')).toBe(false);
  });

  it('moves and counts days across months and years', () => {
    expect(addLocalDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addLocalDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(localDaysBetween('2026-01-01', '2026-12-31')).toBe(364);
  });

  it('gives the month range, leap years included', () => {
    expect(localMonthRange(2028, 1)).toEqual({ from: '2028-02-01', to: '2028-02-29' });
    expect(localMonthRange(2026, 11)).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  it('numbers the week from Monday', () => {
    expect(dayOfWeekOf('2026-11-02')).toBe(1);
    expect(dayOfWeekOf('2026-11-08')).toBe(7);
    expect(mondayOf('2026-11-08')).toBe('2026-11-02');
    expect(mondayOf('2026-11-02')).toBe('2026-11-02');
  });
});

describe('presentation', () => {
  it('formats an instant in the zone it is given', () => {
    const instant = '2026-10-08T03:00:00Z';
    expect(formatInstant(instant, BOGOTA, { day: 'numeric', month: 'numeric' })).toBe('7/10');
    expect(formatInstant(instant, KOLKATA, { day: 'numeric', month: 'numeric' })).toBe('8/10');
  });

  it("reads a @db.Date column's calendar day, never the previous evening", () => {
    expect(calendarDay('2026-10-07T00:00:00.000Z')).toBe('2026-10-07');
    expect(formatCalendarDay('2026-10-07T00:00:00.000Z', { day: 'numeric' })).toBe('7');
  });
});
