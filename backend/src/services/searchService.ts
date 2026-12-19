import { buildSearchCacheKey } from '../data/searchQueryNormalizer';
import { runWithTvmazeTracker } from '../data/tvmazeCacheContext';
import type { TvmazeClient } from '../data/tvmazeClient';
import type { UserResponseCacheRepository } from '../data/userResponseCacheRepository';
import type { WatchlistRepository } from '../data/watchlistRepository';
import { DEFAULT_USER_CACHE_TTL_MS, type CachedResult } from '../types/cache';
import type { ListBadgeSummary } from '../types/list';
import type { Locale } from '../types/locale';
import type { SearchResponse, SearchResultItem, SearchScope } from '../types/search';
import type { ListMembershipService } from './listMembershipService';
import { mapPersonResult, mapShowResult, type ScoredSearchResult } from './searchResultMapper';

export class SearchService {
  private userCache?: UserResponseCacheRepository;
  private userCacheTtlMs = DEFAULT_USER_CACHE_TTL_MS;

  constructor(
    private readonly tvmaze: TvmazeClient,
    private readonly watchlistRepo: WatchlistRepository,
    private readonly membershipService?: ListMembershipService,
  ) {}

  withUserCache(repo: UserResponseCacheRepository, ttlMs: number): this {
    this.userCache = repo;
    this.userCacheTtlMs = ttlMs;
    return this;
  }

  async searchWithCache(input: { query: string; type: SearchScope; locale: Locale; userId?: string }): Promise<CachedResult<SearchResponse>> {
    if (!this.userCache || !input.userId) {
      const tracked = await runWithTvmazeTracker(() => this.buildSearchResponse(input));
      return { data: tracked.result, cacheStatus: tracked.cacheStatus };
    }
    const { normalizedQuery, queryHash } = buildSearchCacheKey(input.query);
    const key = { userId: input.userId, searchType: input.type, queryHash, locale: input.locale };
    const cached = await this.userCache.getSearch(key);
    if (cached) return { data: { ...cached, query: input.query }, cacheStatus: 'HIT-USER' };
    const tracked = await runWithTvmazeTracker(() => this.buildSearchResponse(input));
    const referencedSeriesIds = [...new Set(tracked.result.items.filter((i) => i.contentType === 'series').map((i) => i.id))];
    const referencedPersonIds = [...new Set(tracked.result.items.filter((i) => i.contentType === 'person').map((i) => i.id))];
    await this.userCache.upsertSearch({ ...key, normalizedQuery, payload: tracked.result, referencedSeriesIds, referencedPersonIds, ttlMs: this.userCacheTtlMs });
    return { data: tracked.result, cacheStatus: tracked.cacheStatus };
  }

  async search(input: { query: string; type: SearchScope; locale: Locale; userId?: string }): Promise<SearchResponse> {
    return (await this.searchWithCache(input)).data;
  }

  private async buildSearchResponse(input: { query: string; type: SearchScope; locale: Locale; userId?: string }): Promise<SearchResponse> {
    const includeSeries = input.type === 'all' || input.type === 'series';
    const includePeople = input.type === 'all' || input.type === 'person';
    const [shows, people, akaBySeriesId] = await Promise.all([
      includeSeries ? this.tvmaze.searchShows(input.query) : Promise.resolve([]),
      includePeople ? this.tvmaze.searchPeople(input.query) : Promise.resolve([]),
      input.locale === 'pt-BR' && includeSeries && input.userId ? this.loadSavedAkas(input.userId) : Promise.resolve(new Map()),
    ]);
    const combined: ScoredSearchResult[] = [
      ...shows.map((entry) => mapShowResult(entry, akaBySeriesId)),
      ...people.map((entry) => mapPersonResult(entry)),
    ];
    const sorted = [...combined].sort((a, b) => b.score - a.score).map((entry) => entry.item);
    const items = await this.hydrateBadges(sorted, input.locale, input.userId);
    return { query: input.query, type: input.type, locale: input.locale, total: items.length, items };
  }

  private async hydrateBadges(items: SearchResultItem[], locale: Locale, userId?: string): Promise<SearchResultItem[]> {
    if (!this.membershipService || !userId || items.length === 0) return items;
    const seriesIds = items.filter((i) => i.contentType === 'series').map((i) => i.id);
    const personIds = items.filter((i) => i.contentType === 'person').map((i) => i.id);
    const [seriesMap, personMap]: [Map<number, ListBadgeSummary[]>, Map<number, ListBadgeSummary[]>] = await Promise.all([
      this.membershipService.getSeriesBadgesMap(userId, seriesIds, locale),
      this.membershipService.getPersonBadgesMap(userId, personIds),
    ]);
    return items.map((item) => ({
      ...item,
      lists: (item.contentType === 'series' ? seriesMap.get(item.id) : personMap.get(item.id)) ?? [],
    }));
  }

  private async loadSavedAkas(userId: string): Promise<Map<number, string>> {
    const saved = await this.watchlistRepo.listAll(userId);
    const map = new Map<number, string>();
    for (const row of saved) {
      if (row.localizedNamePtBr) map.set(row.seriesId, row.localizedNamePtBr);
    }
    return map;
  }
}
