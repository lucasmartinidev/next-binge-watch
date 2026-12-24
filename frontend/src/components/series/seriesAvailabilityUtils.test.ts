import { describe, expect, it } from 'vitest';
import type { AvailabilityStatus, SeriesStreamingAvailability } from '@/types/seriesAvailability';
import {
  formatAvailabilityDate,
  isLeavingInFuture,
  normalizeCountryCodeInput,
  partitionSeriesAvailability,
  resolveAvailabilityErrorTarget,
  validateSeriesAvailabilityForm,
} from './seriesAvailabilityUtils';

function makeEntry(id: string, availabilityStatus: AvailabilityStatus, availableTo: string | null): SeriesStreamingAvailability {
  return {
    id,
    seriesId: 169,
    streamingServiceId: 'svc-1',
    service: { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, isActive: true },
    countryCode: 'BR',
    availableFrom: null,
    availableTo,
    dubbedLanguages: [],
    subtitleLanguages: [],
    subtitledOnly: false,
    availabilityStatus,
    isSubscribed: false,
    canManage: false,
    createdByUsername: 'lucas',
    createdAt: '',
    updatedAt: '',
  };
}

describe('seriesAvailabilityUtils (UT-06)', () => {
  it('partitions entries into current, upcoming, and past while preserving order', () => {
    const c1 = makeEntry('c1', 'current', null);
    const c2 = makeEntry('c2', 'current', '2027-01-15');
    const u1 = makeEntry('u1', 'upcoming', null);
    const p1 = makeEntry('p1', 'past', '2025-12-31');
    const result = partitionSeriesAvailability([c1, u1, c2, p1]);
    expect(result.current.map((e) => e.id)).toEqual(['c1', 'c2']);
    expect(result.upcoming.map((e) => e.id)).toEqual(['u1']);
    expect(result.past.map((e) => e.id)).toEqual(['p1']);
    expect(isLeavingInFuture(c1)).toBe(false);
    expect(isLeavingInFuture(c2)).toBe(true);
    expect(isLeavingInFuture(p1)).toBe(false);
  });

  it('normalizes country codes and validates future dates + error conditions', () => {
    expect(normalizeCountryCodeInput(' br ')).toBe('BR');
    expect(validateSeriesAvailabilityForm({ streamingServiceId: '', countryCode: 'BR', availableFrom: '', availableTo: '', dubbedLanguages: [], subtitleLanguages: [], subtitledOnly: false })).toBe('availabilityErrorServiceRequired');
    expect(validateSeriesAvailabilityForm({ streamingServiceId: 'svc-1', countryCode: 'BRA', availableFrom: '', availableTo: '', dubbedLanguages: [], subtitleLanguages: [], subtitledOnly: false })).toBe('availabilityErrorCountryInvalid');
    expect(validateSeriesAvailabilityForm({ streamingServiceId: 'svc-1', countryCode: 'br', availableFrom: '2099-05-10', availableTo: '2099-05-01', dubbedLanguages: [], subtitleLanguages: [], subtitledOnly: false })).toBe('availabilityErrorDateOrder');
    expect(validateSeriesAvailabilityForm({ streamingServiceId: 'svc-1', countryCode: 'us', availableFrom: '2099-05-01', availableTo: '2099-08-01', dubbedLanguages: [], subtitleLanguages: [], subtitledOnly: false })).toBeNull();
    expect(validateSeriesAvailabilityForm({ streamingServiceId: 'svc-1', countryCode: 'BR', availableFrom: '2026-05-01', availableTo: '2026-05-01', dubbedLanguages: [], subtitleLanguages: [], subtitledOnly: false })).toBeNull();
    expect(resolveAvailabilityErrorTarget('availabilityErrorServiceRequired')).toBe('service');
    expect(resolveAvailabilityErrorTarget('availabilityErrorCountryInvalid')).toBe('country');
    expect(resolveAvailabilityErrorTarget('availabilityErrorDateOrder')).toBe('dates');
    expect(resolveAvailabilityErrorTarget(null)).toBeNull();
  });

  it('formats calendar dates cleanly in both en and pt-BR without timezone shift', () => {
    expect(formatAvailabilityDate(null, 'en')).toBe('');
    expect(formatAvailabilityDate('2026-12-08', 'en')).toContain('2026');
    expect(formatAvailabilityDate('2026-12-08', 'en')).toContain('8');
    expect(formatAvailabilityDate('2026-12-08', 'pt-BR')).toContain('2026');
    expect(formatAvailabilityDate('not-a-date', 'en')).toBe('not-a-date');
  });
});
