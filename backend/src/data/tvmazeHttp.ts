import { logger } from '../config/logger';
import { AppError } from '../types/error';
import { recordTvmazeOutcome } from './tvmazeCacheContext';
import type { CachedEntry, UpsertTvmazeCacheInput } from './tvmazeCacheRepository';
import type { TvmazeCacheEndpoint } from './tvmazeCacheTableMap';
import { getRetryDelayMs, isTimeoutError, sleep } from './tvmazeHttpUtils';
import type { TvmazeRateLimiter } from './tvmazeRateLimiter';

const HTTP_NOT_FOUND = 404;
const HTTP_RATE_LIMITED = 429;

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
  onCacheOutcome?: (outcome: 'hit' | 'miss' | 'stale') => void;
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

type ResolvedFetch<T> = {
  payload: T | null;
  outcome: 'hit' | 'miss' | 'stale';
};

export class TvmazeHttp {
  private readonly fetchFn: typeof fetch;
  private readonly inFlight = new Map<string, Promise<ResolvedFetch<unknown>>>();

  constructor(private readonly options: TvmazeHttpOptions) {
    this.fetchFn = options.fetchFn ?? fetch;
  }

  async getJson<T>(request: TvmazeGetRequest<T>): Promise<T | null> {
    const flightKey = `${request.endpoint}:${request.cacheKey}`;
    const existing = this.inFlight.get(flightKey) as Promise<ResolvedFetch<T>> | undefined;
    let pending: Promise<ResolvedFetch<T>>;
    if (existing) {
      logger.info('TVmaze request deduplicated', { endpoint: request.endpoint, cacheKey: flightKey });
      pending = existing;
    } else {
      pending = this.resolveWithCache(request, flightKey).finally(() => {
        this.inFlight.delete(flightKey);
      });
      this.inFlight.set(flightKey, pending);
    }
    const resolved = await pending;
    recordTvmazeOutcome(resolved.outcome);
    this.options.onCacheOutcome?.(resolved.outcome);
    return resolved.payload;
  }

  private async resolveWithCache<T>(request: TvmazeGetRequest<T>, flightKey: string): Promise<ResolvedFetch<T>> {
    const entry = await this.options.cacheStore.get<T>(request.endpoint, request.cacheKey);
    if (entry && !entry.isExpired) {
      return { payload: entry.payload, outcome: 'hit' };
    }
    try {
      const fresh = await this.fetchAndPersist(request);
      return { payload: fresh, outcome: 'miss' };
    } catch (error: unknown) {
      if (entry && this.isFallbackEligible(error)) {
        logger.warn('TVmaze stale cache fallback served', { endpoint: request.endpoint, cacheKey: flightKey });
        return { payload: entry.payload, outcome: 'stale' };
      }
      throw error;
    }
  }

  private isFallbackEligible(error: unknown): boolean {
    if (!(error instanceof AppError)) return false;
    return error.code === 'UPSTREAM_UNAVAILABLE' || error.code === 'UPSTREAM_TIMEOUT' || error.code === 'UPSTREAM_RATE_LIMITED';
  }

  private async fetchAndPersist<T>(request: TvmazeGetRequest<T>): Promise<T | null> {
    const response = await this.executeWithRetry(`${this.options.baseUrl}${request.path}`);
    if (response.status === HTTP_NOT_FOUND && request.allowNotFound) return null;
    if (response.status === HTTP_RATE_LIMITED) throw new AppError('UPSTREAM_RATE_LIMITED', 'upstream.rateLimited');
    if (!response.ok) throw new AppError('UPSTREAM_UNAVAILABLE', 'upstream.unavailable');
    const raw = await this.parseJson<T>(response);
    const payload = request.transform ? request.transform(raw) : raw;
    await this.options.cacheStore.upsert({
      endpoint: request.endpoint,
      key: request.cacheKey,
      payload,
      ttlMs: request.ttlMs,
      normalizedQuery: request.normalizedQuery,
    });
    return payload;
  }

  private async executeWithRetry(url: string, attempt = 0): Promise<Response> {
    await this.options.rateLimiter.acquire();
    const response = await this.performFetch(url);
    if (response.status === HTTP_RATE_LIMITED && attempt === 0) {
      const delayMs = getRetryDelayMs(response);
      this.options.rateLimiter.applyCooldown(delayMs);
      logger.warn('TVmaze rate limit hit; retrying', { url, delayMs });
      await sleep(delayMs);
      return this.executeWithRetry(url, 1);
    }
    return response;
  }

  private async performFetch(url: string): Promise<Response> {
    try {
      return await this.fetchFn(url, { signal: AbortSignal.timeout(this.options.timeoutMs), headers: { Accept: 'application/json' } });
    } catch (error: unknown) {
      if (isTimeoutError(error)) throw new AppError('UPSTREAM_TIMEOUT', 'upstream.timeout', { cause: error });
      throw new AppError('UPSTREAM_UNAVAILABLE', 'upstream.unavailable', { cause: error });
    }
  }

  private async parseJson<T>(response: Response): Promise<T> {
    try {
      return (await response.json()) as T;
    } catch (error: unknown) {
      throw new AppError('UPSTREAM_UNAVAILABLE', 'upstream.unavailable', { cause: error });
    }
  }
}
