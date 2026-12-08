import { AppError } from '../types/error';
import type { RenewalPeriod, SubscriptionStatusFilter } from '../types/subscription';
import { parseCalendarDate } from './calendarDate';

const MAX_PRICE = 99999999.99;
const MAX_NOTES_LENGTH = 500;
const DEFAULT_CURRENCY = 'BRL';
const CURRENCY_REGEX = /^[A-Z]{3}$/;
const PRICE_DECIMAL_REGEX = /^\d+(?:\.\d{1,2})?$/;

export function validateStartDate(raw: unknown, today: string): string {
  const parsed = parseCalendarDate(raw);
  if (!parsed) {
    throw new AppError('VALIDATION_ERROR', 'subscriptions.invalidStartDate');
  }
  if (parsed > today) {
    throw new AppError('VALIDATION_ERROR', 'subscriptions.futureStartDate');
  }
  return parsed;
}

export function validateRequiredEndDate(raw: unknown, startDate: string, today: string): string {
  const parsed = parseCalendarDate(raw);
  if (!parsed) {
    throw new AppError('VALIDATION_ERROR', 'subscriptions.invalidEndDate');
  }
  if (parsed > today) {
    throw new AppError('VALIDATION_ERROR', 'subscriptions.futureEndDate');
  }
  if (parsed < startDate) {
    throw new AppError('VALIDATION_ERROR', 'subscriptions.endDateBeforeStart');
  }
  return parsed;
}

export function validateOptionalEndDate(raw: unknown, startDate: string, today: string): string | null {
  if (raw === undefined || raw === null || (typeof raw === 'string' && !raw.trim())) {
    return null;
  }
  return validateRequiredEndDate(raw, startDate, today);
}

export function validateRenewalPeriod(raw: unknown): RenewalPeriod {
  if (raw === 'monthly' || raw === 'yearly') {
    return raw;
  }
  throw new AppError('VALIDATION_ERROR', 'subscriptions.invalidRenewalPeriod');
}

export function validateOptionalPrice(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === '') {
    return null;
  }
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0 || raw > MAX_PRICE) {
    throw new AppError('VALIDATION_ERROR', 'subscriptions.invalidPrice');
  }
  if (!PRICE_DECIMAL_REGEX.test(String(raw))) {
    throw new AppError('VALIDATION_ERROR', 'subscriptions.invalidPrice');
  }
  return raw === 0 ? 0 : raw;
}

export function validateCurrency(raw: unknown): string {
  if (raw === undefined) {
    return DEFAULT_CURRENCY;
  }
  const normalized = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  if (!CURRENCY_REGEX.test(normalized)) {
    throw new AppError('VALIDATION_ERROR', 'subscriptions.invalidCurrency');
  }
  return normalized;
}

export function validateNotes(raw: unknown): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  if (typeof raw !== 'string') {
    throw new AppError('VALIDATION_ERROR', 'subscriptions.notesTooLong');
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.length > MAX_NOTES_LENGTH) {
    throw new AppError('VALIDATION_ERROR', 'subscriptions.notesTooLong');
  }
  return trimmed;
}

export function validateSubscriptionStatusFilter(raw: unknown): SubscriptionStatusFilter {
  if (raw === undefined || raw === '') {
    return 'all';
  }
  if (raw === 'all' || raw === 'active' || raw === 'inactive') {
    return raw;
  }
  throw new AppError('VALIDATION_ERROR', 'subscriptions.invalidStatusFilter');
}
