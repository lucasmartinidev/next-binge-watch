import { describe, expect, it } from 'vitest';
import { AppError } from '../types/error';
import {
  validateCurrency,
  validateNotes,
  validateOptionalEndDate,
  validateOptionalPrice,
  validateRenewalPeriod,
  validateRequiredEndDate,
  validateStartDate,
  validateSubscriptionStatusFilter,
} from './subscriptionValidation';

const TODAY = '2026-12-07';

describe('subscriptionValidation date rules (UT-02)', () => {
  it('validates startDate against calendar validity and today upper bound', () => {
    expect(validateStartDate('2026-01-15', TODAY)).toBe('2026-01-15');
    expect(validateStartDate(TODAY, TODAY)).toBe(TODAY);
    expect(() => validateStartDate('2026-02-30', TODAY)).toThrowError(
      new AppError('VALIDATION_ERROR', 'subscriptions.invalidStartDate'),
    );
    expect(() => validateStartDate('2026-12-08', TODAY)).toThrowError(
      new AppError('VALIDATION_ERROR', 'subscriptions.futureStartDate'),
    );
  });

  it('validates optional and required endDate bounds against startDate and today', () => {
    expect(validateOptionalEndDate(undefined, '2026-01-15', TODAY)).toBeNull();
    expect(validateOptionalEndDate('', '2026-01-15', TODAY)).toBeNull();
    expect(validateOptionalEndDate('2026-06-01', '2026-01-15', TODAY)).toBe('2026-06-01');
    expect(validateRequiredEndDate('2026-01-15', '2026-01-15', TODAY)).toBe('2026-01-15');
    expect(() => validateRequiredEndDate(null, '2026-01-15', TODAY)).toThrowError(
      new AppError('VALIDATION_ERROR', 'subscriptions.invalidEndDate'),
    );
    expect(() => validateRequiredEndDate('2026-12-08', '2026-01-15', TODAY)).toThrowError(
      new AppError('VALIDATION_ERROR', 'subscriptions.futureEndDate'),
    );
    expect(() => validateRequiredEndDate('2026-01-14', '2026-01-15', TODAY)).toThrowError(
      new AppError('VALIDATION_ERROR', 'subscriptions.endDateBeforeStart'),
    );
  });
});

describe('subscriptionValidation field rules (UT-03)', () => {
  it('validates renewalPeriod, optional price, and currency', () => {
    expect(validateRenewalPeriod('monthly')).toBe('monthly');
    expect(validateRenewalPeriod('yearly')).toBe('yearly');
    expect(() => validateRenewalPeriod('weekly')).toThrowError(
      new AppError('VALIDATION_ERROR', 'subscriptions.invalidRenewalPeriod'),
    );
    expect(validateOptionalPrice(undefined)).toBeNull();
    expect(validateOptionalPrice('')).toBeNull();
    expect(validateOptionalPrice(0)).toBe(0);
    expect(validateOptionalPrice(-0)).toBe(0);
    expect(validateOptionalPrice(55.9)).toBe(55.9);
    expect(() => validateOptionalPrice(-1)).toThrowError(AppError);
    expect(() => validateOptionalPrice(19.999)).toThrowError(AppError);
    expect(() => validateOptionalPrice('55.9')).toThrowError(AppError);
    expect(validateCurrency(undefined)).toBe('BRL');
    expect(validateCurrency('usd')).toBe('USD');
    expect(() => validateCurrency('US')).toThrowError(
      new AppError('VALIDATION_ERROR', 'subscriptions.invalidCurrency'),
    );
    expect(() => validateCurrency(123)).toThrowError(AppError);
  });

  it('normalizes optional notes and validates subscription status filter', () => {
    expect(validateNotes(undefined)).toBeNull();
    expect(validateNotes('   ')).toBeNull();
    expect(validateNotes('  Standard plan  ')).toBe('Standard plan');
    expect(validateNotes('a'.repeat(500))).toBe('a'.repeat(500));
    expect(() => validateNotes('a'.repeat(501))).toThrowError(
      new AppError('VALIDATION_ERROR', 'subscriptions.notesTooLong'),
    );
    expect(() => validateNotes(123)).toThrowError(AppError);
    expect(validateSubscriptionStatusFilter(undefined)).toBe('all');
    expect(validateSubscriptionStatusFilter('')).toBe('all');
    expect(validateSubscriptionStatusFilter('active')).toBe('active');
    expect(validateSubscriptionStatusFilter('inactive')).toBe('inactive');
    expect(() => validateSubscriptionStatusFilter('paused')).toThrowError(
      new AppError('VALIDATION_ERROR', 'subscriptions.invalidStatusFilter'),
    );
  });
});
