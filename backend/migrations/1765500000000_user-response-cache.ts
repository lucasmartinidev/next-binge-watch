import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

function createUserSearchCacheTable(pgm: MigrationBuilder): void {
  pgm.createTable('user_search_response_cache', {
    user_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
    search_type: { type: 'text', notNull: true, check: "search_type IN ('all', 'series', 'person')" },
    query_hash: { type: 'char(64)', notNull: true },
    locale: { type: 'text', notNull: true },
    normalized_query: { type: 'text', notNull: true },
    payload: { type: 'jsonb', notNull: true },
    referenced_series_ids: { type: 'integer[]', notNull: true, default: pgm.func("'{}'::integer[]") },
    referenced_person_ids: { type: 'integer[]', notNull: true, default: pgm.func("'{}'::integer[]") },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
    expires_at: { type: 'timestamptz', notNull: true },
  });
  pgm.addConstraint('user_search_response_cache', 'pk_user_search_response_cache', {
    primaryKey: ['user_id', 'search_type', 'query_hash', 'locale'],
  });
  pgm.createIndex('user_search_response_cache', 'referenced_series_ids', {
    name: 'idx_user_search_cache_series_ids',
    method: 'gin',
  });
  pgm.createIndex('user_search_response_cache', 'referenced_person_ids', {
    name: 'idx_user_search_cache_person_ids',
    method: 'gin',
  });
  pgm.createIndex('user_search_response_cache', 'expires_at', { name: 'idx_user_search_cache_expires_at' });
}

function createUserSeriesCacheTable(pgm: MigrationBuilder): void {
  pgm.createTable('user_series_profile_cache', {
    user_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
    series_id: { type: 'integer', notNull: true },
    locale: { type: 'text', notNull: true },
    calendar_date: { type: 'date', notNull: true },
    payload: { type: 'jsonb', notNull: true },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
    expires_at: { type: 'timestamptz', notNull: true },
  });
  pgm.addConstraint('user_series_profile_cache', 'pk_user_series_profile_cache', {
    primaryKey: ['user_id', 'series_id', 'locale'],
  });
  pgm.createIndex('user_series_profile_cache', 'series_id', { name: 'idx_user_series_cache_series_id' });
  pgm.createIndex('user_series_profile_cache', 'expires_at', { name: 'idx_user_series_cache_expires_at' });
}

function createUserPersonCacheTable(pgm: MigrationBuilder): void {
  pgm.createTable('user_person_profile_cache', {
    user_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
    person_id: { type: 'integer', notNull: true },
    locale: { type: 'text', notNull: true },
    payload: { type: 'jsonb', notNull: true },
    referenced_series_ids: { type: 'integer[]', notNull: true, default: pgm.func("'{}'::integer[]") },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
    expires_at: { type: 'timestamptz', notNull: true },
  });
  pgm.addConstraint('user_person_profile_cache', 'pk_user_person_profile_cache', {
    primaryKey: ['user_id', 'person_id', 'locale'],
  });
  pgm.createIndex('user_person_profile_cache', 'referenced_series_ids', {
    name: 'idx_user_person_cache_series_ids',
    method: 'gin',
  });
  pgm.createIndex('user_person_profile_cache', 'expires_at', { name: 'idx_user_person_cache_expires_at' });
}

export function up(pgm: MigrationBuilder): void {
  createUserSearchCacheTable(pgm);
  createUserSeriesCacheTable(pgm);
  createUserPersonCacheTable(pgm);
}

export function down(pgm: MigrationBuilder): void {
  pgm.dropTable('user_person_profile_cache');
  pgm.dropTable('user_series_profile_cache');
  pgm.dropTable('user_search_response_cache');
}
