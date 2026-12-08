import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closeDatabase, type DatabaseClient } from './database';
import { getTestDatabaseUrl, openTestDatabase, resetTestDatabase } from './testDatabase';

const runExecFile = promisify(execFile);
const BACKEND_ROOT = resolve(__dirname, '../..');
const MIGRATE_BIN = resolve(BACKEND_ROOT, 'node_modules/node-pg-migrate/bin/node-pg-migrate.js');
const PRELOAD_ENV = resolve(BACKEND_ROOT, 'scripts/preload-env.cjs');

async function runTestMigration(direction: 'up' | 'down', count?: number): Promise<void> {
  const args = ['-r', PRELOAD_ENV, MIGRATE_BIN, direction, '-m', 'migrations', '-d', 'TEST_DATABASE_URL'];
  if (count !== undefined) {
    args.push(String(count));
  }
  await runExecFile(process.execPath, args, {
    cwd: BACKEND_ROOT,
    env: { ...process.env, TEST_DATABASE_URL: getTestDatabaseUrl() },
  });
}

async function seedContext(db: DatabaseClient, adminId: string): Promise<{ userId: string; serviceId: string }> {
  const svcRes = await db.query("SELECT id FROM streaming_services WHERE name = 'Netflix' LIMIT 1");
  return { userId: adminId, serviceId: String(svcRes.rows[0].id) };
}

describe('User Streaming Subscriptions Migration & Constraints (IT-08)', () => {
  let db: DatabaseClient;

  beforeAll(async () => {
    db = await openTestDatabase();
  });

  afterAll(async () => {
    await runTestMigration('up');
    await resetTestDatabase(db);
    await closeDatabase(db);
  });

  it('enforces check constraints for status/end_date consistency, date order, price, currency, and notes', async () => {
    const adminId = await resetTestDatabase(db);
    const { userId, serviceId } = await seedContext(db, adminId);
    const badQueries = [
      "INSERT INTO user_streaming_subscriptions (user_id, streaming_service_id, status, start_date, end_date, renewal_period) VALUES ($1, $2, 'active', '2026-01-01', '2026-02-01', 'monthly')",
      "INSERT INTO user_streaming_subscriptions (user_id, streaming_service_id, status, start_date, end_date, renewal_period) VALUES ($1, $2, 'inactive', '2026-01-01', NULL, 'monthly')",
      "INSERT INTO user_streaming_subscriptions (user_id, streaming_service_id, status, start_date, end_date, renewal_period) VALUES ($1, $2, 'inactive', '2026-05-01', '2026-04-01', 'monthly')",
      "INSERT INTO user_streaming_subscriptions (user_id, streaming_service_id, start_date, renewal_period, price) VALUES ($1, $2, '2026-01-01', 'monthly', -1.00)",
      "INSERT INTO user_streaming_subscriptions (user_id, streaming_service_id, start_date, renewal_period, currency) VALUES ($1, $2, '2026-01-01', 'monthly', 'brl')",
      "INSERT INTO user_streaming_subscriptions (user_id, streaming_service_id, start_date, renewal_period) VALUES ($1, $2, '2026-01-01', 'weekly')",
    ];
    for (const sql of badQueries) {
      await expect(db.query(sql, [userId, serviceId])).rejects.toMatchObject({ code: '23514' });
    }
    await expect(
      db.query(
        'INSERT INTO user_streaming_subscriptions (user_id, streaming_service_id, start_date, renewal_period, notes) VALUES ($1, $2, $3, $4, $5)',
        [userId, serviceId, '2026-01-01', 'monthly', 'a'.repeat(501)],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('enforces single active uniqueness per user/service while allowing unlimited inactive history and FK restrict', async () => {
    const adminId = await resetTestDatabase(db);
    const { userId, serviceId } = await seedContext(db, adminId);
    await db.query(
      "INSERT INTO user_streaming_subscriptions (user_id, streaming_service_id, status, start_date, end_date, renewal_period) VALUES ($1, $2, 'inactive', '2024-01-01', '2024-06-01', 'monthly'), ($1, $2, 'inactive', '2025-01-01', '2025-06-01', 'monthly')",
      [userId, serviceId],
    );
    await db.query(
      "INSERT INTO user_streaming_subscriptions (user_id, streaming_service_id, start_date, renewal_period) VALUES ($1, $2, '2026-01-01', 'monthly')",
      [userId, serviceId],
    );
    await expect(
      db.query(
        "INSERT INTO user_streaming_subscriptions (user_id, streaming_service_id, start_date, renewal_period) VALUES ($1, $2, '2026-02-01', 'yearly')",
        [userId, serviceId],
      ),
    ).rejects.toMatchObject({ code: '23505' });
    await expect(db.query('DELETE FROM streaming_services WHERE id = $1', [serviceId])).rejects.toMatchObject({
      code: '23001',
    });
  });

  it('rolls back cleanly with down and restores schema with up', async () => {
    const countRes = await db.query("SELECT COUNT(*)::int AS total FROM pgmigrations WHERE name >= '1764600000000'");
    await runTestMigration('down', Number(countRes.rows[0].total));
    try {
      const dropped = await db.query("SELECT to_regclass('public.user_streaming_subscriptions') AS table_name");
      expect(dropped.rows[0].table_name).toBeNull();
    } finally {
      await runTestMigration('up');
    }
    const restored = await db.query("SELECT to_regclass('public.user_streaming_subscriptions') AS table_name");
    expect(restored.rows[0].table_name).toBe('user_streaming_subscriptions');
  });
});
