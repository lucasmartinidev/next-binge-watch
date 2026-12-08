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
  if (count !== undefined) args.push(String(count));
  await runExecFile(process.execPath, args, {
    cwd: BACKEND_ROOT,
    env: { ...process.env, TEST_DATABASE_URL: getTestDatabaseUrl() },
  });
}

async function seedTrackedSeries(db: DatabaseClient, adminId: string): Promise<{ userId: string; serviceId: string }> {
  await db.query(
    "INSERT INTO watchlist_items (user_id, series_id, name, status, tvmaze_url) VALUES ($1, 169, 'Breaking Bad', 'watching', 'https://www.tvmaze.com/shows/169')",
    [adminId],
  );
  const svcRes = await db.query("SELECT id FROM streaming_services WHERE name = 'Netflix' LIMIT 1");
  return { userId: adminId, serviceId: String(svcRes.rows[0].id) };
}

describe('Watch Streamings Migration & Constraints (IT-08)', () => {
  let db: DatabaseClient;

  beforeAll(async () => { db = await openTestDatabase(); });
  afterAll(async () => {
    await runTestMigration('up');
    await resetTestDatabase(db);
    await closeDatabase(db);
  });

  it('enforces status-dependent date check constraints directly in PostgreSQL', async () => {
    const adminId = await resetTestDatabase(db);
    const { userId, serviceId } = await seedTrackedSeries(db, adminId);
    const badSqls = [
      "INSERT INTO user_series_watch_streamings (user_id, series_id, streaming_service_id, watch_status, started_at, finished_at) VALUES ($1, 169, $2, 'want_to_watch', '2026-01-01', '2026-02-01')",
      "INSERT INTO user_series_watch_streamings (user_id, series_id, streaming_service_id, watch_status, started_at, finished_at) VALUES ($1, 169, $2, 'watching', NULL, NULL)",
      "INSERT INTO user_series_watch_streamings (user_id, series_id, streaming_service_id, watch_status, started_at, finished_at) VALUES ($1, 169, $2, 'watching', '2026-01-01', '2026-02-01')",
      "INSERT INTO user_series_watch_streamings (user_id, series_id, streaming_service_id, watch_status, started_at, finished_at) VALUES ($1, 169, $2, 'watched', NULL, '2026-02-01')",
      "INSERT INTO user_series_watch_streamings (user_id, series_id, streaming_service_id, watch_status, started_at, finished_at) VALUES ($1, 169, $2, 'watched', '2026-01-01', NULL)",
      "INSERT INTO user_series_watch_streamings (user_id, series_id, streaming_service_id, watch_status, started_at, finished_at) VALUES ($1, 169, $2, 'watched', '2026-05-01', '2026-04-01')",
      "INSERT INTO user_series_watch_streamings (user_id, series_id, streaming_service_id, watch_status) VALUES ($1, 169, $2, 'paused')",
    ];
    for (const sql of badSqls) {
      await expect(db.query(sql, [userId, serviceId])).rejects.toMatchObject({ code: '23514' });
    }
  });

  it('supports multiple entries per series, ON DELETE RESTRICT on service, and ON DELETE CASCADE from watchlist_items', async () => {
    const adminId = await resetTestDatabase(db);
    const { userId, serviceId } = await seedTrackedSeries(db, adminId);
    await db.query(
      "INSERT INTO user_series_watch_streamings (user_id, series_id, streaming_service_id, watch_status, started_at, finished_at) VALUES ($1, 169, $2, 'watched', '2023-01-10', '2023-02-05'), ($1, 169, $2, 'watching', '2026-12-01', NULL)",
      [userId, serviceId],
    );
    await expect(db.query('DELETE FROM streaming_services WHERE id = $1', [serviceId])).rejects.toMatchObject({ code: '23001' });
    await db.query('DELETE FROM watchlist_items WHERE user_id = $1 AND series_id = 169', [userId]);
    const remaining = await db.query('SELECT COUNT(*)::int AS total FROM user_series_watch_streamings WHERE user_id = $1', [userId]);
    expect(remaining.rows[0].total).toBe(0);
  });

  it('rolls back cleanly with down and restores schema with up', async () => {
    const countRes = await db.query("SELECT COUNT(*)::int AS total FROM pgmigrations WHERE name >= '1764700000000'");
    await runTestMigration('down', Number(countRes.rows[0].total));
    try {
      const dropped = await db.query("SELECT to_regclass('public.user_series_watch_streamings') AS table_name");
      expect(dropped.rows[0].table_name).toBeNull();
    } finally {
      await runTestMigration('up');
    }
    const restored = await db.query("SELECT to_regclass('public.user_series_watch_streamings') AS table_name");
    expect(restored.rows[0].table_name).toBe('user_series_watch_streamings');
  });
});
