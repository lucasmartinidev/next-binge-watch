import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

function buildColumns(pgm: MigrationBuilder): ColumnDefinitions {
  return {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    user_id: { type: 'uuid', notNull: true },
    series_id: { type: 'integer', notNull: true },
    streaming_service_id: { type: 'uuid', notNull: true, references: 'streaming_services', onDelete: 'RESTRICT' },
    watch_status: { type: 'text', notNull: true, check: "watch_status IN ('want_to_watch', 'watching', 'watched')" },
    started_at: { type: 'date' },
    finished_at: { type: 'date' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
  };
}

function addConstraintsAndIndexes(pgm: MigrationBuilder): void {
  pgm.addConstraint('user_series_watch_streamings', 'user_series_watch_streamings_watchlist_fkey', {
    foreignKeys: { columns: ['user_id', 'series_id'], references: 'watchlist_items(user_id, series_id)', onDelete: 'CASCADE' },
  });
  pgm.addConstraint('user_series_watch_streamings', 'chk_watch_streamings_status_dates', {
    check:
      "(watch_status = 'want_to_watch' AND finished_at IS NULL) OR (watch_status = 'watching' AND started_at IS NOT NULL AND finished_at IS NULL) OR (watch_status = 'watched' AND started_at IS NOT NULL AND finished_at IS NOT NULL AND finished_at >= started_at)",
  });
  pgm.sql('CREATE INDEX idx_watch_streamings_user_series ON user_series_watch_streamings (user_id, series_id);');
  pgm.sql('CREATE INDEX idx_watch_streamings_service_id ON user_series_watch_streamings (streaming_service_id);');
}

export function up(pgm: MigrationBuilder): void {
  pgm.createTable('user_series_watch_streamings', buildColumns(pgm));
  addConstraintsAndIndexes(pgm);
}

export function down(pgm: MigrationBuilder): void {
  pgm.dropTable('user_series_watch_streamings');
}
