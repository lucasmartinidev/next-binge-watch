import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export function up(pgm: MigrationBuilder): void {
  pgm.createIndex('series_shares', ['sender_user_id', 'series_id', { name: 'shared_at', sort: 'DESC' }], {
    name: 'idx_series_shares_sender_series',
  });
  pgm.createIndex('series_shares', ['recipient_user_id', 'series_id', { name: 'shared_at', sort: 'DESC' }], {
    name: 'idx_series_shares_recipient_series',
    where: 'dismissed_at IS NULL',
  });
}

export function down(pgm: MigrationBuilder): void {
  pgm.dropIndex('series_shares', ['recipient_user_id', 'series_id', 'shared_at'], {
    name: 'idx_series_shares_recipient_series',
  });
  pgm.dropIndex('series_shares', ['sender_user_id', 'series_id', 'shared_at'], {
    name: 'idx_series_shares_sender_series',
  });
}
