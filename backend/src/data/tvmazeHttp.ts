import { logger } from '../config/logger';
import { AppError } from '../types/error';
import { recordTvmazeOutcome } from './tvmazeCacheContext';
import {
  getRetryDelayMs, isFallbackEligibleError, parseTvmazeJson, performTvmazeFetch, sleep,
  type TvmazeCacheLookupStatus, type TvmazeCacheStore, type TvmazeGetRequest, type TvmazeHttpOptions,
} from './tvmazeHttpUtils';

export type { TvmazeCacheLookupStatus, TvmazeCacheStore, TvmazeGetRequest, TvmazeHttpOptions };

const HTTP_NOT_FOUND = 404;
const HTTP_RATE_LIMITED = 429;
const INITIAL_ATTEMPT = 0;
const NEXT_RETRY_ATTEMPT = 1;

type ResolvedFetch<T> = { payload: T | null; outcome: TvmazeCacheLookupStatus };

export class TvmazeHttp {
  private readonly fetchFn: typeof fetch;
  private readonly inFlight = new Map<string, Promise<ResolvedFetch<unknown>>>();

  constructor(private readonly options: TvmazeHttpOptions) {
    this.fetchFn = options.fetchFn ?? fetch;
  }

  async getJson<T>(request: TvmazeGetRequest<T>): Promise<T | null> {
    const flightKey = `${request.endpoint}:${request.cacheKey}`;
    const existing = this.inFlight.get(flightKey) as Promise<ResolvedFetch<T>> | undefined;
    const pending = existing ?? this.startFlight(request, flightKey);
    if (existing) logger.info('TVmaze request deduplicated', { endpoint: request.endpoint, cacheKey: flightKey });
    const resolved = await pending;
    recordTvmazeOutcome(resolved.outcome);
    this.options.onCacheOutcome?.(resolved.outcome);
    return resolved.payload;
  }

  private startFlight<T>(request: TvmazeGetRequest<T>, flightKey: string): Promise<ResolvedFetch<T>> {
    const pending = this.resolveWithCache(request, flightKey).finally(() => { this.inFlight.delete(flightKey); });
    this.inFlight.set(flightKey, pending);
    return pending;
  }

  private async resolveWithCache<T>(request: TvmazeGetRequest<T>, flightKey: string): Promise<ResolvedFetch<T>> {
    const startedAt = Date.now();
    const entry = await this.options.cacheStore.get<T>(request.endpoint, request.cacheKey);
    if (entry && !entry.isExpired) {
      logger.info('TVmaze cache hit', { endpoint: request.endpoint, cacheKey: flightKey, cacheStatus: 'hit', durationMs: Date.now() - startedAt });
      return { payload: entry.payload, outcome: 'hit' };
    }
    try {
      const fresh = await this.fetchAndPersist(request);
      if (fresh !== null) {
        logger.info('TVmaze cache populated', { endpoint: request.endpoint, cacheKey: flightKey, cacheStatus: 'miss', durationMs: Date.now() - startedAt });
      }
      return { payload: fresh, outcome: 'miss' };
    } catch (error: unknown) {
      if (entry && isFallbackEligibleError(error)) {
        logger.warn('TVmaze stale cache fallback served', { endpoint: request.endpoint, cacheKey: flightKey, cacheStatus: 'stale', reason: error.code });
        return { payload: entry.payload, outcome: 'stale' };
      }
      throw error;
    }
  }

  private async fetchAndPersist<T>(request: TvmazeGetRequest<T>): Promise<T | null> {
    const response = await this.executeWithRetry(`${this.options.baseUrl}${request.path}`);
    if (response.status === HTTP_NOT_FOUND && request.allowNotFound) return null;
    if (response.status === HTTP_RATE_LIMITED) throw new AppError('UPSTREAM_RATE_LIMITED', 'upstream.rateLimited');
    if (!response.ok) throw new AppError('UPSTREAM_UNAVAILABLE', 'upstream.unavailable');
    const raw = await parseTvmazeJson<T>(response);
    const payload = request.transform ? request.transform(raw) : raw;
    await this.options.cacheStore.upsert({
      endpoint: request.endpoint, key: request.cacheKey, payload, ttlMs: request.ttlMs, normalizedQuery: request.normalizedQuery,
    });
    return payload;
  }

  private async executeWithRetry(url: string, attempt = INITIAL_ATTEMPT): Promise<Response> {
    await this.options.rateLimiter.acquire();
    const response = await performTvmazeFetch(this.fetchFn, url, this.options.timeoutMs);
    if (response.status === HTTP_RATE_LIMITED && attempt === INITIAL_ATTEMPT) {
      const delayMs = getRetryDelayMs(response);
      this.options.rateLimiter.applyCooldown(delayMs);
      logger.warn('TVmaze rate limit hit; retrying', { url, delayMs });
      await sleep(delayMs);
      return this.executeWithRetry(url, NEXT_RETRY_ATTEMPT);
    }
    return response;
  }
}
