import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

const VISIBILITY_CHECK = "visibility IN ('private', 'selected', 'friends', 'public')";

export function up(pgm: MigrationBuilder): void {
  pgm.addColumn('user_lists', {
    visibility: { type: 'text', notNull: true, default: 'private', check: VISIBILITY_CHECK },
  });
  pgm.createTable(
    'list_shares',
    {
      list_id: { type: 'text', notNull: true, references: 'user_lists', onDelete: 'CASCADE' },
      shared_with_user_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
      shared_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
    },
    { constraints: { primaryKey: ['list_id', 'shared_with_user_id'] } },
  );
  pgm.createIndex('list_shares', ['shared_with_user_id', { name: 'shared_at', sort: 'DESC' }], {
    name: 'idx_list_shares_recipient',
  });
}

export function down(pgm: MigrationBuilder): void {
  pgm.dropTable('list_shares');
  pgm.dropColumn('user_lists', 'visibility');
}
