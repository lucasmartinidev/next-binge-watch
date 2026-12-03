import { describe, expect, it } from 'vitest';
import { COLLABORATION_UPSTREAM_CONCURRENCY, mapWithConcurrency } from './collaborationConcurrency';

describe('collaborationConcurrency (UT-02)', () => {
  it('returns an empty array when items is empty', async () => {
    const result = await mapWithConcurrency([], COLLABORATION_UPSTREAM_CONCURRENCY, async (x) => x);
    expect(result).toEqual([]);
  });

  it('bounds active workers to limit and preserves input result order', async () => {
    const items = Array.from({ length: 16 }, (_, index) => index + 1);
    let active = 0;
    let peakActive = 0;

    const results = await mapWithConcurrency(items, COLLABORATION_UPSTREAM_CONCURRENCY, async (item) => {
      active += 1;
      peakActive = Math.max(peakActive, active);
      await new Promise((resolve) => setTimeout(resolve, item % 3 === 0 ? 15 : 5));
      active -= 1;
      return item * 10;
    });

    expect(peakActive).toBeLessThanOrEqual(COLLABORATION_UPSTREAM_CONCURRENCY);
    expect(peakActive).toBeGreaterThan(1);
    expect(results).toEqual(items.map((item) => item * 10));
  });
});
