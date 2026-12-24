import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EN_DICTIONARY } from '@/i18n/en';
import { I18nContext } from '@/i18n/i18nContextValue';
import * as availabilityApi from '@/services/seriesAvailabilityApi';
import * as streamingServiceApi from '@/services/streamingServiceApi';
import type { SeriesStreamingAvailability } from '@/types/seriesAvailability';
import { useSeriesAvailability } from './useSeriesAvailability';

const ENTRY: SeriesStreamingAvailability = {
  id: 'entry-1',
  seriesId: 169,
  streamingServiceId: 'svc-1',
  service: { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, isActive: true },
  countryCode: 'BR',
  availableFrom: null,
  availableTo: null,
  dubbedLanguages: [],
  subtitleLanguages: [],
  subtitledOnly: false,
  availabilityStatus: 'current',
  isSubscribed: true,
  canManage: true,
  createdByUsername: 'lucas',
  createdAt: '',
  updatedAt: '',
};

const INITIAL_ENTRIES: SeriesStreamingAvailability[] = [ENTRY];
const I18N_VALUE = {
  locale: 'en' as const,
  dictionary: EN_DICTIONARY,
  setLocale: () => Promise.resolve(),
  t: (key: keyof typeof EN_DICTIONARY) => EN_DICTIONARY[key],
};

function wrapper({ children }: { children: ReactNode }) {
  return <I18nContext.Provider value={I18N_VALUE}>{children}</I18nContext.Provider>;
}

describe('useSeriesAvailability', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hydrates initial entries without fetching, lazy-loads catalog services, and syncs CRUD mutations', async () => {
    const listSpy = vi.spyOn(availabilityApi, 'listSeriesAvailability').mockResolvedValue([ENTRY]);
    const servicesSpy = vi.spyOn(streamingServiceApi, 'listActiveStreamingServices').mockResolvedValue([
      { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' },
    ]);
    const createSpy = vi.spyOn(availabilityApi, 'createSeriesAvailability').mockResolvedValue(ENTRY);
    const updateSpy = vi.spyOn(availabilityApi, 'updateSeriesAvailability').mockResolvedValue({ ...ENTRY, countryCode: 'US' });
    const deleteSpy = vi.spyOn(availabilityApi, 'deleteSeriesAvailability').mockResolvedValue(undefined);
    const { result } = renderHook(() => useSeriesAvailability({ seriesId: 169, initialEntries: INITIAL_ENTRIES, isAuthenticated: true }), { wrapper });
    expect(result.current.entries).toEqual([ENTRY]);
    expect(listSpy).not.toHaveBeenCalled();
    expect(servicesSpy).not.toHaveBeenCalled();
    await act(async () => { await result.current.loadServiceOptions(); });
    expect(servicesSpy).toHaveBeenCalledTimes(1);
    await act(async () => { await result.current.loadServiceOptions(); });
    expect(servicesSpy).toHaveBeenCalledTimes(1);
    await act(async () => { await result.current.createEntry({ streamingServiceId: 'svc-1', countryCode: 'BR' }); });
    expect(createSpy).toHaveBeenCalledTimes(1);
    await act(async () => { await result.current.updateEntry('entry-1', { countryCode: 'US' }); });
    expect(updateSpy).toHaveBeenCalledWith({ seriesId: 169, entryId: 'entry-1' }, { countryCode: 'US' }, 'en');
    await act(async () => { await result.current.deleteEntry('entry-1'); });
    expect(deleteSpy).toHaveBeenCalledWith(169, 'entry-1', 'en');
    expect(listSpy).toHaveBeenCalledTimes(3);
  });

  it('resets locally mutated entries when navigating to a different seriesId with empty initialEntries', async () => {
    const empty: SeriesStreamingAvailability[] = [];
    vi.spyOn(availabilityApi, 'createSeriesAvailability').mockResolvedValue(ENTRY);
    vi.spyOn(availabilityApi, 'listSeriesAvailability').mockResolvedValue([ENTRY]);
    const { result, rerender } = renderHook(
      ({ seriesId, initialEntries }: { seriesId: number; initialEntries: SeriesStreamingAvailability[] }) =>
        useSeriesAvailability({ seriesId, initialEntries, isAuthenticated: true }),
      { initialProps: { seriesId: 169, initialEntries: empty }, wrapper },
    );
    await act(async () => { await result.current.createEntry({ streamingServiceId: 'svc-1', countryCode: 'BR' }); });
    expect(result.current.entries).toEqual([ENTRY]);
    rerender({ seriesId: 82, initialEntries: empty });
    expect(result.current.entries).toEqual([]);
  });
});
