import type { AudioLanguageCode } from '../types/audioPreference';
import { AppError } from '../types/error';
import { validateLanguageCodeList, validateSubtitledOnlyConsistency } from './audioPreferenceValidation';
import { parseCalendarDate } from './calendarDate';
import { validateUuid } from './userValidation';

const DEFAULT_COUNTRY_CODE = 'BR';
const COUNTRY_CODE_REGEX = /^[A-Z]{2}$/;

export type ValidatedCreateSeriesAvailability = {
  streamingServiceId: string;
  countryCode: string;
  availableFrom: string | null;
  availableTo: string | null;
  dubbedLanguages: AudioLanguageCode[];
  subtitleLanguages: AudioLanguageCode[];
  subtitledOnly: boolean;
};

export function validateCountryCode(raw: unknown, allowDefault = true): string {
  if (raw === undefined || raw === null) {
    if (allowDefault) return DEFAULT_COUNTRY_CODE;
    throw new AppError('VALIDATION_ERROR', 'seriesAvailability.invalidCountryCode');
  }
  if (typeof raw !== 'string' || !COUNTRY_CODE_REGEX.test(raw)) {
    throw new AppError('VALIDATION_ERROR', 'seriesAvailability.invalidCountryCode');
  }
  return raw;
}

export function parseOptionalAvailabilityDate(
  raw: unknown,
  invalidKey: 'seriesAvailability.invalidAvailableFrom' | 'seriesAvailability.invalidAvailableTo',
): string | null {
  if (raw === undefined || raw === null || (typeof raw === 'string' && !raw.trim())) {
    return null;
  }
  const parsed = parseCalendarDate(raw);
  if (!parsed) {
    throw new AppError('VALIDATION_ERROR', invalidKey);
  }
  return parsed;
}

export function validateAvailabilityDateOrder(availableFrom: string | null, availableTo: string | null): void {
  if (availableFrom !== null && availableTo !== null && availableTo < availableFrom) {
    throw new AppError('VALIDATION_ERROR', 'seriesAvailability.availableToBeforeFrom');
  }
}

export function validateSubtitledOnlyFlag(raw: unknown): boolean | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== 'boolean') {
    throw new AppError('VALIDATION_ERROR', 'seriesAvailability.invalidUpdate');
  }
  return raw;
}

export function validateCreateSeriesAvailabilityPayload(raw: unknown): ValidatedCreateSeriesAvailability {
  if (typeof raw !== 'object' || raw === null) {
    throw new AppError('VALIDATION_ERROR', 'seriesAvailability.invalidUpdate');
  }
  const obj = raw as Record<string, unknown>;
  const streamingServiceId = validateUuid(obj.streamingServiceId);
  const countryCode = validateCountryCode(obj.countryCode, true);
  const availableFrom = parseOptionalAvailabilityDate(obj.availableFrom, 'seriesAvailability.invalidAvailableFrom');
  const availableTo = parseOptionalAvailabilityDate(obj.availableTo, 'seriesAvailability.invalidAvailableTo');
  validateAvailabilityDateOrder(availableFrom, availableTo);
  const dubbedLanguages = validateLanguageCodeList(obj.dubbedLanguages) ?? [];
  const subtitleLanguages = validateLanguageCodeList(obj.subtitleLanguages) ?? [];
  const subtitledOnly = validateSubtitledOnlyFlag(obj.subtitledOnly) ?? false;
  validateSubtitledOnlyConsistency(subtitledOnly, dubbedLanguages);
  return { streamingServiceId, countryCode, availableFrom, availableTo, dubbedLanguages, subtitleLanguages, subtitledOnly };
}
