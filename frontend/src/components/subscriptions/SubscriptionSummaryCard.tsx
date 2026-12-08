import { useI18n } from '@/hooks/useI18n';
import type { TranslationKey } from '@/i18n/en';
import type { SubscriptionSummary } from '@/types/subscription';
import { formatBrlCurrency } from './subscriptionValidation';

type SubscriptionSummaryCardProps = {
  summary: SubscriptionSummary;
};

function formatPricedCaption(summary: SubscriptionSummary, t: (key: TranslationKey) => string): string {
  if (summary.activeCount <= 0) {
    return t('subscriptionsSummaryAllUnpriced');
  }
  return `${summary.pricedActiveCount} ${t('subscriptionsSummaryPricedOf')} ${summary.activeCount} ${t('subscriptionsSummaryPricedSuffix')}`;
}

export function SubscriptionSummaryCard({ summary }: SubscriptionSummaryCardProps) {
  const { locale, t } = useI18n();
  const spendFormatted = formatBrlCurrency(summary.estimatedMonthlySpend, locale);
  return (
    <section aria-label={t('subscriptionsSummaryMonthlyLabel')} className="grid grid-cols-1 gap-4 rounded-card border border-ds-border bg-ds-surface p-5 shadow-card sm:grid-cols-2">
      <div className="min-w-0 space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-ds-muted">{t('subscriptionsSummaryActiveLabel')}</p>
        <p data-testid="subscriptions-summary-active-count" className="font-display text-3xl font-bold text-ds-text">{summary.activeCount}</p>
      </div>
      <div className="min-w-0 space-y-1 sm:text-right">
        <p className="text-xs font-semibold uppercase tracking-wider text-ds-muted">{t('subscriptionsSummaryMonthlyLabel')}</p>
        <p data-testid="subscriptions-summary-monthly-spend" className="font-display text-3xl font-bold text-ds-accent">{spendFormatted}</p>
        <p data-testid="subscriptions-summary-priced-note" className="text-xs text-ds-muted">{formatPricedCaption(summary, t)}</p>
      </div>
    </section>
  );
}
