import type {
  TvmazeAka,
  TvmazeCastCredit,
  TvmazeCrewCredit,
  TvmazeCrewMember,
  TvmazePerson,
  TvmazePersonSearchResult,
  TvmazeShow,
  TvmazeShowSearchResult,
} from '../types/tvmaze';
import { buildSearchCacheKey } from './searchQueryNormalizer';
import type { TvmazeCacheEndpoint } from './tvmazeCacheTableMap';
import { sortTvmazeCastCredits, sortTvmazeCrewCredits } from './tvmazeCreditSorter';
import { TvmazeHttp, type TvmazeGetRequest, type TvmazeHttpOptions } from './tvmazeHttp';

const DEFAULT_SEARCH_TTL_MS = 3 * 24 * 60 * 60 * 1000;
const DEFAULT_ENTITY_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type TvmazeClientOptions = TvmazeHttpOptions & {
  searchTtlMs?: number;
  entityTtlMs?: number;
};

export class TvmazeClient {
  private readonly http: TvmazeHttp;
  private readonly searchTtlMs: number;
  private readonly entityTtlMs: number;

  constructor(options: TvmazeClientOptions) {
    this.http = new TvmazeHttp(options);
    this.searchTtlMs = options.searchTtlMs ?? DEFAULT_SEARCH_TTL_MS;
    this.entityTtlMs = options.entityTtlMs ?? DEFAULT_ENTITY_TTL_MS;
  }

  searchShows(query: string): Promise<TvmazeShowSearchResult[]> {
    return this.searchEndpoint<TvmazeShowSearchResult>('search_shows', '/search/shows', query);
  }

  searchPeople(query: string): Promise<TvmazePersonSearchResult[]> {
    return this.searchEndpoint<TvmazePersonSearchResult>('search_people', '/search/people', query);
  }

  getShowWithEmbeds(id: number): Promise<TvmazeShow | null> {
    return this.http.getJson<TvmazeShow>({
      endpoint: 'show', cacheKey: id, path: `/shows/${id}?embed[]=episodes&embed[]=cast`, ttlMs: this.entityTtlMs, allowNotFound: true,
    });
  }

  getShowCrew(id: number): Promise<TvmazeCrewMember[]> {
    return this.getArray<TvmazeCrewMember>({ endpoint: 'show_crew', cacheKey: id, path: `/shows/${id}/crew`, ttlMs: this.entityTtlMs, allowNotFound: true });
  }

  getShowAkas(id: number): Promise<TvmazeAka[]> {
    return this.getArray<TvmazeAka>({ endpoint: 'show_akas', cacheKey: id, path: `/shows/${id}/akas`, ttlMs: this.entityTtlMs, allowNotFound: true });
  }

  getPerson(id: number): Promise<TvmazePerson | null> {
    return this.http.getJson<TvmazePerson>({
      endpoint: 'person', cacheKey: id, path: `/people/${id}`, ttlMs: this.entityTtlMs, allowNotFound: true,
    });
  }

  getPersonCastCredits(id: number): Promise<TvmazeCastCredit[]> {
    return this.getArray<TvmazeCastCredit>({
      endpoint: 'person_cast_credits', cacheKey: id, path: `/people/${id}/castcredits?embed[]=show&embed[]=character`,
      ttlMs: this.entityTtlMs, allowNotFound: true, transform: (raw) => sortTvmazeCastCredits(raw),
    });
  }

  getPersonCrewCredits(id: number): Promise<TvmazeCrewCredit[]> {
    return this.getArray<TvmazeCrewCredit>({
      endpoint: 'person_crew_credits', cacheKey: id, path: `/people/${id}/crewcredits?embed=show`,
      ttlMs: this.entityTtlMs, allowNotFound: true, transform: (raw) => sortTvmazeCrewCredits(raw),
    });
  }

  getShowsPage(page: number): Promise<TvmazeShow[]> {
    return this.getArray<TvmazeShow>({ endpoint: 'shows_page', cacheKey: page, path: `/shows?page=${page}`, ttlMs: this.entityTtlMs, allowNotFound: true });
  }

  private searchEndpoint<T>(endpoint: TvmazeCacheEndpoint, pathPrefix: string, query: string): Promise<T[]> {
    const { normalizedQuery, queryHash } = buildSearchCacheKey(query);
    return this.getArray<T>({
      endpoint, cacheKey: queryHash, normalizedQuery, path: `${pathPrefix}?q=${encodeURIComponent(normalizedQuery)}`, ttlMs: this.searchTtlMs,
    });
  }

  private async getArray<T>(request: TvmazeGetRequest<T[]>): Promise<T[]> {
    const data = await this.http.getJson<T[]>({
      ...request,
      transform: (raw) => {
        const items = Array.isArray(raw) ? raw : [];
        return request.transform ? request.transform(items) : items;
      },
    });
    return Array.isArray(data) ? data : [];
  }
}
