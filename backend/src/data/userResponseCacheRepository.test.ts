import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PersonProfile } from '../types/person';
import type { SearchResponse } from '../types/search';
import type { SeriesProfile } from '../types/series';
import { closeDatabase, type DatabaseClient } from './database';
import { hashNormalizedSearchQuery } from './searchQueryNormalizer';
import { openTestDatabase, resetTestDatabase } from './testDatabase';
import { UserResponseCacheRepository } from './userResponseCacheRepository';

describe('UserResponseCacheRepository (IT-01)', () => {
  let db: DatabaseClient;
  let repo: UserResponseCacheRepository;
  let userId: string;

  beforeAll(async () => {
    db = await openTestDatabase();
    repo = new UserResponseCacheRepository(db);
  });

  beforeEach(async () => {
    userId = await resetTestDatabase(db);
  });

  afterAll(async () => {
    await closeDatabase(db);
  });

  it('IT-01: enforces GIN surgical invalidation without wiping unrelated cached searches or person profiles', async () => {
    const hashA = hashNormalizedSearchQuery('breaking bad');
    const hashB = hashNormalizedSearchQuery('the office');
    const dummySearch = (query: string) => ({ query, type: 'series', locale: 'en', total: 0, items: [] }) as SearchResponse;
    await repo.upsertSearch({ userId, searchType: 'series', queryHash: hashA, locale: 'en', normalizedQuery: 'breaking bad', payload: dummySearch('breaking bad'), referencedSeriesIds: [169], referencedPersonIds: [], ttlMs: 60_000 });
    await repo.upsertSearch({ userId, searchType: 'series', queryHash: hashB, locale: 'en', normalizedQuery: 'the office', payload: dummySearch('the office'), referencedSeriesIds: [526], referencedPersonIds: [], ttlMs: 60_000 });
    await repo.upsertPersonProfile({ userId, personId: 10, locale: 'en', payload: { id: 10, name: 'Bryan' } as PersonProfile, referencedSeriesIds: [169], ttlMs: 60_000 });
    await repo.upsertPersonProfile({ userId, personId: 20, locale: 'en', payload: { id: 20, name: 'Steve' } as PersonProfile, referencedSeriesIds: [526], ttlMs: 60_000 });

    expect(await repo.deleteSeriesBadgesForUser(userId, 169)).toBe(2);
    expect(await repo.getSearch({ userId, searchType: 'series', queryHash: hashA, locale: 'en' })).toBeNull();
    expect(await repo.getSearch({ userId, searchType: 'series', queryHash: hashB, locale: 'en' })).not.toBeNull();
    expect(await repo.getPersonProfile({ userId, personId: 10, locale: 'en' })).toBeNull();
    expect(await repo.getPersonProfile({ userId, personId: 20, locale: 'en' })).not.toBeNull();
  });

  it('IT-01: respects calendar_date rollover and purgeExpired on user response caches', async () => {
    const payload = { id: 169, name: 'Breaking Bad' } as SeriesProfile;
    await repo.upsertSeriesProfile({ userId, seriesId: 169, locale: 'en', calendarDate: '2026-12-17', payload, ttlMs: 60_000 });
    expect(await repo.getSeriesProfile({ userId, seriesId: 169, locale: 'en', calendarDate: '2026-12-17' })).not.toBeNull();
    expect(await repo.getSeriesProfile({ userId, seriesId: 169, locale: 'en', calendarDate: '2026-12-18' })).toBeNull();

    await repo.upsertSeriesProfile({ userId, seriesId: 999, locale: 'en', calendarDate: '2026-12-18', payload, ttlMs: -5_000 });
    expect(await repo.purgeExpired()).toBe(1);
    expect(await repo.getSeriesProfile({ userId, seriesId: 169, locale: 'en', calendarDate: '2026-12-17' })).not.toBeNull();
  });

  it('IT-02: surgically invalidates user_series_profile_cache by referenced_person_ids', async () => {
    const otherRes = await db.query<{ id: string }>(
      `INSERT INTO users (id, username, email, role, client_salt, password_hash)
       VALUES (gen_random_uuid(), 'other-cache-user', 'other@example.com', 'USER', 'salt', 'hash') RETURNING id`,
    );
    const otherUserId = otherRes.rows[0].id;
    const payload = { id: 169, name: 'Breaking Bad' } as SeriesProfile;
    const otherPayload = { id: 526, name: 'The Office' } as SeriesProfile;
    await repo.upsertSeriesProfile({ userId, seriesId: 169, locale: 'en', calendarDate: '2026-12-18', payload, referencedPersonIds: [14245, 29873], ttlMs: 60_000 });
    await repo.upsertSeriesProfile({ userId, seriesId: 526, locale: 'en', calendarDate: '2026-12-18', payload: otherPayload, referencedPersonIds: [20], ttlMs: 60_000 });
    await repo.upsertSeriesProfile({ userId: otherUserId, seriesId: 169, locale: 'en', calendarDate: '2026-12-18', payload, referencedPersonIds: [14245], ttlMs: 60_000 });
    expect(await repo.deletePersonBadgesForUser(userId, 14245)).toBe(1);
    expect(await repo.getSeriesProfile({ userId, seriesId: 169, locale: 'en', calendarDate: '2026-12-18' })).toBeNull();
    expect(await repo.getSeriesProfile({ userId, seriesId: 526, locale: 'en', calendarDate: '2026-12-18' })).not.toBeNull();
    expect(await repo.getSeriesProfile({ userId: otherUserId, seriesId: 169, locale: 'en', calendarDate: '2026-12-18' })).not.toBeNull();
  });
});
