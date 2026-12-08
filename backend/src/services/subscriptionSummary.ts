import type { SubscriptionSummary, UserSubscription } from '../types/subscription';

const MONTHS_PER_YEAR = 12;
const CENTS_FACTOR = 100;
const SUMMARY_CURRENCY = 'BRL' as const;

function monthlyEquivalent(subscription: UserSubscription): number {
  if (subscription.price === null) {
    return 0;
  }
  return subscription.renewalPeriod === 'yearly'
    ? subscription.price / MONTHS_PER_YEAR
    : subscription.price;
}

function roundCurrencyAmount(total: number): number {
  return Math.round((total + Number.EPSILON) * CENTS_FACTOR) / CENTS_FACTOR;
}

export function calculateSubscriptionSummary(subscriptions: readonly UserSubscription[]): SubscriptionSummary {
  let activeCount = 0;
  let inactiveCount = 0;
  let pricedActiveCount = 0;
  let unpricedActiveCount = 0;
  let totalMonthly = 0;
  const activeServiceIds: string[] = [];
  for (const subscription of subscriptions) {
    if (subscription.status === 'inactive') {
      inactiveCount += 1;
      continue;
    }
    activeCount += 1;
    if (!activeServiceIds.includes(subscription.streamingServiceId)) {
      activeServiceIds.push(subscription.streamingServiceId);
    }
    if (subscription.price === null) {
      unpricedActiveCount += 1;
      continue;
    }
    pricedActiveCount += 1;
    totalMonthly += monthlyEquivalent(subscription);
  }
  return {
    activeCount,
    inactiveCount,
    pricedActiveCount,
    unpricedActiveCount,
    estimatedMonthlySpend: roundCurrencyAmount(totalMonthly),
    currency: SUMMARY_CURRENCY,
    activeServiceIds,
  };
}
