import type { RenewalPeriod, SubscriptionSummary, UserSubscription } from '../types/subscription';

const MONTHS_PER_YEAR = 12;
const CENTS_FACTOR = 100;
const SUMMARY_CURRENCY = 'BRL' as const;

function monthlyEquivalent(price: number, renewalPeriod: RenewalPeriod): number {
  return renewalPeriod === 'yearly' ? price / MONTHS_PER_YEAR : price;
}

function roundCurrencyAmount(total: number): number {
  return Math.round((total + Number.EPSILON) * CENTS_FACTOR) / CENTS_FACTOR;
}

function collectActiveServiceIds(activeSubscriptions: readonly UserSubscription[]): string[] {
  const ids: string[] = [];
  for (const subscription of activeSubscriptions) {
    if (!ids.includes(subscription.streamingServiceId)) {
      ids.push(subscription.streamingServiceId);
    }
  }
  return ids;
}

export function calculateSubscriptionSummary(subscriptions: readonly UserSubscription[]): SubscriptionSummary {
  const active = subscriptions.filter((item) => item.status === 'active');
  const priced = active.filter((item) => item.price !== null);
  const totalMonthly = priced.reduce(
    (sum, item) => sum + monthlyEquivalent(item.price as number, item.renewalPeriod),
    0,
  );
  return {
    activeCount: active.length,
    inactiveCount: subscriptions.length - active.length,
    pricedActiveCount: priced.length,
    unpricedActiveCount: active.length - priced.length,
    estimatedMonthlySpend: roundCurrencyAmount(totalMonthly),
    currency: SUMMARY_CURRENCY,
    activeServiceIds: collectActiveServiceIds(active),
  };
}
