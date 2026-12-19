import { logger } from '../config/logger';
import { AppError } from '../types/error';

const MIN_DRAIN_DELAY_MS = 1;

export type RateLimiterOptions = { maxRequests: number; windowMs: number; maxQueue: number; queueWaitMs: number };

type QueueWaiter = { resolve: () => void; reject: (error: AppError) => void; timeoutId: ReturnType<typeof setTimeout> };

export class TvmazeRateLimiter {
  private timestamps: number[] = [];
  private queue: QueueWaiter[] = [];
  private cooldownUntil = 0;
  private drainTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly options: RateLimiterOptions) {}

  acquire(): Promise<void> {
    if (this.queue.length === 0 && this.tryConsumeSlot(Date.now())) return Promise.resolve();
    if (this.queue.length >= this.options.maxQueue) {
      return Promise.reject(new AppError('UPSTREAM_RATE_LIMITED', 'upstream.rateLimited'));
    }
    return new Promise<void>((resolve, reject) => {
      this.queue.push(this.enqueueWaiter(resolve, reject));
      logger.info('TVmaze rate limiter queued request', { queueSize: this.queue.length });
      this.scheduleDrain();
    });
  }

  applyCooldown(delayMs: number): void {
    const safeDelay = Math.max(0, delayMs);
    this.cooldownUntil = Math.max(this.cooldownUntil, Date.now() + safeDelay);
    logger.warn('TVmaze rate limit cooldown applied', { delayMs: safeDelay });
    this.scheduleDrain();
  }

  getPendingCount(): number { return this.queue.length; }

  dispose(): void {
    if (this.drainTimer) clearTimeout(this.drainTimer);
    this.drainTimer = null;
    while (this.queue.length > 0) {
      const waiter = this.queue.shift();
      if (!waiter) break;
      clearTimeout(waiter.timeoutId);
      waiter.reject(new AppError('UPSTREAM_RATE_LIMITED', 'upstream.rateLimited'));
    }
  }

  private enqueueWaiter(resolve: () => void, reject: (error: AppError) => void): QueueWaiter {
    const timeoutId = setTimeout(() => {
      this.queue = this.queue.filter((entry) => entry !== waiter);
      reject(new AppError('UPSTREAM_RATE_LIMITED', 'upstream.rateLimited'));
    }, this.options.queueWaitMs);
    if (typeof timeoutId.unref === 'function') timeoutId.unref();
    const waiter: QueueWaiter = { resolve, reject, timeoutId };
    return waiter;
  }

  private tryConsumeSlot(now: number): boolean {
    if (now < this.cooldownUntil) return false;
    const cutoff = now - this.options.windowMs;
    this.timestamps = this.timestamps.filter((ts) => ts > cutoff);
    if (this.timestamps.length >= this.options.maxRequests) return false;
    this.timestamps.push(now);
    return true;
  }

  private nextWaitMs(now: number): number {
    if (now < this.cooldownUntil) return this.cooldownUntil - now;
    const oldest = this.timestamps[0];
    if (oldest === undefined) return 0;
    return Math.max(MIN_DRAIN_DELAY_MS, oldest + this.options.windowMs - now);
  }

  private scheduleDrain(): void {
    if (this.drainTimer || this.queue.length === 0) return;
    this.drainTimer = setTimeout(() => {
      this.drainTimer = null;
      this.drainQueue();
    }, this.nextWaitMs(Date.now()));
    if (typeof this.drainTimer.unref === 'function') this.drainTimer.unref();
  }

  private drainQueue(): void {
    while (this.queue.length > 0 && this.tryConsumeSlot(Date.now())) {
      const waiter = this.queue.shift();
      if (!waiter) break;
      clearTimeout(waiter.timeoutId);
      waiter.resolve();
    }
    this.scheduleDrain();
  }
}
