import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDatabase, type DatabaseClient } from './database';
import { hashNormalizedSearchQuery } from './searchQueryNormalizer';
import { openTestDatabase, resetTestDatabase } from './testDatabase';
import { TvmazeCacheRepository } from './tvmazeCacheRepository';

describe('TvmazeCacheRepository (IT-01)', () => {
  let db: DatabaseClient;
  let repo: TvmazeCacheRepository;

  beforeAll(async () => {
    db = await openTestDatabase();
    repo = new TvmazeCacheRepository(db);
  });

  beforeEach(async () => {
    await resetTestDatabase(db);
  });

  afterAll(async () => {
    await closeDatabase(db);
  });

  it('IT-01: upserts search and entity payloads idempotently and detects expiration', async () => {
    const hash = hashNormalizedSearchQuery('breaking bad');
    await repo.upsert({
      endpoint: 'search_shows',
      key: hash,
      normalizedQuery: 'breaking bad',
      payload: [{ score: 1, show: { id: 169 } }],
      ttlMs: 60_000,
    });
    const fresh = await repo.get<Array<{ score: number }>>('search_shows', hash);
    expect(fresh?.isExpired).toBe(false);
    expect(fresh?.payload).toHaveLength(1);
    await repo.upsert({
      endpoint: 'search_shows',
      key: hash,
      normalizedQuery: 'breaking bad',
      payload: [{ score: 2, show: { id: 169 } }],
      ttlMs: -5_000,
    });
    const updated = await repo.get<Array<{ score: number }>>('search_shows', hash);
    expect(updated?.isExpired).toBe(true);
    expect(updated?.payload[0].score).toBe(2);
  });

  it('IT-01: purgeExpired deletes only rows older than staleRetentionMs past expires_at', async () => {
    const retentionMs = 30 * 24 * 60 * 60 * 1000;
    const recentExpiredMs = -(2 * 24 * 60 * 60 * 1000);
    const oldExpiredMs = -(35 * 24 * 60 * 60 * 1000);
    await repo.upsert({ endpoint: 'show', key: 1, payload: { id: 1 }, ttlMs: recentExpiredMs });
    await repo.upsert({ endpoint: 'show', key: 2, payload: { id: 2 }, ttlMs: oldExpiredMs });
    const deleted = await repo.purgeExpired(retentionMs);
    expect(deleted).toBe(1);
    expect(await repo.get('show', 1)).not.toBeNull();
    expect(await repo.get('show', 2)).toBeNull();
  });
});
