import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_APP_TIMEZONE, loadTimezoneConfig } from '../config/timezoneConfig';
import { getTodayCalendarDate, parseCalendarDate } from './calendarDate';

describe('timezoneConfig & calendarDate (UT-01)', () => {
  const originalTimezone = process.env.APP_TIMEZONE;

  afterEach(() => {
    if (originalTimezone === undefined) {
      delete process.env.APP_TIMEZONE;
      return;
    }
    process.env.APP_TIMEZONE = originalTimezone;
  });

  it('defaults APP_TIMEZONE to America/Sao_Paulo and validates custom IANA zones', () => {
    delete process.env.APP_TIMEZONE;
    expect(loadTimezoneConfig()).toBe(DEFAULT_APP_TIMEZONE);
    process.env.APP_TIMEZONE = '   ';
    expect(loadTimezoneConfig()).toBe(DEFAULT_APP_TIMEZONE);
    process.env.APP_TIMEZONE = 'America/New_York';
    expect(loadTimezoneConfig()).toBe('America/New_York');
    process.env.APP_TIMEZONE = 'Mars/Olympus';
    expect(() => loadTimezoneConfig()).toThrow('APP_TIMEZONE must be a valid IANA time zone: Mars/Olympus');
  });

  it('validates real YYYY-MM-DD calendar dates and rejects invalid or timestamp strings', () => {
    expect(parseCalendarDate('2024-02-29')).toBe('2024-02-29');
    expect(parseCalendarDate('2026-12-07')).toBe('2026-12-07');
    expect(parseCalendarDate('2026-02-30')).toBeNull();
    expect(parseCalendarDate('2025-02-29')).toBeNull();
    expect(parseCalendarDate('2026-13-01')).toBeNull();
    expect(parseCalendarDate('0999-01-01')).toBeNull();
    expect(parseCalendarDate('2026-12-07T00:00:00.000Z')).toBeNull();
    expect(parseCalendarDate(null)).toBeNull();
  });

  it('computes today in America/Sao_Paulo even when UTC has rolled into the next day at 22:30 BRT', () => {
    const lateEveningBrt = new Date('2026-12-08T01:30:00.000Z');
    expect(getTodayCalendarDate(lateEveningBrt, 'America/Sao_Paulo')).toBe('2026-12-07');
    expect(getTodayCalendarDate(lateEveningBrt, 'UTC')).toBe('2026-12-08');
  });
});
