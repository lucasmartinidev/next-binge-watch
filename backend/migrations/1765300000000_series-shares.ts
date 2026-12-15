import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export function up(pgm: MigrationBuilder): void {
  pgm.createTable(
    'series_shares',
    {
      id: { type: 'uuid', primaryKey: true },
      sender_user_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
      recipient_user_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
      series_id: { type: 'integer', notNull: true, check: 'series_id > 0' },
      series_name: { type: 'text', notNull: true },
      series_localized_name: { type: 'text' },
      series_image_url: { type: 'text' },
      series_genres: { type: 'jsonb', notNull: true, default: pgm.func("'[]'::jsonb") },
      series_rating: { type: 'double precision' },
      series_tvmaze_url: { type: 'text', notNull: true },
      note: { type: 'text', check: 'note IS NULL OR char_length(note) <= 280' },
      read_at: { type: 'timestamptz' },
      dismissed_at: { type: 'timestamptz' },
      shared_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
    },
    {
      constraints: {
        check: 'sender_user_id <> recipient_user_id',
      },
    },
  );
  pgm.createIndex('series_shares', ['sender_user_id', 'recipient_user_id', 'series_id'], {
    name: 'idx_series_shares_active_unique',
    unique: true,
    where: 'dismissed_at IS NULL',
  });
  pgm.createIndex(
    'series_shares',
    ['recipient_user_id', 'dismissed_at', 'read_at', { name: 'shared_at', sort: 'DESC' }],
    { name: 'idx_series_shares_inbox' },
  );
}

export function down(pgm: MigrationBuilder): void {
  pgm.dropTable('series_shares');
}
