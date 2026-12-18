import type { Locale } from '../types/locale';
import type { PersonProfile } from '../types/person';
import type { SearchResponse, SearchScope } from '../types/search';
import type { SeriesProfile } from '../types/series';
import type { DatabaseClient } from './database';
import * as q from './userResponseCacheQueries';

export type SearchCacheKey = { userId: string; searchType: SearchScope; queryHash: string; locale: Locale };
export type UpsertSearchCacheInput = SearchCacheKey & {
  normalizedQuery: string; payload: SearchResponse; referencedSeriesIds: number[]; referencedPersonIds: number[]; ttlMs: number;
};
export type SeriesCacheKey = { userId: string; seriesId: number; locale: Locale; calendarDate: string };
export type UpsertSeriesCacheInput = SeriesCacheKey & { payload: SeriesProfile; ttlMs: number };
export type PersonCacheKey = { userId: string; personId: number; locale: Locale };
export type UpsertPersonCacheInput = PersonCacheKey & { payload: PersonProfile; referencedSeriesIds: number[]; ttlMs: number };

export class UserResponseCacheRepository {
  constructor(private readonly db: DatabaseClient) {}

  async getSearch(key: SearchCacheKey): Promise<SearchResponse | null> {
    const res = await this.db.query<{ payload: SearchResponse }>(q.SELECT_USER_SEARCH_CACHE, [key.userId, key.searchType, key.queryHash, key.locale]);
    return res.rows[0]?.payload ?? null;
  }

  async upsertSearch(input: UpsertSearchCacheInput): Promise<void> {
    const expiresAt = new Date(Date.now() + input.ttlMs);
    await this.db.query(q.UPSERT_USER_SEARCH_CACHE, [
      input.userId, input.searchType, input.queryHash, input.locale, input.normalizedQuery,
      JSON.stringify(input.payload), input.referencedSeriesIds, input.referencedPersonIds, expiresAt,
    ]);
  }

  async getSeriesProfile(key: SeriesCacheKey): Promise<SeriesProfile | null> {
    const res = await this.db.query<{ payload: SeriesProfile }>(q.SELECT_USER_SERIES_CACHE, [key.userId, key.seriesId, key.locale, key.calendarDate]);
    return res.rows[0]?.payload ?? null;
  }

  async upsertSeriesProfile(input: UpsertSeriesCacheInput): Promise<void> {
    const expiresAt = new Date(Date.now() + input.ttlMs);
    await this.db.query(q.UPSERT_USER_SERIES_CACHE, [
      input.userId, input.seriesId, input.locale, input.calendarDate, JSON.stringify(input.payload), expiresAt,
    ]);
  }

  async getPersonProfile(key: PersonCacheKey): Promise<PersonProfile | null> {
    const res = await this.db.query<{ payload: PersonProfile }>(q.SELECT_USER_PERSON_CACHE, [key.userId, key.personId, key.locale]);
    return res.rows[0]?.payload ?? null;
  }

  async upsertPersonProfile(input: UpsertPersonCacheInput): Promise<void> {
    const expiresAt = new Date(Date.now() + input.ttlMs);
    await this.db.query(q.UPSERT_USER_PERSON_CACHE, [
      input.userId, input.personId, input.locale, JSON.stringify(input.payload), input.referencedSeriesIds, expiresAt,
    ]);
  }

  async deleteSeriesForUser(userId: string, seriesId: number): Promise<number> {
    return (await this.db.query(q.DELETE_SERIES_FOR_USER, [userId, seriesId])).rowCount ?? 0;
  }

  async deleteSeriesBadgesForUser(userId: string, seriesId: number): Promise<number> {
    const [s, p] = await Promise.all([
      this.db.query(q.DELETE_SEARCH_BY_SERIES_FOR_USER, [userId, seriesId]),
      this.db.query(q.DELETE_PERSON_BY_SERIES_FOR_USER, [userId, seriesId]),
    ]);
    return (s.rowCount ?? 0) + (p.rowCount ?? 0);
  }

  async deletePersonBadgesForUser(userId: string, personId: number): Promise<number> {
    const [p, s] = await Promise.all([
      this.db.query(q.DELETE_PERSON_FOR_USER, [userId, personId]),
      this.db.query(q.DELETE_SEARCH_BY_PERSON_FOR_USER, [userId, personId]),
    ]);
    return (p.rowCount ?? 0) + (s.rowCount ?? 0);
  }

  async deleteAllForUser(userId: string): Promise<number> {
    const [sr, se, pe] = await Promise.all([
      this.db.query(q.DELETE_ALL_SEARCH_FOR_USER, [userId]),
      this.db.query(q.DELETE_ALL_SERIES_FOR_USER, [userId]),
      this.db.query(q.DELETE_ALL_PERSON_FOR_USER, [userId]),
    ]);
    return (sr.rowCount ?? 0) + (se.rowCount ?? 0) + (pe.rowCount ?? 0);
  }

  async deleteAllSeriesForUser(userId: string): Promise<number> {
    return (await this.db.query(q.DELETE_ALL_SERIES_FOR_USER, [userId])).rowCount ?? 0;
  }

  async deleteSeriesForAllUsers(seriesId: number): Promise<number> {
    return (await this.db.query(q.DELETE_SERIES_FOR_ALL_USERS, [seriesId])).rowCount ?? 0;
  }

  async deleteSeriesIdsForAllUsers(seriesIds: number[]): Promise<number> {
    if (seriesIds.length === 0) return 0;
    return (await this.db.query(q.DELETE_SERIES_IDS_FOR_ALL_USERS, [seriesIds])).rowCount ?? 0;
  }

  async deleteAllSeriesGlobal(): Promise<number> {
    return (await this.db.query(q.DELETE_ALL_SERIES_GLOBAL)).rowCount ?? 0;
  }

  async purgeExpired(): Promise<number> {
    const [sr, se, pe] = await Promise.all([
      this.db.query(q.PURGE_EXPIRED_SEARCH),
      this.db.query(q.PURGE_EXPIRED_SERIES),
      this.db.query(q.PURGE_EXPIRED_PERSON),
    ]);
    return (sr.rowCount ?? 0) + (se.rowCount ?? 0) + (pe.rowCount ?? 0);
  }
}
