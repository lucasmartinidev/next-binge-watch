import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { closeDatabase, type DatabaseClient } from './database';
import { openTestDatabase } from './testDatabase';

const EXPECTED_TABLES = [
  'tvmaze_search_shows_cache',
  'tvmaze_search_people_cache',
  'tvmaze_shows_cache',
  'tvmaze_show_crew_cache',
  'tvmaze_show_akas_cache',
  'tvmaze_people_cache',
  'tvmaze_person_cast_credits_cache',
  'tvmaze_person_crew_credits_cache',
  'tvmaze_shows_page_cache',
];

describe('TVmaze Postgres Cache Migration (IT-01)', () => {
  let db: DatabaseClient;

  beforeAll(async () => {
    db = await openTestDatabase();
  });

  afterAll(async () => {
    await closeDatabase(db);
  });

  it('IT-01: creates all 9 TVmaze JSONB cache tables with expires_at indexes', async () => {
    const tablesRes = await db.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = ANY($1::text[])`,
      [EXPECTED_TABLES],
    );
    expect(tablesRes.rows.map((row) => row.table_name).sort()).toEqual([...EXPECTED_TABLES].sort());
    const idxRes = await db.query<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND tablename = ANY($1::text[]) AND indexname LIKE 'idx_%_expires_at'`,
      [EXPECTED_TABLES],
    );
    expect(idxRes.rows).toHaveLength(EXPECTED_TABLES.length);
  });

  it('IT-01: enforces JSONB payload column and expected primary keys on search and entity tables', async () => {
    const searchCols = await db.query<{ column_name: string; data_type: string }>(
      `SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'tvmaze_search_shows_cache'`,
    );
    const colMap = new Map(searchCols.rows.map((r) => [r.column_name, r.data_type]));
    expect(colMap.get('query_hash')).toBe('character');
    expect(colMap.get('normalized_query')).toBe('text');
    expect(colMap.get('payload')).toBe('jsonb');
    expect(colMap.get('expires_at')).toBe('timestamp with time zone');
    const entityCols = await db.query<{ column_name: string; data_type: string }>(
      `SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'tvmaze_person_cast_credits_cache'`,
    );
    const entityMap = new Map(entityCols.rows.map((r) => [r.column_name, r.data_type]));
    expect(entityMap.get('person_id')).toBe('integer');
    expect(entityMap.get('payload')).toBe('jsonb');
  });

  it('IT-01: migration up creates and down drops all 9 tables reversibly in reverse order', async () => {
    const migrationPath = path.resolve(process.cwd(), 'migrations/1765400000000_tvmaze-postgres-cache.ts');
    const migration = (await import(migrationPath)) as { up: (pgm: unknown) => void; down: (pgm: unknown) => void };
    const createdTables: string[] = [];
    const createdIndexes: string[] = [];
    const droppedTables: string[] = [];
    const pgm = {
      func: (sql: string) => sql,
      createTable: vi.fn((table: string) => { createdTables.push(table); }),
      createIndex: vi.fn((table: string, _col: string, opts?: { name?: string }) => {
        createdIndexes.push(opts?.name ?? table);
      }),
      dropTable: vi.fn((table: string) => { droppedTables.push(table); }),
    };
    migration.up(pgm);
    migration.down(pgm);
    expect(createdTables).toEqual(EXPECTED_TABLES);
    expect(createdIndexes).toHaveLength(EXPECTED_TABLES.length);
    expect(droppedTables).toEqual([...EXPECTED_TABLES].reverse());
  });
});
