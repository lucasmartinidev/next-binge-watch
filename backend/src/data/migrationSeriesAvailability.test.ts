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

async function seedServiceAndContributor(db: DatabaseClient): Promise<{ serviceId: string; contributorId: string }> {
  const svcRes = await db.query("SELECT id FROM streaming_services WHERE name = 'Netflix' LIMIT 1");
  const userRes = await db.query(
    "INSERT INTO users (username, email, client_salt, password_hash, role) VALUES ('contrib-u', 'c@e.com', 'salt-contrib', 'hash', 'USER') RETURNING id",
  );
  return { serviceId: String(svcRes.rows[0].id), contributorId: String(userRes.rows[0].id) };
}

describe('Series Streaming Availability Migration & Constraints (IT-07)', () => {
  let db: DatabaseClient;

  beforeAll(async () => { db = await openTestDatabase(); });
  afterAll(async () => {
    await runTestMigration('up');
    await resetTestDatabase(db);
    await closeDatabase(db);
  });

  it('enforces country, series_id, and date-order check constraints directly in PostgreSQL', async () => {
    const adminId = await resetTestDatabase(db);
    const { serviceId } = await seedServiceAndContributor(db);
    const badSqls = [
      'INSERT INTO series_streaming_availability (series_id, streaming_service_id, country_code, created_by_user_id) VALUES (0, $1, \'BR\', $2)',
      'INSERT INTO series_streaming_availability (series_id, streaming_service_id, country_code, created_by_user_id) VALUES (169, $1, \'br\', $2)',
      'INSERT INTO series_streaming_availability (series_id, streaming_service_id, country_code, created_by_user_id) VALUES (169, $1, \'BRA\', $2)',
      "INSERT INTO series_streaming_availability (series_id, streaming_service_id, available_from, available_to, created_by_user_id) VALUES (169, $1, '2026-06-01', '2026-05-01', $2)",
    ];
    for (const sql of badSqls) {
      await expect(db.query(sql, [serviceId, adminId])).rejects.toMatchObject({ code: '23514' });
    }
  });

  it('enforces partial open-ended uniqueness while allowing historical periods, ON DELETE RESTRICT, and ON DELETE SET NULL', async () => {
    await resetTestDatabase(db);
    const { serviceId, contributorId } = await seedServiceAndContributor(db);
    const closedInsert = await db.query(
      "INSERT INTO series_streaming_availability (series_id, streaming_service_id, country_code, available_from, available_to, created_by_user_id, updated_by_user_id) VALUES (169, $1, 'BR', '2021-01-01', NULL, $2, $2) RETURNING id",
      [serviceId, contributorId],
    );
    await expect(
      db.query('INSERT INTO series_streaming_availability (series_id, streaming_service_id, country_code, available_from) VALUES (169, $1, \'BR\', \'2025-01-01\')', [serviceId]),
    ).rejects.toMatchObject({ code: '23505' });
    await db.query("UPDATE series_streaming_availability SET available_to = '2023-06-30' WHERE id = $1", [closedInsert.rows[0].id]);
    await db.query("INSERT INTO series_streaming_availability (series_id, streaming_service_id, country_code, available_from, available_to, created_by_user_id) VALUES (169, $1, 'BR', '2026-01-01', NULL, $2)", [serviceId, contributorId]);
    await expect(db.query('DELETE FROM streaming_services WHERE id = $1', [serviceId])).rejects.toMatchObject({ code: '23001' });
    await db.query('DELETE FROM users WHERE id = $1', [contributorId]);
    const preserved = await db.query('SELECT created_by_user_id, updated_by_user_id FROM series_streaming_availability WHERE series_id = 169 ORDER BY created_at ASC');
    expect(preserved.rows).toHaveLength(2);
    expect(preserved.rows[0]).toEqual({ created_by_user_id: null, updated_by_user_id: null });
  });

  it('rolls back cleanly with down and restores schema with up', async () => {
    const countRes = await db.query("SELECT COUNT(*)::int AS total FROM pgmigrations WHERE name >= '1764800000000'");
    await runTestMigration('down', Number(countRes.rows[0].total));
    try {
      const dropped = await db.query("SELECT to_regclass('public.series_streaming_availability') AS table_name");
      expect(dropped.rows[0].table_name).toBeNull();
    } finally {
      await runTestMigration('up');
    }
    const restored = await db.query("SELECT to_regclass('public.series_streaming_availability') AS table_name");
    expect(restored.rows[0].table_name).toBe('series_streaming_availability');
  });
});
