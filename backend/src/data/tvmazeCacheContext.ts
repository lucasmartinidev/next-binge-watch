import { AsyncLocalStorage } from 'node:async_hooks';
import type { CacheHeaderStatus } from '../types/cache';

export type TvmazeOutcome = 'hit' | 'miss' | 'stale';

type TrackerState = {
  outcomes: TvmazeOutcome[];
};

const storage = new AsyncLocalStorage<TrackerState>();

export function recordTvmazeOutcome(outcome: TvmazeOutcome): void {
  storage.getStore()?.outcomes.push(outcome);
}

export async function runWithTvmazeTracker<T>(fn: () => Promise<T>): Promise<{ result: T; cacheStatus: CacheHeaderStatus }> {
  const state: TrackerState = { outcomes: [] };
  const result = await storage.run(state, fn);
  if (state.outcomes.includes('stale')) return { result, cacheStatus: 'STALE' };
  if (state.outcomes.includes('miss')) return { result, cacheStatus: 'MISS' };
  return { result, cacheStatus: 'HIT-CATALOG' };
}
