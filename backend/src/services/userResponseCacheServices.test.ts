import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TvmazeClient } from '../data/tvmazeClient';
import type { UserResponseCacheRepository } from '../data/userResponseCacheRepository';
import type { WatchedEpisodeRepository } from '../data/watchedEpisodeRepository';
import type { WatchlistRepository } from '../data/watchlistRepository';
import { PersonService } from './personService';
import { SearchService } from './searchService';
import { SeriesService } from './seriesService';

function makeUserCacheMock() {
  return {
    getSearch: vi.fn().mockResolvedValue(null),
    upsertSearch: vi.fn().mockResolvedValue(undefined),
    getSeriesProfile: vi.fn().mockResolvedValue(null),
    upsertSeriesProfile: vi.fn().mockResolvedValue(undefined),
    getPersonProfile: vi.fn().mockResolvedValue(null),
    upsertPersonProfile: vi.fn().mockResolvedValue(undefined),
  } as unknown as UserResponseCacheRepository;
}

describe('Layer 2 read-through services (UT-02, UT-03, UT-04)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('UT-02: SearchService echoes caller query on HIT-USER, writes refs on miss, and bypasses cache when anonymous', async () => {
    const cache = makeUserCacheMock();
    const tvmaze = {
      searchShows: vi.fn().mockResolvedValue([{ score: 1, show: { id: 169, name: 'Breaking Bad', url: 'u' } }]),
      searchPeople: vi.fn().mockResolvedValue([{ score: 0.9, person: { id: 42, name: 'Bryan', url: 'p' } }]),
    } as unknown as TvmazeClient;
    const service = new SearchService(tvmaze, { listAll: vi.fn().mockResolvedValue([]) } as unknown as WatchlistRepository).withUserCache(cache, 60_000);

    const anon = await service.searchWithCache({ query: 'Breaking Bad', type: 'all', locale: 'en' });
    expect(anon.cacheStatus).toBe('HIT-CATALOG');
    expect(cache.getSearch).not.toHaveBeenCalled();
    expect(cache.upsertSearch).not.toHaveBeenCalled();

    const miss = await service.searchWithCache({ query: 'Bréaking Bád', type: 'all', locale: 'en', userId: 'u1' });
    expect(miss.data.items).toHaveLength(2);
    expect(cache.upsertSearch).toHaveBeenCalledWith(expect.objectContaining({ referencedSeriesIds: [169], referencedPersonIds: [42] }));

    vi.mocked(cache.getSearch).mockResolvedValueOnce(miss.data);
    const hit = await service.searchWithCache({ query: 'BREAKING  BAD', type: 'all', locale: 'en', userId: 'u1' });
    expect(hit.cacheStatus).toBe('HIT-USER');
    expect(hit.data.query).toBe('BREAKING  BAD');
  });

  it('UT-03: SeriesService checks calendar_date rollover and skips caching partialData=true', async () => {
    const cache = makeUserCacheMock();
    const tvmaze = {
      getShowWithEmbeds: vi.fn().mockResolvedValue({ id: 169, name: 'Breaking Bad', url: 'u', _embedded: { episodes: [], cast: [] } }),
      getShowCrew: vi.fn().mockRejectedValue(new Error('crew down')),
      getShowAkas: vi.fn().mockResolvedValue([]),
    } as unknown as TvmazeClient;
    const service = new SeriesService(
      tvmaze,
      { findBySeriesId: vi.fn().mockResolvedValue(null) } as unknown as WatchlistRepository,
      { listBySeriesId: vi.fn().mockResolvedValue([]) } as unknown as WatchedEpisodeRepository,
    ).withUserCache(cache, 60_000, 'UTC');

    const partial = await service.getSeriesProfileWithCache({ id: 169, locale: 'en', userId: 'u1' });
    expect(partial.data.partialData).toBe(true);
    expect(cache.upsertSeriesProfile).not.toHaveBeenCalled();

    vi.mocked(tvmaze.getShowCrew).mockResolvedValueOnce([]);
    await service.getSeriesProfileWithCache({ id: 169, locale: 'en', userId: 'u1' });
    expect(cache.getSeriesProfile).toHaveBeenLastCalledWith({ userId: 'u1', seriesId: 169, locale: 'en', calendarDate: '2026-12-18' });
    expect(cache.upsertSeriesProfile).toHaveBeenCalledWith(expect.objectContaining({ calendarDate: '2026-12-18' }));
  });

  it('UT-04: PersonService extracts distinct referencedSeriesIds and skips caching partialData=true', async () => {
    const cache = makeUserCacheMock();
    const tvmaze = {
      getPerson: vi.fn().mockResolvedValue({ id: 10, name: 'Actor', url: 'p' }),
      getPersonCastCredits: vi.fn().mockResolvedValue([{ _embedded: { show: { id: 169, name: 'BB', url: 'u' }, character: { id: 1, name: 'Walt' } } }]),
      getPersonCrewCredits: vi.fn().mockRejectedValue(new Error('crew down')),
    } as unknown as TvmazeClient;
    const service = new PersonService(tvmaze).withUserCache(cache, 60_000);

    const partial = await service.getPersonProfileWithCache(10, 'en', 'u1');
    expect(partial.data.partialData).toBe(true);
    expect(cache.upsertPersonProfile).not.toHaveBeenCalled();

    vi.mocked(tvmaze.getPersonCrewCredits).mockResolvedValueOnce([{ type: 'Producer', _embedded: { show: { id: 169, name: 'BB', url: 'u' } } }]);
    await service.getPersonProfileWithCache(10, 'en', 'u1');
    expect(cache.upsertPersonProfile).toHaveBeenCalledWith(expect.objectContaining({ referencedSeriesIds: [169] }));
  });
});
