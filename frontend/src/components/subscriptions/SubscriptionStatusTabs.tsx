import { useI18n } from '@/hooks/useI18n';
import type { SubscriptionStatusFilter, SubscriptionSummary } from '@/types/subscription';

type SubscriptionStatusTabsProps = {
  statusFilter: SubscriptionStatusFilter;
  summary: SubscriptionSummary;
  onChange: (nextStatus: SubscriptionStatusFilter) => void;
};

function tabClass(selected: boolean): string {
  const base = 'min-h-[40px] rounded-control px-4 py-1.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent';
  return selected
    ? `${base} bg-ds-accent text-ds-ink shadow-neon`
    : `${base} border border-ds-border bg-ds-void/60 text-ds-muted hover:text-ds-text`;
}

export function SubscriptionStatusTabs({ statusFilter, summary, onChange }: SubscriptionStatusTabsProps) {
  const { t } = useI18n();
  const totalCount = summary.activeCount + summary.inactiveCount;
  const tabs: Array<{ key: SubscriptionStatusFilter; label: string; count: number }> = [
    { key: 'active', label: t('subscriptionsTabActive'), count: summary.activeCount },
    { key: 'inactive', label: t('subscriptionsTabInactive'), count: summary.inactiveCount },
    { key: 'all', label: t('subscriptionsTabAll'), count: totalCount },
  ];
  return (
    <div role="tablist" aria-label={t('subscriptionsTitle')} className="flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={statusFilter === tab.key}
          onClick={() => onChange(tab.key)}
          className={tabClass(statusFilter === tab.key)}
        >
          {`${tab.label} (${tab.count})`}
        </button>
      ))}
    </div>
  );
}
