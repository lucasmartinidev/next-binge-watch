import { logger } from '../config/logger';
import type { PersonProfile } from '../types/person';
import type { SearchResponse } from '../types/search';
import type { SeriesProfile } from '../types/series';
import type { DatabaseClient } from './database';
import * as q from './userResponseCacheQueries';

export type {
  PersonCacheKey, SearchCacheKey, SeriesCacheKey,
  UpsertPersonCacheInput, UpsertSearchCacheInput, UpsertSeriesCacheInput,
} from './userResponseCacheQueries';

export class UserResponseCacheRepository {
  constructor(private readonly db: DatabaseClient) {}

  async getSearch(key: q.SearchCacheKey): Promise<SearchResponse | null> {
    const res = await this.db.query<{ payload: SearchResponse }>(q.SELECT_USER_SEARCH_CACHE, [key.userId, key.searchType, key.queryHash, key.locale]);
    const payload = res.rows[0]?.payload ?? null;
    if (payload) logger.info('User response cache hit', { scope: 'search', userId: key.userId, searchType: key.searchType, locale: key.locale });
    return payload;
  }

  async upsertSearch(input: q.UpsertSearchCacheInput): Promise<void> {
    const expiresAt = new Date(Date.now() + input.ttlMs);
    await this.db.query(q.UPSERT_USER_SEARCH_CACHE, [
      input.userId, input.searchType, input.queryHash, input.locale, input.normalizedQuery,
      JSON.stringify(input.payload), input.referencedSeriesIds, input.referencedPersonIds, expiresAt,
    ]);
    logger.info('User response cache populated', { scope: 'search', userId: input.userId, searchType: input.searchType, locale: input.locale });
  }

  async getSeriesProfile(key: q.SeriesCacheKey): Promise<SeriesProfile | null> {
    const res = await this.db.query<{ payload: SeriesProfile }>(q.SELECT_USER_SERIES_CACHE, [key.userId, key.seriesId, key.locale, key.calendarDate]);
    const payload = res.rows[0]?.payload ?? null;
    if (payload) logger.info('User response cache hit', { scope: 'series', userId: key.userId, seriesId: key.seriesId, locale: key.locale });
    return payload;
  }

  async upsertSeriesProfile(input: q.UpsertSeriesCacheInput): Promise<void> {
    const expiresAt = new Date(Date.now() + input.ttlMs);
    await this.db.query(q.UPSERT_USER_SERIES_CACHE, [
      input.userId, input.seriesId, input.locale, input.calendarDate, JSON.stringify(input.payload), input.referencedPersonIds ?? [], expiresAt,
    ]);
    logger.info('User response cache populated', { scope: 'series', userId: input.userId, seriesId: input.seriesId, locale: input.locale });
  }

  async getPersonProfile(key: q.PersonCacheKey): Promise<PersonProfile | null> {
    const res = await this.db.query<{ payload: PersonProfile }>(q.SELECT_USER_PERSON_CACHE, [key.userId, key.personId, key.locale]);
    const payload = res.rows[0]?.payload ?? null;
    if (payload) logger.info('User response cache hit', { scope: 'person', userId: key.userId, personId: key.personId, locale: key.locale });
    return payload;
  }

  async upsertPersonProfile(input: q.UpsertPersonCacheInput): Promise<void> {
    const expiresAt = new Date(Date.now() + input.ttlMs);
    await this.db.query(q.UPSERT_USER_PERSON_CACHE, [
      input.userId, input.personId, input.locale, JSON.stringify(input.payload), input.referencedSeriesIds, expiresAt,
    ]);
    logger.info('User response cache populated', { scope: 'person', userId: input.userId, personId: input.personId, locale: input.locale });
  }

  async deleteSeriesForUser(userId: string, seriesId: number): Promise<number> {
    return (await this.db.query(q.DELETE_SERIES_FOR_USER, [userId, seriesId])).rowCount ?? 0;
  }

  async deleteSeriesBadgesForUser(userId: string, seriesId: number): Promise<number> {
    const [s, p] = await Promise.all([this.db.query(q.DELETE_SEARCH_BY_SERIES_FOR_USER, [userId, seriesId]), this.db.query(q.DELETE_PERSON_BY_SERIES_FOR_USER, [userId, seriesId])]);
    return (s.rowCount ?? 0) + (p.rowCount ?? 0);
  }

  async deletePersonBadgesForUser(userId: string, personId: number): Promise<number> {
    const [p, s, se] = await Promise.all([this.db.query(q.DELETE_PERSON_FOR_USER, [userId, personId]), this.db.query(q.DELETE_SEARCH_BY_PERSON_FOR_USER, [userId, personId]), this.db.query(q.DELETE_SERIES_BY_PERSON_FOR_USER, [userId, personId])]);
    return (p.rowCount ?? 0) + (s.rowCount ?? 0) + (se.rowCount ?? 0);
  }

  async deleteAllForUser(userId: string): Promise<number> {
    const [sr, se, pe] = await Promise.all([
      this.db.query(q.DELETE_ALL_SEARCH_FOR_USER, [userId]), this.db.query(q.DELETE_ALL_SERIES_FOR_USER, [userId]), this.db.query(q.DELETE_ALL_PERSON_FOR_USER, [userId]),
    ]);
    return (sr.rowCount ?? 0) + (se.rowCount ?? 0) + (pe.rowCount ?? 0);
  }

  async deleteAllSeriesForUser(userId: string): Promise<number> { return (await this.db.query(q.DELETE_ALL_SERIES_FOR_USER, [userId])).rowCount ?? 0; }
  async deleteSeriesForAllUsers(seriesId: number): Promise<number> { return (await this.db.query(q.DELETE_SERIES_FOR_ALL_USERS, [seriesId])).rowCount ?? 0; }

  async deleteSeriesIdsForAllUsers(seriesIds: number[]): Promise<number> {
    if (seriesIds.length === 0) return 0;
    return (await this.db.query(q.DELETE_SERIES_IDS_FOR_ALL_USERS, [seriesIds])).rowCount ?? 0;
  }

  async deleteAllSeriesGlobal(): Promise<number> { return (await this.db.query(q.DELETE_ALL_SERIES_GLOBAL)).rowCount ?? 0; }

  async purgeExpired(): Promise<number> {
    const [sr, se, pe] = await Promise.all([this.db.query(q.PURGE_EXPIRED_SEARCH), this.db.query(q.PURGE_EXPIRED_SERIES), this.db.query(q.PURGE_EXPIRED_PERSON)]);
    return (sr.rowCount ?? 0) + (se.rowCount ?? 0) + (pe.rowCount ?? 0);
  }
}
