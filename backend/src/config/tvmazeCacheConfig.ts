const DEFAULT_SEARCH_TTL_MS = 3 * 24 * 60 * 60 * 1000;
const DEFAULT_ENTITY_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DEFAULT_USER_RESPONSE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DEFAULT_STALE_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const DEFAULT_CLEANUP_INTERVAL_MS = 6 * 60 * 60 * 1000;
const DEFAULT_RATE_LIMIT_MAX = 18;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 10_000;
const DEFAULT_RATE_LIMIT_MAX_QUEUE = 50;
const DEFAULT_RATE_LIMIT_QUEUE_WAIT_MS = 8_000;

export type TvmazeCacheConfig = {
  searchTtlMs: number;
  entityTtlMs: number;
  userResponseTtlMs: number;
  staleRetentionMs: number;
  cleanupIntervalMs: number;
  rateLimitMax: number;
  rateLimitWindowMs: number;
  rateLimitMaxQueue: number;
  rateLimitQueueWaitMs: number;
};

function parsePositiveInt(rawValue: string | undefined, fallback: number, name: string): number {
  if (!rawValue) return fallback;
  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return parsed;
}

export function loadTvmazeCacheConfig(env: NodeJS.ProcessEnv = process.env): TvmazeCacheConfig {
  return {
    searchTtlMs: parsePositiveInt(env.TVMAZE_SEARCH_CACHE_TTL_MS, DEFAULT_SEARCH_TTL_MS, 'TVMAZE_SEARCH_CACHE_TTL_MS'),
    entityTtlMs: parsePositiveInt(env.TVMAZE_ENTITY_CACHE_TTL_MS, DEFAULT_ENTITY_TTL_MS, 'TVMAZE_ENTITY_CACHE_TTL_MS'),
    userResponseTtlMs: parsePositiveInt(env.USER_RESPONSE_CACHE_TTL_MS, DEFAULT_USER_RESPONSE_TTL_MS, 'USER_RESPONSE_CACHE_TTL_MS'),
    staleRetentionMs: parsePositiveInt(env.TVMAZE_STALE_RETENTION_MS, DEFAULT_STALE_RETENTION_MS, 'TVMAZE_STALE_RETENTION_MS'),
    cleanupIntervalMs: parsePositiveInt(env.CACHE_CLEANUP_INTERVAL_MS, DEFAULT_CLEANUP_INTERVAL_MS, 'CACHE_CLEANUP_INTERVAL_MS'),
    rateLimitMax: parsePositiveInt(env.TVMAZE_RATE_LIMIT_MAX, DEFAULT_RATE_LIMIT_MAX, 'TVMAZE_RATE_LIMIT_MAX'),
    rateLimitWindowMs: parsePositiveInt(env.TVMAZE_RATE_LIMIT_WINDOW_MS, DEFAULT_RATE_LIMIT_WINDOW_MS, 'TVMAZE_RATE_LIMIT_WINDOW_MS'),
    rateLimitMaxQueue: parsePositiveInt(env.TVMAZE_RATE_LIMIT_MAX_QUEUE, DEFAULT_RATE_LIMIT_MAX_QUEUE, 'TVMAZE_RATE_LIMIT_MAX_QUEUE'),
    rateLimitQueueWaitMs: parsePositiveInt(env.TVMAZE_RATE_LIMIT_QUEUE_WAIT_MS, DEFAULT_RATE_LIMIT_QUEUE_WAIT_MS, 'TVMAZE_RATE_LIMIT_QUEUE_WAIT_MS'),
  };
}
