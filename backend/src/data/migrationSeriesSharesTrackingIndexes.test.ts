import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

describe('series_shares tracking indexes migration (UT-07)', () => {
  it('creates both tracking indexes on up and drops them on down', async () => {
    const migrationPath = path.resolve(
      process.cwd(),
      'migrations/1765800000000_series-shares-tracking-indexes.ts',
    );
    const migration = (await import(migrationPath)) as {
      up: (pgm: unknown) => void;
      down: (pgm: unknown) => void;
    };
    const calls: string[] = [];
    const pgm = {
      createIndex: vi.fn((table: string, _cols: unknown, opts: { name: string }) => {
        calls.push(`createIndex:${table}:${opts.name}`);
      }),
      dropIndex: vi.fn((table: string, _cols: unknown, opts: { name: string }) => {
        calls.push(`dropIndex:${table}:${opts.name}`);
      }),
    };
    migration.up(pgm);
    migration.down(pgm);
    expect(calls).toEqual([
      'createIndex:series_shares:idx_series_shares_sender_series',
      'createIndex:series_shares:idx_series_shares_recipient_series',
      'dropIndex:series_shares:idx_series_shares_recipient_series',
      'dropIndex:series_shares:idx_series_shares_sender_series',
    ]);
  });
});
