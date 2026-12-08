import { describe, expect, it } from 'vitest';
import type { UserSubscription } from '../types/subscription';
import { calculateSubscriptionSummary } from './subscriptionSummary';

function makeSubscription(overrides: Partial<UserSubscription>): UserSubscription {
  return {
    id: 'sub-1',
    streamingServiceId: 'svc-netflix',
    service: {
      id: 'svc-netflix',
      name: 'Netflix',
      websiteUrl: 'https://www.netflix.com',
      logoUrl: null,
      isActive: true,
    },
    status: 'active',
    startDate: '2026-01-10',
    endDate: null,
    renewalPeriod: 'monthly',
    price: 55.9,
    currency: 'BRL',
    notes: null,
    createdAt: '2026-01-10T00:00:00.000Z',
    updatedAt: '2026-01-10T00:00:00.000Z',
    ...overrides,
  };
}

describe('calculateSubscriptionSummary (UT-04)', () => {
  it('returns zeroed summary when there are no subscriptions', () => {
    expect(calculateSubscriptionSummary([])).toEqual({
      activeCount: 0,
      inactiveCount: 0,
      pricedActiveCount: 0,
      unpricedActiveCount: 0,
      estimatedMonthlySpend: 0,
      currency: 'BRL',
      activeServiceIds: [],
    });
  });

  it('aggregates active monthly and yearly/12 spend cleanly, counts unpriced active, and excludes inactive rows', () => {
    const subscriptions: UserSubscription[] = [
      makeSubscription({ id: 'sub-1', streamingServiceId: 'svc-netflix', renewalPeriod: 'monthly', price: 55.9 }),
      makeSubscription({ id: 'sub-2', streamingServiceId: 'svc-disney', renewalPeriod: 'yearly', price: 240.0 }),
      makeSubscription({ id: 'sub-3', streamingServiceId: 'svc-max', renewalPeriod: 'monthly', price: null }),
      makeSubscription({
        id: 'sub-4',
        streamingServiceId: 'svc-prime',
        status: 'inactive',
        endDate: '2026-06-01',
        renewalPeriod: 'monthly',
        price: 39.9,
      }),
    ];
    expect(calculateSubscriptionSummary(subscriptions)).toEqual({
      activeCount: 3,
      inactiveCount: 1,
      pricedActiveCount: 2,
      unpricedActiveCount: 1,
      estimatedMonthlySpend: 75.9,
      currency: 'BRL',
      activeServiceIds: ['svc-netflix', 'svc-disney', 'svc-max'],
    });
  });

  it('rounds repeating decimals from yearly plans to 2 decimal places', () => {
    const subscriptions: UserSubscription[] = [
      makeSubscription({ id: 'sub-1', streamingServiceId: 'svc-1', renewalPeriod: 'yearly', price: 100 }),
      makeSubscription({ id: 'sub-2', streamingServiceId: 'svc-2', renewalPeriod: 'yearly', price: 100 }),
    ];
    expect(calculateSubscriptionSummary(subscriptions).estimatedMonthlySpend).toBe(16.67);
  });
});
