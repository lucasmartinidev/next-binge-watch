import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CacheCleanupScheduler } from './cacheCleanupScheduler';

describe('CacheCleanupScheduler (UT-06)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('UT-06: runs periodic sweeps with both purgers and stops cleanly', async () => {
    const purgeTvmaze = vi.fn().mockResolvedValue(3);
    const purgeUser = vi.fn().mockResolvedValue(5);
    const scheduler = new CacheCleanupScheduler({
      intervalMs: 1000,
      staleRetentionMs: 30_000,
      purgeTvmazeExpired: purgeTvmaze,
      purgeUserExpired: purgeUser,
    });
    scheduler.start();
    await vi.advanceTimersByTimeAsync(2000);
    expect(purgeTvmaze).toHaveBeenCalledTimes(2);
    expect(purgeTvmaze).toHaveBeenCalledWith(30_000);
    expect(purgeUser).toHaveBeenCalledTimes(2);
    scheduler.stop();
    await vi.advanceTimersByTimeAsync(2000);
    expect(purgeTvmaze).toHaveBeenCalledTimes(2);
  });

  it('UT-06: catches purge errors without throwing and handles direct runOnce calls', async () => {
    const purgeTvmaze = vi.fn().mockRejectedValueOnce(new Error('DB down')).mockResolvedValueOnce(2);
    const scheduler = new CacheCleanupScheduler({
      intervalMs: 5000,
      staleRetentionMs: 10_000,
      purgeTvmazeExpired: purgeTvmaze,
    });
    expect(await scheduler.runOnce()).toEqual({ tvmazeDeleted: 0, userDeleted: 0 });
    expect(await scheduler.runOnce()).toEqual({ tvmazeDeleted: 2, userDeleted: 0 });
  });
});
