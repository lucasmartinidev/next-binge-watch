import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

function buildColumns(pgm: MigrationBuilder): ColumnDefinitions {
  return {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    series_id: { type: 'integer', notNull: true, check: 'series_id > 0' },
    streaming_service_id: { type: 'uuid', notNull: true, references: 'streaming_services', onDelete: 'RESTRICT' },
    country_code: { type: 'text', notNull: true, default: 'BR', check: "country_code ~ '^[A-Z]{2}$'" },
    available_from: { type: 'date' },
    available_to: { type: 'date' },
    created_by_user_id: { type: 'uuid', references: 'users', onDelete: 'SET NULL' },
    updated_by_user_id: { type: 'uuid', references: 'users', onDelete: 'SET NULL' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
  };
}

function addConstraintsAndIndexes(pgm: MigrationBuilder): void {
  pgm.addConstraint('series_streaming_availability', 'chk_series_availability_date_order', {
    check: 'available_from IS NULL OR available_to IS NULL OR available_to >= available_from',
  });
  pgm.sql('CREATE UNIQUE INDEX idx_series_availability_open_unique ON series_streaming_availability (series_id, streaming_service_id, country_code) WHERE available_to IS NULL;');
  pgm.sql('CREATE INDEX idx_series_availability_series_country ON series_streaming_availability (series_id, country_code);');
  pgm.sql('CREATE INDEX idx_series_availability_service_id ON series_streaming_availability (streaming_service_id);');
}

export function up(pgm: MigrationBuilder): void {
  pgm.createTable('series_streaming_availability', buildColumns(pgm));
  addConstraintsAndIndexes(pgm);
}

export function down(pgm: MigrationBuilder): void {
  pgm.dropTable('series_streaming_availability');
}
