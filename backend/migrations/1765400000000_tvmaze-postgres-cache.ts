import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

const SEARCH_CACHE_TABLES = [
  'tvmaze_search_shows_cache',
  'tvmaze_search_people_cache',
] as const;

const ENTITY_CACHE_TABLES = [
  { table: 'tvmaze_shows_cache', pk: 'series_id' },
  { table: 'tvmaze_show_crew_cache', pk: 'series_id' },
  { table: 'tvmaze_show_akas_cache', pk: 'series_id' },
  { table: 'tvmaze_people_cache', pk: 'person_id' },
  { table: 'tvmaze_person_cast_credits_cache', pk: 'person_id' },
  { table: 'tvmaze_person_crew_credits_cache', pk: 'person_id' },
  { table: 'tvmaze_shows_page_cache', pk: 'page_number' },
] as const;

function createSearchTable(pgm: MigrationBuilder, table: string): void {
  pgm.createTable(table, {
    query_hash: { type: 'char(64)', primaryKey: true },
    normalized_query: { type: 'text', notNull: true },
    payload: { type: 'jsonb', notNull: true },
    fetched_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
    expires_at: { type: 'timestamptz', notNull: true },
  });
  pgm.createIndex(table, 'expires_at', { name: `idx_${table}_expires_at` });
}

function createEntityTable(pgm: MigrationBuilder, table: string, pk: string): void {
  pgm.createTable(table, {
    [pk]: { type: 'integer', primaryKey: true },
    payload: { type: 'jsonb', notNull: true },
    fetched_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
    expires_at: { type: 'timestamptz', notNull: true },
  });
  pgm.createIndex(table, 'expires_at', { name: `idx_${table}_expires_at` });
}

export function up(pgm: MigrationBuilder): void {
  for (const table of SEARCH_CACHE_TABLES) createSearchTable(pgm, table);
  for (const entry of ENTITY_CACHE_TABLES) createEntityTable(pgm, entry.table, entry.pk);
}

export function down(pgm: MigrationBuilder): void {
  for (const entry of [...ENTITY_CACHE_TABLES].reverse()) pgm.dropTable(entry.table);
  for (const table of [...SEARCH_CACHE_TABLES].reverse()) pgm.dropTable(table);
}
