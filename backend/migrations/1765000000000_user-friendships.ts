import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

function buildFriendRequestColumns(pgm: MigrationBuilder): ColumnDefinitions {
  return {
    id: { type: 'uuid', primaryKey: true },
    sender_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
    recipient_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
    message: { type: 'text', check: 'message IS NULL OR char_length(message) <= 200' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
  };
}

function buildFriendshipColumns(pgm: MigrationBuilder): ColumnDefinitions {
  return {
    user_low_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
    user_high_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
  };
}

function buildBlockColumns(pgm: MigrationBuilder): ColumnDefinitions {
  return {
    blocker_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
    blocked_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
  };
}

export function up(pgm: MigrationBuilder): void {
  pgm.createTable('friend_requests', buildFriendRequestColumns(pgm), {
    constraints: { check: 'sender_id <> recipient_id' },
  });
  pgm.sql('CREATE UNIQUE INDEX idx_friend_requests_pair ON friend_requests (LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id));');
  pgm.createIndex('friend_requests', ['recipient_id', { name: 'created_at', sort: 'DESC' }], {
    name: 'idx_friend_requests_recipient_created',
  });
  pgm.createIndex('friend_requests', ['sender_id', { name: 'created_at', sort: 'DESC' }], {
    name: 'idx_friend_requests_sender_created',
  });
  pgm.createTable('user_friendships', buildFriendshipColumns(pgm), {
    constraints: { primaryKey: ['user_low_id', 'user_high_id'], check: 'user_low_id < user_high_id' },
  });
  pgm.createIndex('user_friendships', ['user_high_id'], { name: 'idx_user_friendships_high' });
  pgm.createTable('user_blocks', buildBlockColumns(pgm), {
    constraints: { primaryKey: ['blocker_id', 'blocked_id'], check: 'blocker_id <> blocked_id' },
  });
  pgm.createIndex('user_blocks', ['blocked_id'], { name: 'idx_user_blocks_blocked' });
}

export function down(pgm: MigrationBuilder): void {
  pgm.dropTable('user_blocks');
  pgm.dropTable('user_friendships');
  pgm.dropTable('friend_requests');
}
