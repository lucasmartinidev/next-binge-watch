import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';
import { buildSeedStreamingServicesSql } from '../src/data/streamingServiceSeed';

export const shorthands: ColumnDefinitions | undefined = undefined;

const MAX_NAME_LENGTH = 120;
const MAX_URL_LENGTH = 2048;

export function up(pgm: MigrationBuilder): void {
  pgm.createTable('streaming_services', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    name: { type: 'text', notNull: true, check: `char_length(trim(name)) BETWEEN 1 AND ${MAX_NAME_LENGTH}` },
    website_url: { type: 'text', notNull: true, check: `char_length(website_url) <= ${MAX_URL_LENGTH}` },
    logo_url: { type: 'text', check: `logo_url IS NULL OR char_length(logo_url) <= ${MAX_URL_LENGTH}` },
    countries: {
      type: 'text[]',
      notNull: true,
      default: pgm.func("ARRAY['BR']::text[]"),
      check: 'cardinality(countries) >= 1',
    },
    is_active: { type: 'boolean', notNull: true, default: true },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
  });
  pgm.sql('CREATE UNIQUE INDEX idx_streaming_services_name_lower ON streaming_services (LOWER(name));');
  pgm.sql('CREATE INDEX idx_streaming_services_active_name ON streaming_services (is_active DESC, LOWER(name) ASC);');
  pgm.sql(buildSeedStreamingServicesSql());
}

export function down(pgm: MigrationBuilder): void {
  pgm.dropTable('streaming_services');
}
