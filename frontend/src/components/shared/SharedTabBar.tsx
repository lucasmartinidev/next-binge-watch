import { useI18n } from '@/hooks/useI18n';

export type SharedHubTab = 'lists' | 'series';

export function SharedTabBar({ activeTab, listCount, unreadSeriesCount = 0, onSelect }: { activeTab: SharedHubTab; listCount: number; unreadSeriesCount?: number; onSelect: (tab: SharedHubTab) => void }) {
  const { t } = useI18n();
  return (
    <div role="tablist" aria-label={t('sharedHubTitle')} className="inline-flex rounded-control border border-ds-border bg-ds-surface p-1">
      <button type="button" role="tab" aria-selected={activeTab === 'lists'} onClick={() => onSelect('lists')} className={`rounded-control px-4 py-1.5 text-sm font-semibold transition ${activeTab === 'lists' ? 'bg-ds-accent text-ds-ink shadow-neon' : 'text-ds-muted hover:text-ds-text'}`}>
        {`${t('sharedHubTabLists')} (${listCount})`}
      </button>
      <button type="button" role="tab" aria-selected={activeTab === 'series'} onClick={() => onSelect('series')} className={`inline-flex items-center gap-1.5 rounded-control px-4 py-1.5 text-sm font-semibold transition ${activeTab === 'series' ? 'bg-ds-accent text-ds-ink shadow-neon' : 'text-ds-muted hover:text-ds-text'}`}>
        <span>{t('seriesInboxTabLabel')}</span>
        {unreadSeriesCount > 0 ? <span className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${activeTab === 'series' ? 'bg-ds-ink text-ds-accent' : 'bg-ds-accent-2 text-ds-text'}`}>{unreadSeriesCount}</span> : null}
      </button>
    </div>
  );
}
