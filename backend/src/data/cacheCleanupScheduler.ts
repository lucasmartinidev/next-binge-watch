import { logger } from '../config/logger';

export type CacheCleanupSchedulerOptions = {
  intervalMs: number;
  staleRetentionMs: number;
  purgeTvmazeExpired: (staleRetentionMs: number) => Promise<number>;
  purgeUserExpired?: () => Promise<number>;
};

export class CacheCleanupScheduler {
  private timer: ReturnType<typeof setInterval> | null = null;
  private running = false;

  constructor(private readonly options: CacheCleanupSchedulerOptions) {}

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      void this.runOnce();
    }, this.options.intervalMs);
    if (typeof this.timer.unref === 'function') this.timer.unref();
  }

  stop(): void {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
  }

  async runOnce(): Promise<{ tvmazeDeleted: number; userDeleted: number }> {
    if (this.running) return { tvmazeDeleted: 0, userDeleted: 0 };
    this.running = true;
    try {
      const tvmazeDeleted = await this.options.purgeTvmazeExpired(this.options.staleRetentionMs);
      const userDeleted = this.options.purgeUserExpired ? await this.options.purgeUserExpired() : 0;
      logger.info('Cache cleanup completed', { tvmazeDeleted, userDeleted });
      return { tvmazeDeleted, userDeleted };
    } catch (error: unknown) {
      logger.warn('Cache cleanup failed', { error: String(error) });
      return { tvmazeDeleted: 0, userDeleted: 0 };
    } finally {
      this.running = false;
    }
  }
}
