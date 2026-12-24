import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { closeDatabase, type DatabaseClient } from './database';
import { openTestDatabase } from './testDatabase';

describe('Series Cache Person IDs Migration (UT-06)', () => {
  let db: DatabaseClient;

  beforeAll(async () => {
    db = await openTestDatabase();
  });

  afterAll(async () => {
    await closeDatabase(db);
  });

  it('UT-06: adds referenced_person_ids column and GIN index to user_series_profile_cache', async () => {
    const colRes = await db.query<{ column_name: string; data_type: string; is_nullable: string }>(
      `SELECT column_name, data_type, is_nullable FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'user_series_profile_cache' AND column_name = 'referenced_person_ids'`,
    );
    expect(colRes.rows).toEqual([
      { column_name: 'referenced_person_ids', data_type: 'ARRAY', is_nullable: 'NO' },
    ]);
    const idxRes = await db.query<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'user_series_profile_cache'
       AND indexname = 'idx_user_series_cache_person_ids' AND indexdef LIKE '%USING gin%'`,
    );
    expect(idxRes.rows).toHaveLength(1);
  });

  it('UT-06: migration up adds column, index, truncates cache, and down cleanly reverses schema', async () => {
    const migrationPath = path.resolve(process.cwd(), 'migrations/1765600000000_series-cache-person-ids.ts');
    const migration = (await import(migrationPath)) as { up: (pgm: unknown) => void; down: (pgm: unknown) => void };
    const calls: string[] = [];
    const pgm = {
      func: (sql: string) => sql,
      addColumn: vi.fn((table: string, cols: Record<string, unknown>) => { calls.push(`addColumn:${table}:${Object.keys(cols).join(',')}`); }),
      createIndex: vi.fn((table: string, _col: string, opts: { name: string }) => { calls.push(`createIndex:${table}:${opts.name}`); }),
      sql: vi.fn((query: string) => { calls.push(`sql:${query}`); }),
      dropIndex: vi.fn((table: string, _col: string, opts: { name: string }) => { calls.push(`dropIndex:${table}:${opts.name}`); }),
      dropColumn: vi.fn((table: string, col: string) => { calls.push(`dropColumn:${table}:${col}`); }),
    };
    migration.up(pgm);
    migration.down(pgm);
    expect(calls).toEqual([
      'addColumn:user_series_profile_cache:referenced_person_ids',
      'createIndex:user_series_profile_cache:idx_user_series_cache_person_ids',
      'sql:TRUNCATE TABLE user_series_profile_cache;',
      'dropIndex:user_series_profile_cache:idx_user_series_cache_person_ids',
      'dropColumn:user_series_profile_cache:referenced_person_ids',
    ]);
  });
});
