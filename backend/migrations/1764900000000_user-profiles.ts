import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

const AVATAR_COLOR_CHECK = "avatar_color IN ('cyan','violet','pink','amber','emerald','orange','sky','yellow')";
const VISIBILITY_VALUES = "('private','friends','public')";

function buildProfileColumns(pgm: MigrationBuilder): ColumnDefinitions {
  return {
    user_id: { type: 'uuid', primaryKey: true, references: 'users', onDelete: 'CASCADE' },
    display_name: { type: 'text', check: 'display_name IS NULL OR char_length(display_name) <= 60' },
    bio: { type: 'text', check: 'bio IS NULL OR char_length(bio) <= 280' },
    avatar_color: { type: 'text', notNull: true, default: 'cyan', check: AVATAR_COLOR_CHECK },
    country: { type: 'text', check: "country IS NULL OR country ~ '^[A-Z]{2}$'" },
    visibility_display_name: { type: 'text', notNull: true, default: 'public', check: `visibility_display_name IN ${VISIBILITY_VALUES}` },
    visibility_avatar: { type: 'text', notNull: true, default: 'public', check: `visibility_avatar IN ${VISIBILITY_VALUES}` },
    visibility_bio: { type: 'text', notNull: true, default: 'private', check: `visibility_bio IN ${VISIBILITY_VALUES}` },
    visibility_country: { type: 'text', notNull: true, default: 'private', check: `visibility_country IN ${VISIBILITY_VALUES}` },
    visibility_member_since: { type: 'text', notNull: true, default: 'private', check: `visibility_member_since IN ${VISIBILITY_VALUES}` },
    visibility_stats: { type: 'text', notNull: true, default: 'private', check: `visibility_stats IN ${VISIBILITY_VALUES}` },
    visibility_subscriptions: { type: 'text', notNull: true, default: 'private', check: `visibility_subscriptions IN ${VISIBILITY_VALUES}` },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
  };
}

export function up(pgm: MigrationBuilder): void {
  pgm.createTable('user_profiles', buildProfileColumns(pgm));
  pgm.sql('INSERT INTO user_profiles (user_id) SELECT id FROM users ON CONFLICT (user_id) DO NOTHING;');
}

export function down(pgm: MigrationBuilder): void {
  pgm.dropTable('user_profiles');
}
