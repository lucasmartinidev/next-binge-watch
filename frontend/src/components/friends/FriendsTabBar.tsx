import { useI18n } from '@/hooks/useI18n';

export type FriendsTabId = 'friends' | 'circles' | 'requests' | 'add' | 'blocked';

type FriendsTabBarProps = {
  activeTab: FriendsTabId;
  friendsCount: number;
  circlesCount: number;
  incomingCount: number;
  blockedCount: number;
  onSelect: (tab: FriendsTabId) => void;
};

export function FriendsTabBar({ activeTab, friendsCount, circlesCount, incomingCount, blockedCount, onSelect }: FriendsTabBarProps) {
  const { t } = useI18n();
  const tabs: Array<{ id: FriendsTabId; label: string; count?: number }> = [
    { id: 'friends', label: t('friendsTabList'), count: friendsCount },
    { id: 'circles', label: t('friendsTabCircles'), count: circlesCount },
    { id: 'requests', label: t('friendsTabRequests'), count: incomingCount },
    { id: 'add', label: t('friendsTabAdd') },
    { id: 'blocked', label: t('friendsTabBlocked'), count: blockedCount },
  ];
  return (
    <div role="tablist" aria-label={t('friendsTitle')} className="flex flex-wrap gap-2 border-b border-ds-border pb-3">
      {tabs.map((tab) => {
        const selected = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={selected}
            onClick={() => onSelect(tab.id)}
            className={`min-h-[40px] inline-flex items-center gap-2 rounded-control px-3.5 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent ${
              selected ? 'bg-ds-accent text-ds-ink shadow-neon' : 'border border-ds-border bg-ds-elevated/60 text-ds-muted hover:text-ds-text'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 ? (
              <span className={`rounded-full px-1.5 py-0.5 text-xs font-bold ${selected ? 'bg-ds-ink/20 text-ds-ink' : 'bg-ds-accent-2 text-ds-text'}`}>
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
