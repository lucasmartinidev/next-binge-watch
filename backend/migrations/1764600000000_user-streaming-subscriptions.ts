import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

const MAX_NOTES_LENGTH = 500;

function buildColumns(pgm: MigrationBuilder): ColumnDefinitions {
  return {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    user_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
    streaming_service_id: { type: 'uuid', notNull: true, references: 'streaming_services', onDelete: 'RESTRICT' },
    status: { type: 'text', notNull: true, default: 'active', check: "status IN ('active', 'inactive')" },
    start_date: { type: 'date', notNull: true },
    end_date: { type: 'date' },
    renewal_period: { type: 'text', notNull: true, check: "renewal_period IN ('monthly', 'yearly')" },
    price: { type: 'numeric(10, 2)', check: 'price IS NULL OR price >= 0' },
    currency: { type: 'text', notNull: true, default: 'BRL', check: "currency ~ '^[A-Z]{3}$'" },
    notes: { type: 'text', check: `notes IS NULL OR char_length(notes) <= ${MAX_NOTES_LENGTH}` },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('NOW()') },
  };
}

function addConstraintsAndIndexes(pgm: MigrationBuilder): void {
  pgm.addConstraint('user_streaming_subscriptions', 'chk_user_subscriptions_status_end_date', {
    check: "(status = 'active' AND end_date IS NULL) OR (status = 'inactive' AND end_date IS NOT NULL)",
  });
  pgm.addConstraint('user_streaming_subscriptions', 'chk_user_subscriptions_date_order', {
    check: 'end_date IS NULL OR end_date >= start_date',
  });
  pgm.sql(
    "CREATE UNIQUE INDEX idx_user_subscriptions_active_unique ON user_streaming_subscriptions (user_id, streaming_service_id) WHERE status = 'active';",
  );
  pgm.sql(
    'CREATE INDEX idx_user_subscriptions_user_order ON user_streaming_subscriptions (user_id, status ASC, start_date DESC, end_date DESC);',
  );
  pgm.sql(
    'CREATE INDEX idx_user_subscriptions_service_id ON user_streaming_subscriptions (streaming_service_id);',
  );
}

export function up(pgm: MigrationBuilder): void {
  pgm.createTable('user_streaming_subscriptions', buildColumns(pgm));
  addConstraintsAndIndexes(pgm);
}

export function down(pgm: MigrationBuilder): void {
  pgm.dropTable('user_streaming_subscriptions');
}
