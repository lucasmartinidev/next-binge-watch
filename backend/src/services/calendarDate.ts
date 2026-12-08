import { loadTimezoneConfig } from '../config/timezoneConfig';

const CALENDAR_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MIN_YEAR = 1000;

export function parseCalendarDate(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const match = CALENDAR_DATE_REGEX.exec(value);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < MIN_YEAR) {
    return null;
  }
  const candidate = new Date(Date.UTC(year, month - 1, day));
  const matchesCalendar =
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day;
  return matchesCalendar ? value : null;
}

export function getTodayCalendarDate(
  now: Date = new Date(),
  timeZone: string = loadTimezoneConfig(),
): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = parts.find((part) => part.type === 'year')?.value ?? '';
  const month = parts.find((part) => part.type === 'month')?.value ?? '';
  const day = parts.find((part) => part.type === 'day')?.value ?? '';
  return `${year}-${month}-${day}`;
}
