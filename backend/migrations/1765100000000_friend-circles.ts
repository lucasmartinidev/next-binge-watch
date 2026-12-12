import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

const COLOR_CHECK = "color IN ('cyan','violet','pink','amber','emerald','orange','sky','yellow')";

function buildCircleColumns(pgm: MigrationBuilder): ColumnDefinitions {
  return {
    id: { type: 'uuid', primaryKey: true },
    user_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
    name: { type: 'text', notNull: true, check: 'char_length(btrim(name)) BETWEEN 1 AND 50' },
    color: { type: 'text', notNull: true, default: 'cyan', check: COLOR_CHECK },
    description: { type: 'text', check: 'description IS NULL OR char_length(description) <= 140' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
  };
}

function buildMemberColumns(pgm: MigrationBuilder): ColumnDefinitions {
  return {
    circle_id: { type: 'uuid', notNull: true, references: 'friend_circles', onDelete: 'CASCADE' },
    friend_user_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
    added_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
  };
}

export function up(pgm: MigrationBuilder): void {
  pgm.createTable('friend_circles', buildCircleColumns(pgm));
  pgm.sql('CREATE UNIQUE INDEX idx_friend_circles_owner_lower_name ON friend_circles (user_id, LOWER(name));');
  pgm.createIndex('friend_circles', ['user_id'], { name: 'idx_friend_circles_owner' });
  pgm.createTable('friend_circle_members', buildMemberColumns(pgm), {
    constraints: { primaryKey: ['circle_id', 'friend_user_id'] },
  });
  pgm.createIndex('friend_circle_members', ['friend_user_id'], { name: 'idx_friend_circle_members_friend' });
}

export function down(pgm: MigrationBuilder): void {
  pgm.dropTable('friend_circle_members');
  pgm.dropTable('friend_circles');
}
