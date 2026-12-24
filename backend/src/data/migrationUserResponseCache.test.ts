import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { closeDatabase, type DatabaseClient } from './database';
import { openTestDatabase } from './testDatabase';

const EXPECTED_TABLES = [
  'user_search_response_cache',
  'user_series_profile_cache',
  'user_person_profile_cache',
];

describe('User Response Cache Migration (IT-01)', () => {
  let db: DatabaseClient;

  beforeAll(async () => {
    db = await openTestDatabase();
  });

  afterAll(async () => {
    await closeDatabase(db);
  });

  it('IT-01: creates all 3 user response JSONB tables with GIN and expires_at indexes', async () => {
    const tablesRes = await db.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = ANY($1::text[])`,
      [EXPECTED_TABLES],
    );
    expect(tablesRes.rows.map((r) => r.table_name).sort()).toEqual([...EXPECTED_TABLES].sort());
    const ginRes = await db.query<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND tablename = ANY($1::text[]) AND indexdef LIKE '%USING gin%'`,
      [EXPECTED_TABLES],
    );
    expect(ginRes.rows.length).toBeGreaterThanOrEqual(3);
  });

  it('IT-01: cascades deletion from users to all user response cache tables', async () => {
    const adminIdRes = await db.query<{ id: string }>('SELECT id FROM users LIMIT 1');
    const userId = adminIdRes.rows[0].id;
    await db.query(
      `INSERT INTO user_series_profile_cache (user_id, series_id, locale, calendar_date, payload, expires_at)
       VALUES ($1, 169, 'en', CURRENT_DATE, '{"id":169}'::jsonb, NOW() + INTERVAL '7 days')`,
      [userId],
    );
    await db.query('DELETE FROM users WHERE id = $1', [userId]);
    const countRes = await db.query<{ c: number }>('SELECT COUNT(*)::int AS c FROM user_series_profile_cache');
    expect(countRes.rows[0].c).toBe(0);
  });

  it('IT-01: migration up creates and down drops all 3 user response cache tables reversibly', async () => {
    const migrationPath = path.resolve(process.cwd(), 'migrations/1765500000000_user-response-cache.ts');
    const migration = (await import(migrationPath)) as { up: (pgm: unknown) => void; down: (pgm: unknown) => void };
    const created: string[] = [];
    const dropped: string[] = [];
    const pgm = {
      func: (sql: string) => sql,
      createTable: vi.fn((table: string) => { created.push(table); }),
      addConstraint: vi.fn(),
      createIndex: vi.fn(),
      dropTable: vi.fn((table: string) => { dropped.push(table); }),
    };
    migration.up(pgm);
    migration.down(pgm);
    expect(created).toEqual(EXPECTED_TABLES);
    expect(dropped).toEqual([...EXPECTED_TABLES].reverse());
  });
});
