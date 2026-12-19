import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TvmazeRateLimiter } from './tvmazeRateLimiter';

describe('TvmazeRateLimiter (UT-04)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('UT-04: allows up to maxRequests immediately and drains excess in FIFO order when window advances', async () => {
    const limiter = new TvmazeRateLimiter({ maxRequests: 2, windowMs: 1000, maxQueue: 5, queueWaitMs: 5000 });
    const order: number[] = [];
    await limiter.acquire();
    await limiter.acquire();
    const third = limiter.acquire().then(() => order.push(3));
    const fourth = limiter.acquire().then(() => order.push(4));
    expect(limiter.getPendingCount()).toBe(2);
    await vi.advanceTimersByTimeAsync(1000);
    await Promise.all([third, fourth]);
    expect(order).toEqual([3, 4]);
    expect(limiter.getPendingCount()).toBe(0);
    limiter.dispose();
  });

  it('UT-04: rejects with UPSTREAM_RATE_LIMITED on queue overflow or queue timeout', async () => {
    const overflowLimiter = new TvmazeRateLimiter({ maxRequests: 1, windowMs: 5000, maxQueue: 1, queueWaitMs: 10000 });
    await overflowLimiter.acquire();
    const queued = overflowLimiter.acquire();
    await expect(overflowLimiter.acquire()).rejects.toMatchObject({ code: 'UPSTREAM_RATE_LIMITED', statusCode: 429 });
    overflowLimiter.dispose();
    await expect(queued).rejects.toMatchObject({ code: 'UPSTREAM_RATE_LIMITED' });

    const timeoutLimiter = new TvmazeRateLimiter({ maxRequests: 1, windowMs: 5000, maxQueue: 2, queueWaitMs: 500 });
    await timeoutLimiter.acquire();
    const timedOut = timeoutLimiter.acquire().catch((err: unknown) => err);
    await vi.advanceTimersByTimeAsync(500);
    await expect(timedOut).resolves.toMatchObject({ code: 'UPSTREAM_RATE_LIMITED', statusCode: 429 });
    timeoutLimiter.dispose();
  });

  it('UT-04: pauses queued callers during global 429 cooldown and resumes after cooldown expires', async () => {
    const limiter = new TvmazeRateLimiter({ maxRequests: 5, windowMs: 1000, maxQueue: 5, queueWaitMs: 5000 });
    limiter.applyCooldown(1500);
    let acquired = false;
    const waiter = limiter.acquire().then(() => {
      acquired = true;
    });
    await vi.advanceTimersByTimeAsync(1499);
    expect(acquired).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await waiter;
    expect(acquired).toBe(true);
    limiter.dispose();
  });
});
