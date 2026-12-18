import { AppError } from '../types/error';
import type { CachedEntry, UpsertTvmazeCacheInput } from './tvmazeCacheRepository';
import type { TvmazeCacheEndpoint } from './tvmazeCacheTableMap';
import type { TvmazeRateLimiter } from './tvmazeRateLimiter';

const DEFAULT_RETRY_DELAY_MS = 1000;
const MAX_RETRY_DELAY_MS = 1500;
const MS_PER_SECOND = 1000;

export type TvmazeCacheLookupStatus = 'hit' | 'miss' | 'stale';

export type TvmazeCacheStore = {
  get<T>(endpoint: TvmazeCacheEndpoint, key: string | number): Promise<CachedEntry<T> | null>;
  upsert<T>(input: UpsertTvmazeCacheInput<T>): Promise<void>;
};

export type TvmazeHttpOptions = {
  baseUrl: string;
  timeoutMs: number;
  cacheStore: TvmazeCacheStore;
  rateLimiter: TvmazeRateLimiter;
  fetchFn?: typeof fetch;
  onCacheOutcome?: (outcome: TvmazeCacheLookupStatus) => void;
};

export type TvmazeGetRequest<T> = {
  endpoint: TvmazeCacheEndpoint;
  cacheKey: string | number;
  path: string;
  ttlMs: number;
  allowNotFound?: boolean;
  normalizedQuery?: string;
  transform?: (raw: T) => T;
};

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getRetryDelayMs(response: Response): number {
  const retryAfter = response.headers.get('retry-after');
  const seconds = retryAfter ? Number(retryAfter) : NaN;
  if (!Number.isNaN(seconds) && seconds > 0) {
    return Math.min(seconds * MS_PER_SECOND, MAX_RETRY_DELAY_MS);
  }
  return DEFAULT_RETRY_DELAY_MS;
}

export function isTimeoutError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'TimeoutError' || error.name === 'AbortError')
  );
}

export function isFallbackEligibleError(error: unknown): error is AppError {
  if (!(error instanceof AppError)) return false;
  return (
    error.code === 'UPSTREAM_UNAVAILABLE' ||
    error.code === 'UPSTREAM_TIMEOUT' ||
    error.code === 'UPSTREAM_RATE_LIMITED'
  );
}

export async function performTvmazeFetch(fetchFn: typeof fetch, url: string, timeoutMs: number): Promise<Response> {
  try {
    return await fetchFn(url, { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: 'application/json' } });
  } catch (error: unknown) {
    if (isTimeoutError(error)) throw new AppError('UPSTREAM_TIMEOUT', 'upstream.timeout', { cause: error });
    throw new AppError('UPSTREAM_UNAVAILABLE', 'upstream.unavailable', { cause: error });
  }
}

export async function parseTvmazeJson<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch (error: unknown) {
    throw new AppError('UPSTREAM_UNAVAILABLE', 'upstream.unavailable', { cause: error });
  }
}
