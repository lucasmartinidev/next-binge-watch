import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closeDatabase, type DatabaseClient } from './database';
import { buildSeedStreamingServicesSql, INITIAL_STREAMING_SERVICES } from './streamingServiceSeed';
import { getTestDatabaseUrl, openTestDatabase, resetTestDatabase } from './testDatabase';

const runExecFile = promisify(execFile);
const BACKEND_ROOT = resolve(__dirname, '../..');
const MIGRATE_BIN = resolve(BACKEND_ROOT, 'node_modules/node-pg-migrate/bin/node-pg-migrate.js');
const PRELOAD_ENV = resolve(BACKEND_ROOT, 'scripts/preload-env.cjs');
const EXPECTED_SEED_NAMES = INITIAL_STREAMING_SERVICES.map((item) => item.name);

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

describe('Streaming Services Migration & Constraints (IT-08)', () => {
  let db: DatabaseClient;

  beforeAll(async () => {
    db = await openTestDatabase();
  });

  afterAll(async () => {
    await runTestMigration('up');
    await resetTestDatabase(db);
    await closeDatabase(db);
  });

  it('seeds all 6 Brazilian streaming services with UUIDs, BR countries, and active flag', async () => {
    const res = await db.query(
      'SELECT id, name, website_url, logo_url, countries, is_active FROM streaming_services ORDER BY LOWER(name) ASC',
    );
    expect(res.rows).toHaveLength(6);
    expect(res.rows.map((row) => row.name)).toEqual(EXPECTED_SEED_NAMES);
    const seedSql = buildSeedStreamingServicesSql();
    expect(seedSql).toContain('ON CONFLICT DO NOTHING');
    expect(seedSql).toContain("ARRAY['BR']::text[]");
    for (const row of res.rows) {
      expect(String(row.id)).toMatch(/^[0-9a-f-]{36}$/i);
      expect(row.logo_url).toBeNull();
      expect(row.countries).toEqual(['BR']);
      expect(row.is_active).toBe(true);
    }
  });

  it('enforces case-insensitive unique name, non-empty name, and non-empty countries constraints', async () => {
    await resetTestDatabase(db);
    await expect(
      db.query(
        "INSERT INTO streaming_services (name, website_url, countries) VALUES ('netflix', 'https://netflix.com', ARRAY['BR'])",
      ),
    ).rejects.toMatchObject({ code: '23505' });
    await expect(
      db.query(
        "INSERT INTO streaming_services (name, website_url, countries) VALUES ('   ', 'https://example.com', ARRAY['BR'])",
      ),
    ).rejects.toMatchObject({ code: '23514' });
    await expect(
      db.query(
        "INSERT INTO streaming_services (name, website_url, countries) VALUES ('MUBI', 'https://mubi.com', ARRAY[]::text[])",
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('rolls back cleanly with down and re-applies seeded catalog with up', async () => {
    const appliedRes = await db.query("SELECT COUNT(*)::int AS total FROM pgmigrations WHERE name >= '1764500000000'");
    await runTestMigration('down', Number(appliedRes.rows[0].total));
    try {
      const dropped = await db.query("SELECT to_regclass('public.streaming_services') AS table_name");
      expect(dropped.rows[0].table_name).toBeNull();
    } finally {
      await runTestMigration('up');
    }
    const restored = await db.query("SELECT to_regclass('public.streaming_services') AS table_name");
    expect(restored.rows[0].table_name).toBe('streaming_services');
    const countRes = await db.query('SELECT COUNT(*)::int AS total FROM streaming_services');
    expect(countRes.rows[0].total).toBe(6);
  });
});
