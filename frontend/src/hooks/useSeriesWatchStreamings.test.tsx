import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import * as streamingServiceApi from '@/services/streamingServiceApi';
import * as subscriptionApi from '@/services/subscriptionApi';
import * as watchStreamingApi from '@/services/watchStreamingApi';
import { useSeriesWatchStreamings } from './useSeriesWatchStreamings';

function wrapper({ children }: { children: ReactNode }) {
  return <I18nProvider>{children}</I18nProvider>;
}

const SERVICE = {
  id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '',
};
const ENTRY = {
  id: 'ent-1', seriesId: 10, streamingServiceId: 'svc-1', service: SERVICE, isSubscribed: true,
  watchStatus: 'watching' as const, startedAt: '2026-12-01', finishedAt: null, createdAt: '', updatedAt: '',
};
const EMPTY_SUBS = {
  subscriptions: [],
  summary: { activeCount: 0, inactiveCount: 0, pricedActiveCount: 0, unpricedActiveCount: 0, estimatedMonthlySpend: 0, currency: 'BRL' as const, activeServiceIds: ['svc-1'] },
};

describe('useSeriesWatchStreamings', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(streamingServiceApi, 'listActiveStreamingServices').mockResolvedValue([SERVICE]);
    vi.spyOn(subscriptionApi, 'listSubscriptions').mockResolvedValue(EMPTY_SUBS);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('skips fetching when disabled and avoids entries lookup when untracked', async () => {
    const listSpy = vi.spyOn(watchStreamingApi, 'listSeriesWatchStreamings').mockResolvedValue([ENTRY]);
    const disabled = renderHook(() => useSeriesWatchStreamings({ seriesId: 10, enabled: false, inWatchlist: false }), { wrapper });
    expect(disabled.result.current.loading).toBe(false);
    expect(listSpy).not.toHaveBeenCalled();
    const untracked = renderHook(() => useSeriesWatchStreamings({ seriesId: 10, enabled: true, inWatchlist: false }), { wrapper });
    await waitFor(() => expect(untracked.result.current.services).toEqual([SERVICE]));
    expect(untracked.result.current.activeServiceIds).toEqual(['svc-1']);
    expect(listSpy).not.toHaveBeenCalled();
  });

  it('loads tracked entries and executes create, update, and delete mutations cleanly', async () => {
    const listSpy = vi.spyOn(watchStreamingApi, 'listSeriesWatchStreamings').mockResolvedValue([ENTRY]);
    vi.spyOn(watchStreamingApi, 'createSeriesWatchStreaming').mockResolvedValue(ENTRY);
    vi.spyOn(watchStreamingApi, 'updateSeriesWatchStreaming').mockResolvedValue({ ...ENTRY, watchStatus: 'watched', finishedAt: '2026-12-07' });
    const delSpy = vi.spyOn(watchStreamingApi, 'deleteSeriesWatchStreaming').mockResolvedValue(undefined);
    const { result } = renderHook(() => useSeriesWatchStreamings({ seriesId: 10, enabled: true, inWatchlist: true }), { wrapper });
    await waitFor(() => expect(result.current.entries).toEqual([ENTRY]));
    await act(async () => {
      await result.current.createEntry({ streamingServiceId: 'svc-1', watchStatus: 'watching', startedAt: '2026-12-01' });
      await result.current.updateEntry('ent-1', { watchStatus: 'watched', finishedAt: '2026-12-07' });
      await result.current.deleteEntry('ent-1');
    });
    expect(delSpy).toHaveBeenCalledWith(10, 'ent-1', expect.any(String));
    expect(listSpy.mock.calls.length).toBeGreaterThanOrEqual(4);
  });
});
