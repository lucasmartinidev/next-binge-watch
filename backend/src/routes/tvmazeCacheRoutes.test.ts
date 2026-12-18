import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { closeDatabase, type DatabaseClient } from '../data/database';
import { openTestDatabase, resetTestDatabase } from '../data/testDatabase';

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('TVmaze Postgres Cache Routes (IT-02, IT-03)', () => {
  let db: DatabaseClient;

  beforeAll(async () => {
    db = await openTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase(db);
  });

  afterAll(async () => {
    await closeDatabase(db);
  });

  it('IT-02: persists normalized searches and pre-sorted person credits across app restarts and deduplicates bursts', async () => {
    const fetchFirst = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes('/search/shows')) return makeJsonResponse([{ score: 1, show: { id: 169, name: 'Breaking Bad', url: 'https://tvmaze.com/shows/169' } }]);
      if (url.includes('/people/10/castcredits')) {
        return makeJsonResponse([
          { _embedded: { show: { id: 1, name: 'Old Show', premiered: '2012-01-01', url: 'u1' } } },
          { _embedded: { show: { id: 2, name: 'New Show', premiered: '2024-06-01', url: 'u2' } } },
        ]);
      }
      if (url.includes('/people/10/crewcredits')) return makeJsonResponse([]);
      if (url.includes('/people/10')) return makeJsonResponse({ id: 10, name: 'Actor', url: 'https://tvmaze.com/people/10' });
      return makeJsonResponse({}, 404);
    });
    const app1 = createApp({ db, fetchFn: fetchFirst as unknown as typeof fetch });
    const burst = await Promise.all([
      request(app1).get('/api/search?q=Br%C3%A9aking-B%C3%A1d!&type=series'),
      request(app1).get('/api/search?q=breaking%20bad&type=series'),
      request(app1).get('/api/search?q=%20BREAKING%20%20BAD%20&type=series'),
    ]);
    for (const res of burst) {
      expect(res.status).toBe(200);
      expect(res.body.items[0].id).toBe(169);
    }
    expect(fetchFirst).toHaveBeenCalledTimes(1);
    const personRes = await request(app1).get('/api/people/10');
    expect(personRes.status).toBe(200);
    expect(personRes.body.castCredits.map((c: { seriesId: number }) => c.seriesId)).toEqual([2, 1]);

    const fetchRestarted = vi.fn().mockRejectedValue(new Error('TVmaze should not be called'));
    const app2 = createApp({ db, fetchFn: fetchRestarted as unknown as typeof fetch });
    expect((await request(app2).get('/api/search?q=breaking+bad&type=series')).status).toBe(200);
    expect((await request(app2).get('/api/people/10')).body.castCredits.map((c: { seriesId: number }) => c.seriesId)).toEqual([2, 1]);
    expect(fetchRestarted).not.toHaveBeenCalled();
  });

  it('IT-03: serves stale-if-error when expired cached show fails upstream with 503', async () => {
    await db.query(
      `INSERT INTO tvmaze_shows_cache (series_id, payload, fetched_at, expires_at)
       VALUES ($1, $2::jsonb, NOW() - INTERVAL '8 days', NOW() - INTERVAL '1 day')`,
      [169, JSON.stringify({ id: 169, name: 'Stale Breaking Bad', url: 'https://tvmaze.com/shows/169', _embedded: { episodes: [], cast: [] } })],
    );
    await db.query(
      `INSERT INTO tvmaze_show_crew_cache (series_id, payload, fetched_at, expires_at)
       VALUES ($1, '[]'::jsonb, NOW(), NOW() + INTERVAL '7 days')`,
      [169],
    );
    const failingFetch = vi.fn().mockResolvedValue(new Response('', { status: 503 }));
    const app = createApp({ db, fetchFn: failingFetch as unknown as typeof fetch });
    const res = await request(app).get('/api/series/169');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Stale Breaking Bad');
    expect(failingFetch).toHaveBeenCalledTimes(1);
  });

  it('IT-03: serves stale-if-error on upstream 429 and queues bursts under rate-limit cap through Express routes', async () => {
    await db.query(
      `INSERT INTO tvmaze_people_cache (person_id, payload, fetched_at, expires_at)
       VALUES ($1, $2::jsonb, NOW() - INTERVAL '8 days', NOW() - INTERVAL '1 day')`,
      [77, JSON.stringify({ id: 77, name: 'Stale Actor', url: 'https://tvmaze.com/people/77' })],
    );
    await db.query(
      `INSERT INTO tvmaze_person_cast_credits_cache (person_id, payload, fetched_at, expires_at)
       VALUES ($1, '[]'::jsonb, NOW(), NOW() + INTERVAL '7 days')`,
      [77],
    );
    await db.query(
      `INSERT INTO tvmaze_person_crew_credits_cache (person_id, payload, fetched_at, expires_at)
       VALUES ($1, '[]'::jsonb, NOW(), NOW() + INTERVAL '7 days')`,
      [77],
    );
    const fetch429 = vi.fn().mockResolvedValue(new Response('', { status: 429, headers: { 'retry-after': '0' } }));
    const staleApp = createApp({
      db, fetchFn: fetch429 as unknown as typeof fetch,
      tvmazeCache: {
        searchTtlMs: 60_000, entityTtlMs: 60_000, userResponseTtlMs: 60_000, staleRetentionMs: 60_000,
        cleanupIntervalMs: 60_000, rateLimitMax: 1, rateLimitWindowMs: 50, rateLimitMaxQueue: 5, rateLimitQueueWaitMs: 500,
      },
    });
    const staleRes = await request(staleApp).get('/api/people/77');
    expect(staleRes.status).toBe(200);
    expect(staleRes.body.name).toBe('Stale Actor');
    expect(staleRes.headers['x-cache']).toBe('STALE');

    const queueFetch = vi.fn(async (input: string | URL) => {
      const q = new URL(String(input)).searchParams.get('q') ?? 'show';
      return makeJsonResponse([{ score: 1, show: { id: q.length, name: q, url: `https://tvmaze.com/shows/${q.length}` } }]);
    });
    const queueApp = createApp({
      db, fetchFn: queueFetch as unknown as typeof fetch,
      tvmazeCache: {
        searchTtlMs: 60_000, entityTtlMs: 60_000, userResponseTtlMs: 60_000, staleRetentionMs: 60_000,
        cleanupIntervalMs: 60_000, rateLimitMax: 1, rateLimitWindowMs: 40, rateLimitMaxQueue: 5, rateLimitQueueWaitMs: 2000,
      },
    });
    const [first, second] = await Promise.all([
      request(queueApp).get('/api/search?q=alpha&type=series'),
      request(queueApp).get('/api/search?q=beta&type=series'),
    ]);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(queueFetch).toHaveBeenCalledTimes(2);
  });
});
