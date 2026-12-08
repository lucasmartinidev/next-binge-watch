import { describe, expect, it } from 'vitest';
import { AppError } from '../types/error';
import {
  parseOptionalAvailabilityDate,
  validateAvailabilityDateOrder,
  validateCountryCode,
  validateCreateSeriesAvailabilityPayload,
} from './seriesAvailabilityValidation';

const SVC_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('seriesAvailabilityValidation (UT-01)', () => {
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

  it('rejects availableTo < availableFrom and validates full create payload', () => {
    expect(() => validateAvailabilityDateOrder('2026-06-01', '2026-05-31')).toThrowError(
      expect.objectContaining({ messageKey: 'seriesAvailability.availableToBeforeFrom' }),
    );
    expect(() => validateAvailabilityDateOrder('2026-06-01', '2026-06-01')).not.toThrow();
    expect(validateCreateSeriesAvailabilityPayload({ streamingServiceId: SVC_ID, availableTo: '2027-06-30' })).toEqual({
      streamingServiceId: SVC_ID, countryCode: 'BR', availableFrom: null, availableTo: '2027-06-30',
    });
  });
});
