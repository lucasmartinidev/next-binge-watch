import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runWithTvmazeTracker } from './tvmazeCacheContext';
import type { CachedEntry, UpsertTvmazeCacheInput } from './tvmazeCacheRepository';
import type { TvmazeCacheEndpoint } from './tvmazeCacheTableMap';
import { TvmazeClient } from './tvmazeClient';
import type { TvmazeCacheStore } from './tvmazeHttp';
import { TvmazeRateLimiter } from './tvmazeRateLimiter';

function createMemoryStore() {
  const map = new Map<string, CachedEntry<unknown>>();
  const upsert = vi.fn(async <T>(input: UpsertTvmazeCacheInput<T>) => {
    const expiresAt = new Date(Date.now() + input.ttlMs);
    map.set(`${input.endpoint}:${input.key}`, { payload: input.payload, fetchedAt: new Date(), expiresAt, isExpired: input.ttlMs <= 0 });
  });
  const store: TvmazeCacheStore = {
    async get<T>(endpoint: TvmazeCacheEndpoint, key: string | number) {
      const entry = map.get(`${endpoint}:${key}`);
      if (!entry) return null;
      return { ...(entry as CachedEntry<T>), isExpired: entry.expiresAt.getTime() <= Date.now() };
    },
    upsert,
  };
  return { store, map, upsert };
}

function makeLimiter() {
  return new TvmazeRateLimiter({ maxRequests: 18, windowMs: 10_000, maxQueue: 50, queueWaitMs: 8_000 });
}

describe('TvmazeClient & TvmazeHttp (UT-05)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('UT-05: retries once on HTTP 429, applies cooldown, and caches subsequent normalized variants', async () => {
    const { store, upsert } = createMemoryStore();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 429, headers: { 'retry-after': '1' } }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ score: 1, show: { id: 169, name: 'Breaking Bad', url: 'u' } }]), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
    const client = new TvmazeClient({ baseUrl: 'https://api.tvmaze.com', timeoutMs: 5000, cacheStore: store, rateLimiter: makeLimiter(), fetchFn: fetchMock as unknown as typeof fetch });
    const promise = client.searchShows('Bréaking-Bád!');
    await vi.advanceTimersByTimeAsync(1000);
    expect(await promise).toHaveLength(1);
    expect(await client.searchShows('  breaking   bad ')).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(upsert).toHaveBeenCalledTimes(1);
  });

  it('UT-05: coalesces 5 concurrent normalized search requests into one upstream HTTP call and propagates cache outcome to all followers', async () => {
    const { store } = createMemoryStore();
    const outcomes: string[] = [];
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([{ score: 1, show: { id: 169, name: 'Breaking Bad', url: 'u' } }]), { status: 200 }),
    );
    const client = new TvmazeClient({
      baseUrl: 'https://api.tvmaze.com', timeoutMs: 5000, cacheStore: store, rateLimiter: makeLimiter(),
      fetchFn: fetchMock as unknown as typeof fetch, onCacheOutcome: (outcome) => outcomes.push(outcome),
    });
    const queries = ['Breaking Bad', 'breaking bad', 'BRÉAKING  BAD!', 'breaking-bad', '  breaking bad  '];
    const tracked = await Promise.all(queries.map((q) => runWithTvmazeTracker(() => client.searchShows(q))));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(outcomes).toEqual(['miss', 'miss', 'miss', 'miss', 'miss']);
    for (const entry of tracked) {
      expect(entry.result).toHaveLength(1);
      expect(entry.cacheStatus).toBe('MISS');
    }
  });

  it('UT-05: serves stale-if-error on 503/timeout/429 and never caches 404 or 5xx responses', async () => {
    const { store, upsert } = createMemoryStore();
    await store.upsert({ endpoint: 'show', key: 169, payload: { id: 169, name: 'Stale Show', url: 'u' }, ttlMs: -1000 });
    const failFetch = vi.fn().mockResolvedValue(new Response('', { status: 503 }));
    const staleClient = new TvmazeClient({ baseUrl: 'https://api.tvmaze.com', timeoutMs: 5000, cacheStore: store, rateLimiter: makeLimiter(), fetchFn: failFetch as unknown as typeof fetch });
    expect((await staleClient.getShowWithEmbeds(169))?.name).toBe('Stale Show');

    upsert.mockClear();
    const notFoundClient = new TvmazeClient({ baseUrl: 'https://api.tvmaze.com', timeoutMs: 5000, cacheStore: store, rateLimiter: makeLimiter(), fetchFn: vi.fn().mockResolvedValue(new Response('', { status: 404 })) as unknown as typeof fetch });
    expect(await notFoundClient.getShowWithEmbeds(999)).toBeNull();
    expect(upsert).not.toHaveBeenCalled();

    const timeoutError = new Error('Timed out');
    timeoutError.name = 'TimeoutError';
    const timeoutClient = new TvmazeClient({ baseUrl: 'https://api.tvmaze.com', timeoutMs: 5000, cacheStore: store, rateLimiter: makeLimiter(), fetchFn: vi.fn().mockRejectedValue(timeoutError) as unknown as typeof fetch });
    await expect(timeoutClient.getPerson(1)).rejects.toMatchObject({ code: 'UPSTREAM_TIMEOUT', statusCode: 504 });
    expect(upsert).not.toHaveBeenCalled();

    const rateClient = new TvmazeClient({ baseUrl: 'https://api.tvmaze.com', timeoutMs: 5000, cacheStore: store, rateLimiter: makeLimiter(), fetchFn: vi.fn().mockResolvedValue(new Response('', { status: 429 })) as unknown as typeof fetch });
    const ratePromise = rateClient.searchPeople('bryan').catch((err: unknown) => err);
    await vi.advanceTimersByTimeAsync(1000);
    await expect(ratePromise).resolves.toMatchObject({ code: 'UPSTREAM_RATE_LIMITED', statusCode: 429 });
  });

  it('UT-05: persists person cast credits pre-sorted newest-premiere-first', async () => {
    const { store, upsert } = createMemoryStore();
    const raw = [
      { _embedded: { show: { id: 1, name: 'Old', premiered: '2010-01-01', url: 'u1' } } },
      { _embedded: { show: { id: 2, name: 'New', premiered: '2024-05-01', url: 'u2' } } },
    ];
    const client = new TvmazeClient({ baseUrl: 'https://api.tvmaze.com', timeoutMs: 5000, cacheStore: store, rateLimiter: makeLimiter(), fetchFn: vi.fn().mockResolvedValue(new Response(JSON.stringify(raw), { status: 200 })) as unknown as typeof fetch });
    const result = await client.getPersonCastCredits(42);
    expect(result.map((c) => c._embedded?.show?.id)).toEqual([2, 1]);
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ endpoint: 'person_cast_credits', key: 42, payload: result }));
  });
});
