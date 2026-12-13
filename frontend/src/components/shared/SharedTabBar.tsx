import { useI18n } from '@/hooks/useI18n';

export type SharedHubTab = 'lists' | 'series';

export function SharedTabBar({ activeTab, listCount, onSelect }: { activeTab: SharedHubTab; listCount: number; onSelect: (tab: SharedHubTab) => void }) {
  const { t } = useI18n();
  const tabs: ReadonlyArray<{ id: SharedHubTab; label: string }> = [
    { id: 'lists', label: `${t('sharedHubTabLists')} (${listCount})` },
    { id: 'series', label: t('sharedHubTabSeries') },
  ];
  return (
    <div role="tablist" aria-label={t('sharedHubTitle')} className="inline-flex rounded-control border border-ds-border bg-ds-surface p-1">
      {tabs.map((tab) => (
        <button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id} onClick={() => onSelect(tab.id)} className={`rounded-control px-4 py-1.5 text-sm font-semibold transition ${activeTab === tab.id ? 'bg-ds-accent text-ds-ink shadow-neon' : 'text-ds-muted hover:text-ds-text'}`}>
          {tab.label}
        </button>
      ))}
    </div>
  );
}
