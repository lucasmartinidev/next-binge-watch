import type { TranslationKey } from '@/i18n/en';
import type { Locale } from '@/types/locale';
import type { RenewalPeriod } from '@/types/subscription';

const MAX_NOTES_LENGTH = 500;
const MAX_PRICE = 99999999.99;
const PRICE_DECIMAL_REGEX = /^\d+(?:\.\d{1,2})?$/;

export type SubscriptionFormValues = {
  streamingServiceId: string;
  startDate: string;
  endDate: string;
  renewalPeriod: RenewalPeriod;
  price: string;
  notes: string;
};

type FormValidationContext = {
  isEditing: boolean;
  isAlreadyInactive: boolean;
  today: string;
};

type DateBounds = {
  startDate: string;
  today: string;
};

export function getLocalTodayDate(): string {
  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatCalendarDate(ymd: string, locale: Locale): string {
  const [year, month, day] = ymd.split('-').map(Number);
  if (!year || !month || !day) return ymd;
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', dateStyle: 'medium' }).format(utcDate);
}

export function formatBrlCurrency(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'pt-BR' ? 'pt-BR' : 'en-US', {
    style: 'currency',
    currency: 'BRL',
  }).format(amount);
}

export function parsePriceInput(raw: string): number | null | 'invalid' {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) return null;
  if (!PRICE_DECIMAL_REGEX.test(normalized)) return 'invalid';
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > MAX_PRICE) return 'invalid';
  return parsed;
}

export function validateInactivateDate(
  endDate: string,
  bounds: DateBounds,
  t: (key: TranslationKey) => string,
): string | null {
  const trimmed = endDate.trim();
  if (!trimmed) return t('subscriptionsErrorEndRequired');
  if (trimmed > bounds.today) return t('subscriptionsErrorFutureEnd');
  if (trimmed < bounds.startDate) return t('subscriptionsErrorEndBeforeStart');
  return null;
}

export function validateSubscriptionForm(
  values: SubscriptionFormValues,
  ctx: FormValidationContext,
  t: (key: TranslationKey) => string,
): string | null {
  if (!ctx.isEditing && !values.streamingServiceId) return t('subscriptionsErrorServiceRequired');
  const start = values.startDate.trim();
  if (!start) return t('subscriptionsErrorStartRequired');
  if (start > ctx.today) return t('subscriptionsErrorFutureStart');
  const end = values.endDate.trim();
  if (ctx.isAlreadyInactive && !end) return t('subscriptionsErrorEndRequired');
  if (end) {
    const endError = validateInactivateDate(end, { startDate: start, today: ctx.today }, t);
    if (endError) return endError;
  }
  if (parsePriceInput(values.price) === 'invalid') return t('subscriptionsErrorPriceInvalid');
  if (values.notes.trim().length > MAX_NOTES_LENGTH) return t('subscriptionsErrorNotesTooLong');
  return null;
}
