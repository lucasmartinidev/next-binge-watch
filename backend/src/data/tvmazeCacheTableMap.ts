export type TvmazeCacheEndpoint =
  | 'search_shows'
  | 'search_people'
  | 'show'
  | 'show_crew'
  | 'show_akas'
  | 'person'
  | 'person_cast_credits'
  | 'person_crew_credits'
  | 'shows_page';

export type TvmazeCacheTableMeta = {
  table: string;
  pkColumn: string;
  hasNormalizedQuery: boolean;
};

export const TVMAZE_CACHE_TABLE_MAP: Record<TvmazeCacheEndpoint, TvmazeCacheTableMeta> = {
  search_shows: { table: 'tvmaze_search_shows_cache', pkColumn: 'query_hash', hasNormalizedQuery: true },
  search_people: { table: 'tvmaze_search_people_cache', pkColumn: 'query_hash', hasNormalizedQuery: true },
  show: { table: 'tvmaze_shows_cache', pkColumn: 'series_id', hasNormalizedQuery: false },
  show_crew: { table: 'tvmaze_show_crew_cache', pkColumn: 'series_id', hasNormalizedQuery: false },
  show_akas: { table: 'tvmaze_show_akas_cache', pkColumn: 'series_id', hasNormalizedQuery: false },
  person: { table: 'tvmaze_people_cache', pkColumn: 'person_id', hasNormalizedQuery: false },
  person_cast_credits: { table: 'tvmaze_person_cast_credits_cache', pkColumn: 'person_id', hasNormalizedQuery: false },
  person_crew_credits: { table: 'tvmaze_person_crew_credits_cache', pkColumn: 'person_id', hasNormalizedQuery: false },
  shows_page: { table: 'tvmaze_shows_page_cache', pkColumn: 'page_number', hasNormalizedQuery: false },
};

export const ALL_TVMAZE_CACHE_TABLES = Object.values(TVMAZE_CACHE_TABLE_MAP).map((meta) => meta.table);
