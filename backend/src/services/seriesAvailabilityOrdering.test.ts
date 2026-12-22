import { describe, expect, it } from 'vitest';
import type { StoredSeriesAvailability } from '../types/seriesAvailability';
import {
  canManageAvailability,
  deriveAvailabilityStatus,
  presentSeriesAvailability,
  sortSeriesAvailability,
} from './seriesAvailabilityOrdering';

function makeStored(overrides: Partial<StoredSeriesAvailability>): StoredSeriesAvailability {
  const name = overrides.service?.name ?? 'Netflix';
  return {
    id: overrides.id ?? 'e-1',
    seriesId: 169,
    streamingServiceId: overrides.streamingServiceId ?? 'svc-1',
    service: overrides.service ?? { id: 'svc-1', name, websiteUrl: 'https://netflix.com', logoUrl: null, isActive: true },
    countryCode: 'BR',
    availableFrom: null,
    availableTo: null,
    dubbedLanguages: [],
    subtitleLanguages: [],
    subtitledOnly: false,
    isSubscribed: false,
    createdByUserId: 'u-1',
    createdByUsername: 'creator',
    createdAt: '2026-12-08T00:00:00.000Z',
    updatedAt: '2026-12-08T00:00:00.000Z',
    ...overrides,
  };
}

describe('seriesAvailabilityOrdering (UT-02)', () => {
  it('derives current, upcoming, and past statuses cleanly against today', () => {
    expect(deriveAvailabilityStatus({ availableFrom: null, availableTo: null }, '2026-12-08')).toBe('current');
    expect(deriveAvailabilityStatus({ availableFrom: '2026-12-08', availableTo: '2026-12-08' }, '2026-12-08')).toBe('current');
    expect(deriveAvailabilityStatus({ availableFrom: '2026-12-09', availableTo: null }, '2026-12-08')).toBe('upcoming');
    expect(deriveAvailabilityStatus({ availableFrom: '2023-01-01', availableTo: '2026-12-07' }, '2026-12-08')).toBe('past');
  });

  it('computes canManage for anonymous, standard user, creator, and admin', () => {
    expect(canManageAvailability('u-1', undefined)).toBe(false);
    expect(canManageAvailability('u-1', { id: 'u-2', role: 'USER' })).toBe(false);
    expect(canManageAvailability('u-1', { id: 'u-1', role: 'USER' })).toBe(true);
    expect(canManageAvailability(null, { id: 'u-1', role: 'USER' })).toBe(false);
    expect(canManageAvailability(null, { id: 'a-1', role: 'ADMIN' })).toBe(true);
  });

  it('sorts current (subscribed first, then leaving soonest) -> upcoming (soonest) -> past (latest) without mutating input', () => {
    const viewer = { id: 'u-1', role: 'USER' as const };
    const items = [
      makeStored({ id: 'past-old', availableFrom: '2020-01-01', availableTo: '2022-01-01', service: { id: 's1', name: 'Viki', websiteUrl: 'https://viki.com', logoUrl: null, isActive: true } }),
      makeStored({ id: 'up-later', availableFrom: '2027-03-01', service: { id: 's2', name: 'Max', websiteUrl: 'https://max.com', logoUrl: null, isActive: true } }),
      makeStored({ id: 'cur-other', isSubscribed: false, availableTo: '2026-12-20', service: { id: 's3', name: 'Apple TV+', websiteUrl: 'https://tv.apple.com', logoUrl: null, isActive: true } }),
      makeStored({ id: 'cur-sub', isSubscribed: true, availableTo: null, service: { id: 's4', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, isActive: true } }),
      makeStored({ id: 'up-soon', availableFrom: '2027-01-10', service: { id: 's5', name: 'Disney+', websiteUrl: 'https://disneyplus.com', logoUrl: null, isActive: true } }),
      makeStored({ id: 'past-recent', availableFrom: '2023-01-01', availableTo: '2024-06-30', service: { id: 's6', name: 'Globoplay', websiteUrl: 'https://globoplay.globo.com', logoUrl: null, isActive: true } }),
    ].map((row) => presentSeriesAvailability(row, { today: '2026-12-08', viewer }));
    const sorted = sortSeriesAvailability(items);
    expect(sorted.map((item) => item.id)).toEqual(['cur-sub', 'cur-other', 'up-soon', 'up-later', 'past-recent', 'past-old']);
    expect(items[0].id).toBe('past-old');
  });
});
