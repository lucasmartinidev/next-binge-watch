import { describe, expect, it } from 'vitest';
import { loadTvmazeCacheConfig } from './tvmazeCacheConfig';

describe('tvmazeCacheConfig (UT-03)', () => {
  it('UT-03: returns safe defaults for TTLs, cleanup, and rate limiter', () => {
    const config = loadTvmazeCacheConfig({});
    expect(config).toEqual({
      searchTtlMs: 259_200_000,
      entityTtlMs: 604_800_000,
      userResponseTtlMs: 604_800_000,
      staleRetentionMs: 2_592_000_000,
      cleanupIntervalMs: 21_600_000,
      rateLimitMax: 18,
      rateLimitWindowMs: 10_000,
      rateLimitMaxQueue: 50,
      rateLimitQueueWaitMs: 8_000,
    });
  });

  it('UT-03: parses explicit positive integer overrides and rejects invalid values', () => {
    const custom = loadTvmazeCacheConfig({
      TVMAZE_SEARCH_CACHE_TTL_MS: '60000',
      TVMAZE_RATE_LIMIT_MAX: '10',
    });
    expect(custom.searchTtlMs).toBe(60_000);
    expect(custom.rateLimitMax).toBe(10);
    expect(() => loadTvmazeCacheConfig({ TVMAZE_RATE_LIMIT_MAX: '0' })).toThrow(/positive integer/);
    expect(() => loadTvmazeCacheConfig({ TVMAZE_ENTITY_CACHE_TTL_MS: '-5' })).toThrow(/positive integer/);
    expect(() => loadTvmazeCacheConfig({ CACHE_CLEANUP_INTERVAL_MS: 'abc' })).toThrow(/positive integer/);
  });
});
