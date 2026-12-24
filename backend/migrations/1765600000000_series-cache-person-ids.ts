import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export function up(pgm: MigrationBuilder): void {
  pgm.addColumn('user_series_profile_cache', {
    referenced_person_ids: {
      type: 'integer[]',
      notNull: true,
      default: pgm.func("'{}'::integer[]"),
    },
  });
  pgm.createIndex('user_series_profile_cache', 'referenced_person_ids', {
    name: 'idx_user_series_cache_person_ids',
    method: 'gin',
  });
  pgm.sql('TRUNCATE TABLE user_series_profile_cache;');
}

export function down(pgm: MigrationBuilder): void {
  pgm.dropIndex('user_series_profile_cache', 'referenced_person_ids', {
    name: 'idx_user_series_cache_person_ids',
  });
  pgm.dropColumn('user_series_profile_cache', 'referenced_person_ids');
}
