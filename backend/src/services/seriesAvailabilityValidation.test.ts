import { describe, expect, it } from 'vitest';
import { AppError } from '../types/error';
import type { StoredSeriesAvailability } from '../types/seriesAvailability';
import { buildAvailabilityUpdateTuple } from './seriesAvailabilityUpdateHelper';
import {
  parseOptionalAvailabilityDate,
  validateAvailabilityDateOrder,
  validateCountryCode,
  validateCreateSeriesAvailabilityPayload,
} from './seriesAvailabilityValidation';

const SVC_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('seriesAvailabilityValidation (UT-01, UT-03)', () => {
  it('defaults omitted countryCode to BR and rejects invalid ISO-2 formats', () => {
    expect(validateCountryCode(undefined)).toBe('BR');
    expect(validateCountryCode('US')).toBe('US');
    for (const bad of ['br', 'BRA', '12', '']) {
      expect(() => validateCountryCode(bad)).toThrowError(AppError);
      expect(() => validateCountryCode(bad)).toThrowError(expect.objectContaining({ messageKey: 'seriesAvailability.invalidCountryCode' }));
    }
  });

  it('accepts optional past, present, and future dates and rejects malformed calendar dates', () => {
    expect(parseOptionalAvailabilityDate(undefined, 'seriesAvailability.invalidAvailableFrom')).toBeNull();
    expect(parseOptionalAvailabilityDate('  ', 'seriesAvailability.invalidAvailableFrom')).toBeNull();
    expect(parseOptionalAvailabilityDate('2020-01-01', 'seriesAvailability.invalidAvailableFrom')).toBe('2020-01-01');
    expect(parseOptionalAvailabilityDate('2028-12-31', 'seriesAvailability.invalidAvailableTo')).toBe('2028-12-31');
    expect(() => parseOptionalAvailabilityDate('2026-02-30', 'seriesAvailability.invalidAvailableFrom')).toThrowError(
      expect.objectContaining({ messageKey: 'seriesAvailability.invalidAvailableFrom' }),
    );
    expect(() => parseOptionalAvailabilityDate('01/05/2026', 'seriesAvailability.invalidAvailableTo')).toThrowError(
      expect.objectContaining({ messageKey: 'seriesAvailability.invalidAvailableTo' }),
    );
  });

  it('rejects availableTo < availableFrom and validates full create payload with language defaults', () => {
    expect(() => validateAvailabilityDateOrder('2026-06-01', '2026-05-31')).toThrowError(
      expect.objectContaining({ messageKey: 'seriesAvailability.availableToBeforeFrom' }),
    );
    expect(() => validateAvailabilityDateOrder('2026-06-01', '2026-06-01')).not.toThrow();
    expect(validateCreateSeriesAvailabilityPayload({ streamingServiceId: SVC_ID, availableTo: '2027-06-30' })).toEqual({
      streamingServiceId: SVC_ID,
      countryCode: 'BR',
      availableFrom: null,
      availableTo: '2027-06-30',
      dubbedLanguages: [],
      subtitleLanguages: [],
      subtitledOnly: false,
    });
    expect(
      validateCreateSeriesAvailabilityPayload({
        streamingServiceId: SVC_ID,
        subtitledOnly: true,
        subtitleLanguages: ['pt-BR', 'en', 'pt-BR'],
      }),
    ).toMatchObject({ dubbedLanguages: [], subtitleLanguages: ['pt-BR', 'en'], subtitledOnly: true });
    expect(() =>
      validateCreateSeriesAvailabilityPayload({ streamingServiceId: SVC_ID, subtitledOnly: true, dubbedLanguages: ['pt-BR'] }),
    ).toThrowError(expect.objectContaining({ messageKey: 'seriesAvailability.subtitledOnlyConflict' }));
  });

  it('UT-03: validates partial PATCH consistency against existing dubbedLanguages', () => {
    const existing: StoredSeriesAvailability = {
      id: 'entry-1', seriesId: 169, streamingServiceId: SVC_ID,
      service: { id: SVC_ID, name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, isActive: true },
      countryCode: 'BR', availableFrom: null, availableTo: null,
      dubbedLanguages: ['pt-BR'], subtitleLanguages: ['en'], subtitledOnly: false,
      isSubscribed: false, createdByUserId: 'u1', createdByUsername: 'lucas', createdAt: '', updatedAt: '',
    };
    const actor = { id: 'u1', role: 'USER' as const };
    expect(() =>
      buildAvailabilityUpdateTuple({ seriesId: 169, entryId: 'entry-1', actor, subtitledOnly: true }, existing, SVC_ID),
    ).toThrowError(expect.objectContaining({ messageKey: 'seriesAvailability.subtitledOnlyConflict' }));
    const cleared = buildAvailabilityUpdateTuple(
      { seriesId: 169, entryId: 'entry-1', actor, subtitledOnly: true, dubbedLanguages: [] },
      existing,
      SVC_ID,
    );
    expect(cleared).toMatchObject({ subtitledOnly: true, dubbedLanguages: [], subtitleLanguages: ['en'] });
  });
});
