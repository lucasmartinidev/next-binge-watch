import { describe, expect, it } from 'vitest';
import type { StreamingService } from '@/types/streamingService';
import type { SeriesWatchStreaming } from '@/types/watchStreaming';
import type { WatchlistItem } from '@/types/watchlist';
import {
  buildWatchStreamingPayload,
  collectFilterServiceOptions,
  filterWatchlistByStreaming,
  groupCatalogServicesBySubscription,
  validateWatchStreamingForm,
} from './watchStreamingUtils';

const NETFLIX: StreamingService = {
  id: 's-netflix', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '',
};
const MAX_SVC: StreamingService = {
  id: 's-max', name: 'Max', websiteUrl: 'https://max.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '',
};
const ARCHIVED: StreamingService = {
  id: 's-old', name: 'OldTV', websiteUrl: 'https://old.example', logoUrl: null, countries: [], isActive: false, createdAt: '', updatedAt: '',
};

function makeEntry(service: StreamingService, isSubscribed: boolean): SeriesWatchStreaming {
  return {
    id: `entry-${service.id}`, seriesId: 1, streamingServiceId: service.id, service,
    isSubscribed, watchStatus: 'watching', startedAt: '2026-12-01', finishedAt: null, createdAt: '', updatedAt: '',
  };
}

function makeItem(seriesId: number, entries: SeriesWatchStreaming[]): WatchlistItem {
  return {
    seriesId, name: `Show ${seriesId}`, localizedName: null, imageUrl: null, status: 'watching',
    genres: [], rating: 8, watchedEpisodes: 1, totalEpisodes: 10, progressPercent: 10,
    nextEpisode: null, lists: [], watchStreamings: entries, tvmazeUrl: 'https://tvmaze.com', updatedAt: '',
  };
}

describe('watchStreamingUtils (UT-08)', () => {
  it('groups catalog services with active subscriptions first', () => {
    const grouped = groupCatalogServicesBySubscription([NETFLIX, MAX_SVC], ['s-max']);
    expect(grouped.subscribed.map((s) => s.id)).toEqual(['s-max']);
    expect(grouped.other.map((s) => s.id)).toEqual(['s-netflix']);
  });

  it('validates status-dependent dates and builds normalized payloads', () => {
    expect(validateWatchStreamingForm({ streamingServiceId: '', watchStatus: 'want_to_watch', startedAt: '', finishedAt: '' }, '2026-12-08')).toBe('watchStreamingsErrorServiceRequired');
    expect(validateWatchStreamingForm({ streamingServiceId: 's-netflix', watchStatus: 'want_to_watch', startedAt: '2027-01-10', finishedAt: '' }, '2026-12-08')).toBeNull();
    expect(validateWatchStreamingForm({ streamingServiceId: 's-netflix', watchStatus: 'watching', startedAt: '', finishedAt: '' }, '2026-12-08')).toBe('watchStreamingsErrorStartedRequired');
    expect(validateWatchStreamingForm({ streamingServiceId: 's-netflix', watchStatus: 'watching', startedAt: '2026-12-09', finishedAt: '' }, '2026-12-08')).toBe('watchStreamingsErrorFutureStarted');
    expect(validateWatchStreamingForm({ streamingServiceId: 's-netflix', watchStatus: 'watched', startedAt: '2026-12-05', finishedAt: '2026-12-04' }, '2026-12-08')).toBe('watchStreamingsErrorFinishedBeforeStarted');
    expect(validateWatchStreamingForm({ streamingServiceId: 's-netflix', watchStatus: 'watched', startedAt: '2026-12-05', finishedAt: '2026-12-08' }, '2026-12-08')).toBeNull();
    expect(buildWatchStreamingPayload({ streamingServiceId: 's-netflix', watchStatus: 'want_to_watch', startedAt: '', finishedAt: '2026-12-01' })).toEqual({
      streamingServiceId: 's-netflix', watchStatus: 'want_to_watch', startedAt: null, finishedAt: null,
    });
  });

  it('filters WatchlistItem[] cleanly by all filter modes and collects catalog plus historical services', () => {
    const items = [
      makeItem(1, [makeEntry(NETFLIX, true)]),
      makeItem(2, [makeEntry(ARCHIVED, false)]),
      makeItem(3, []),
    ];
    expect(filterWatchlistByStreaming(items, 'all').map((i) => i.seriesId)).toEqual([1, 2, 3]);
    expect(filterWatchlistByStreaming(items, 'subscribed').map((i) => i.seriesId)).toEqual([1]);
    expect(filterWatchlistByStreaming(items, 'unlinked').map((i) => i.seriesId)).toEqual([3]);
    expect(filterWatchlistByStreaming(items, 'service:s-old').map((i) => i.seriesId)).toEqual([2]);
    expect(collectFilterServiceOptions(items, [NETFLIX, MAX_SVC]).map((s) => s.name)).toEqual(['Max', 'Netflix', 'OldTV']);
  });
});
