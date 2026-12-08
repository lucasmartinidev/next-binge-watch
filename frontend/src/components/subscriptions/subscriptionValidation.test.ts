import { describe, expect, it } from 'vitest';
import { EN_DICTIONARY, type TranslationKey } from '@/i18n/en';
import {
  formatBrlCurrency,
  formatCalendarDate,
  parsePriceInput,
  validateInactivateDate,
  validateSubscriptionForm,
} from './subscriptionValidation';

const t = (key: TranslationKey) => EN_DICTIONARY[key];
const TODAY = '2026-12-07';

describe('subscriptionValidation frontend helpers', () => {
  it('formats calendar dates and BRL currency safely across locales', () => {
    expect(formatCalendarDate('2026-01-15', 'en')).toContain('2026');
    expect(formatCalendarDate('bad', 'en')).toBe('bad');
    expect(formatBrlCurrency(75.9, 'pt-BR')).toMatch(/R\$\s?75,90/);
    expect(formatBrlCurrency(75.9, 'en')).toMatch(/R\$\s?75\.90/);
  });

  it('parses valid prices and rejects negative, overflow, or >2-decimal inputs', () => {
    expect(parsePriceInput('')).toBeNull();
    expect(parsePriceInput('55,90')).toBe(55.9);
    expect(parsePriceInput('0')).toBe(0);
    expect(parsePriceInput('-1')).toBe('invalid');
    expect(parsePriceInput('19.999')).toBe('invalid');
    expect(parsePriceInput('100000000')).toBe('invalid');
  });

  it('validates future dates, date ordering, price, and notes limits', () => {
    const base = { streamingServiceId: 's1', startDate: '2026-03-01', endDate: '', renewalPeriod: 'monthly' as const, price: '', notes: '' };
    const ctx = { isEditing: false, isAlreadyInactive: false, today: TODAY };
    expect(validateSubscriptionForm({ ...base, startDate: '' }, ctx, t)).toBe(t('subscriptionsErrorStartRequired'));
    expect(validateSubscriptionForm({ ...base, startDate: '2026-12-08' }, ctx, t)).toBe(t('subscriptionsErrorFutureStart'));
    expect(validateSubscriptionForm({ ...base, endDate: '2026-12-08' }, ctx, t)).toBe(t('subscriptionsErrorFutureEnd'));
    expect(validateSubscriptionForm({ ...base, price: '9.999' }, ctx, t)).toBe(t('subscriptionsErrorPriceInvalid'));
    expect(validateSubscriptionForm({ ...base, notes: 'x'.repeat(501) }, ctx, t)).toBe(t('subscriptionsErrorNotesTooLong'));
    expect(validateInactivateDate('', { startDate: '2026-03-01', today: TODAY }, t)).toBe(t('subscriptionsErrorEndRequired'));
    expect(validateInactivateDate('2026-12-08', { startDate: '2026-03-01', today: TODAY }, t)).toBe(t('subscriptionsErrorFutureEnd'));
  });
});
