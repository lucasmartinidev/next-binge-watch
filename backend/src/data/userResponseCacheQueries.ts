import type { Locale } from '../types/locale';
import type { PersonProfile } from '../types/person';
import type { SearchResponse, SearchScope } from '../types/search';
import type { SeriesProfile } from '../types/series';

export type SearchCacheKey = { userId: string; searchType: SearchScope; queryHash: string; locale: Locale };
export type UpsertSearchCacheInput = SearchCacheKey & {
  normalizedQuery: string; payload: SearchResponse; referencedSeriesIds: number[]; referencedPersonIds: number[]; ttlMs: number;
};
export type SeriesCacheKey = { userId: string; seriesId: number; locale: Locale; calendarDate: string };
export type UpsertSeriesCacheInput = SeriesCacheKey & { payload: SeriesProfile; referencedPersonIds?: number[]; ttlMs: number };
export type PersonCacheKey = { userId: string; personId: number; locale: Locale };
export type UpsertPersonCacheInput = PersonCacheKey & { payload: PersonProfile; referencedSeriesIds: number[]; ttlMs: number };

export const SELECT_USER_SEARCH_CACHE = `
  SELECT payload FROM user_search_response_cache
  WHERE user_id = $1 AND search_type = $2 AND query_hash = $3 AND locale = $4 AND expires_at > NOW()
`;

export const UPSERT_USER_SEARCH_CACHE = `
  INSERT INTO user_search_response_cache (user_id, search_type, query_hash, locale, normalized_query, payload, referenced_series_ids, referenced_person_ids, created_at, expires_at)
  VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::integer[], $8::integer[], NOW(), $9)
  ON CONFLICT (user_id, search_type, query_hash, locale)
  DO UPDATE SET normalized_query = EXCLUDED.normalized_query, payload = EXCLUDED.payload, referenced_series_ids = EXCLUDED.referenced_series_ids, referenced_person_ids = EXCLUDED.referenced_person_ids, created_at = NOW(), expires_at = EXCLUDED.expires_at
`;

export const SELECT_USER_SERIES_CACHE = `
  SELECT payload FROM user_series_profile_cache
  WHERE user_id = $1 AND series_id = $2 AND locale = $3 AND calendar_date = $4::date AND expires_at > NOW()
`;

export const UPSERT_USER_SERIES_CACHE = `
  INSERT INTO user_series_profile_cache (user_id, series_id, locale, calendar_date, payload, referenced_person_ids, created_at, expires_at)
  VALUES ($1, $2, $3, $4::date, $5::jsonb, $6::integer[], NOW(), $7)
  ON CONFLICT (user_id, series_id, locale)
  DO UPDATE SET calendar_date = EXCLUDED.calendar_date, payload = EXCLUDED.payload, referenced_person_ids = EXCLUDED.referenced_person_ids, created_at = NOW(), expires_at = EXCLUDED.expires_at
`;

export const SELECT_USER_PERSON_CACHE = `
  SELECT payload FROM user_person_profile_cache
  WHERE user_id = $1 AND person_id = $2 AND locale = $3 AND expires_at > NOW()
`;

export const UPSERT_USER_PERSON_CACHE = `
  INSERT INTO user_person_profile_cache (user_id, person_id, locale, payload, referenced_series_ids, created_at, expires_at)
  VALUES ($1, $2, $3, $4::jsonb, $5::integer[], NOW(), $6)
  ON CONFLICT (user_id, person_id, locale)
  DO UPDATE SET payload = EXCLUDED.payload, referenced_series_ids = EXCLUDED.referenced_series_ids, created_at = NOW(), expires_at = EXCLUDED.expires_at
`;

export const DELETE_SERIES_FOR_USER = 'DELETE FROM user_series_profile_cache WHERE user_id = $1 AND series_id = $2';
export const DELETE_ALL_SERIES_FOR_USER = 'DELETE FROM user_series_profile_cache WHERE user_id = $1';
export const DELETE_SERIES_FOR_ALL_USERS = 'DELETE FROM user_series_profile_cache WHERE series_id = $1';
export const DELETE_SERIES_IDS_FOR_ALL_USERS = 'DELETE FROM user_series_profile_cache WHERE series_id = ANY($1::integer[])';
export const DELETE_ALL_SERIES_GLOBAL = 'DELETE FROM user_series_profile_cache';
export const DELETE_PERSON_FOR_USER = 'DELETE FROM user_person_profile_cache WHERE user_id = $1 AND person_id = $2';
export const DELETE_ALL_PERSON_FOR_USER = 'DELETE FROM user_person_profile_cache WHERE user_id = $1';
export const DELETE_ALL_SEARCH_FOR_USER = 'DELETE FROM user_search_response_cache WHERE user_id = $1';
export const DELETE_SEARCH_BY_SERIES_FOR_USER = 'DELETE FROM user_search_response_cache WHERE user_id = $1 AND referenced_series_ids @> ARRAY[$2]::integer[]';
export const DELETE_SEARCH_BY_PERSON_FOR_USER = 'DELETE FROM user_search_response_cache WHERE user_id = $1 AND referenced_person_ids @> ARRAY[$2]::integer[]';
export const DELETE_SERIES_BY_PERSON_FOR_USER = 'DELETE FROM user_series_profile_cache WHERE user_id = $1 AND referenced_person_ids @> ARRAY[$2]::integer[]';
export const DELETE_PERSON_BY_SERIES_FOR_USER = 'DELETE FROM user_person_profile_cache WHERE user_id = $1 AND referenced_series_ids @> ARRAY[$2]::integer[]';
export const PURGE_EXPIRED_SEARCH = 'DELETE FROM user_search_response_cache WHERE expires_at <= NOW()';
export const PURGE_EXPIRED_SERIES = 'DELETE FROM user_series_profile_cache WHERE expires_at <= NOW()';
export const PURGE_EXPIRED_PERSON = 'DELETE FROM user_person_profile_cache WHERE expires_at <= NOW()';
