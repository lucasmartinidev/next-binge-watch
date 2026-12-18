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
import { sortTvmazeCastCredits, sortTvmazeCrewCredits } from './tvmazeCreditSorter';
import { TvmazeHttp, type TvmazeHttpOptions } from './tvmazeHttp';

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

  async searchShows(query: string): Promise<TvmazeShowSearchResult[]> {
    const { normalizedQuery, queryHash } = buildSearchCacheKey(query);
    const data = await this.http.getJson<TvmazeShowSearchResult[]>({
      endpoint: 'search_shows',
      cacheKey: queryHash,
      normalizedQuery,
      path: `/search/shows?q=${encodeURIComponent(normalizedQuery)}`,
      ttlMs: this.searchTtlMs,
      transform: (raw) => (Array.isArray(raw) ? raw : []),
    });
    return Array.isArray(data) ? data : [];
  }

  async searchPeople(query: string): Promise<TvmazePersonSearchResult[]> {
    const { normalizedQuery, queryHash } = buildSearchCacheKey(query);
    const data = await this.http.getJson<TvmazePersonSearchResult[]>({
      endpoint: 'search_people',
      cacheKey: queryHash,
      normalizedQuery,
      path: `/search/people?q=${encodeURIComponent(normalizedQuery)}`,
      ttlMs: this.searchTtlMs,
      transform: (raw) => (Array.isArray(raw) ? raw : []),
    });
    return Array.isArray(data) ? data : [];
  }

  async getShowWithEmbeds(id: number): Promise<TvmazeShow | null> {
    return this.http.getJson<TvmazeShow>({
      endpoint: 'show',
      cacheKey: id,
      path: `/shows/${id}?embed[]=episodes&embed[]=cast`,
      ttlMs: this.entityTtlMs,
      allowNotFound: true,
    });
  }

  async getShowCrew(id: number): Promise<TvmazeCrewMember[]> {
    const data = await this.http.getJson<TvmazeCrewMember[]>({
      endpoint: 'show_crew',
      cacheKey: id,
      path: `/shows/${id}/crew`,
      ttlMs: this.entityTtlMs,
      allowNotFound: true,
      transform: (raw) => (Array.isArray(raw) ? raw : []),
    });
    return Array.isArray(data) ? data : [];
  }

  async getShowAkas(id: number): Promise<TvmazeAka[]> {
    const data = await this.http.getJson<TvmazeAka[]>({
      endpoint: 'show_akas',
      cacheKey: id,
      path: `/shows/${id}/akas`,
      ttlMs: this.entityTtlMs,
      allowNotFound: true,
      transform: (raw) => (Array.isArray(raw) ? raw : []),
    });
    return Array.isArray(data) ? data : [];
  }

  async getPerson(id: number): Promise<TvmazePerson | null> {
    return this.http.getJson<TvmazePerson>({
      endpoint: 'person',
      cacheKey: id,
      path: `/people/${id}`,
      ttlMs: this.entityTtlMs,
      allowNotFound: true,
    });
  }

  async getPersonCastCredits(id: number): Promise<TvmazeCastCredit[]> {
    const data = await this.http.getJson<TvmazeCastCredit[]>({
      endpoint: 'person_cast_credits',
      cacheKey: id,
      path: `/people/${id}/castcredits?embed[]=show&embed[]=character`,
      ttlMs: this.entityTtlMs,
      allowNotFound: true,
      transform: (raw) => (Array.isArray(raw) ? sortTvmazeCastCredits(raw) : []),
    });
    return Array.isArray(data) ? data : [];
  }

  async getPersonCrewCredits(id: number): Promise<TvmazeCrewCredit[]> {
    const data = await this.http.getJson<TvmazeCrewCredit[]>({
      endpoint: 'person_crew_credits',
      cacheKey: id,
      path: `/people/${id}/crewcredits?embed=show`,
      ttlMs: this.entityTtlMs,
      allowNotFound: true,
      transform: (raw) => (Array.isArray(raw) ? sortTvmazeCrewCredits(raw) : []),
    });
    return Array.isArray(data) ? data : [];
  }

  async getShowsPage(page: number): Promise<TvmazeShow[]> {
    const data = await this.http.getJson<TvmazeShow[]>({
      endpoint: 'shows_page',
      cacheKey: page,
      path: `/shows?page=${page}`,
      ttlMs: this.entityTtlMs,
      allowNotFound: true,
      transform: (raw) => (Array.isArray(raw) ? raw : []),
    });
    return Array.isArray(data) ? data : [];
  }
}
