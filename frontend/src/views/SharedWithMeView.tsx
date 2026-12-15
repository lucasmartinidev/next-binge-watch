import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { RecommendedSeriesPanel } from '@/components/shared/RecommendedSeriesPanel';
import { SharedListsPanel } from '@/components/shared/SharedListsPanel';
import { SharedTabBar, type SharedHubTab } from '@/components/shared/SharedTabBar';
import { usePageGenreTheme } from '@/hooks/useGenreTheme';
import { useI18n } from '@/hooks/useI18n';
import { useSeriesShareInbox } from '@/hooks/useSeriesShareInbox';
import { useSharedWithMeLists } from '@/hooks/useSharedWithMeLists';
import type { SharedWithMeListItem } from '@/types/sharedList';

export function SharedWithMeView() {
  const { t } = useI18n();
  const listsHook = useSharedWithMeLists();
  const inboxHook = useSeriesShareInbox();
  const [activeTab, setActiveTab] = useState<SharedHubTab>('lists');
  const [leaveTarget, setLeaveTarget] = useState<SharedWithMeListItem | null>(null);
  usePageGenreTheme('default');
  const isLoading = activeTab === 'lists' ? listsHook.loading : inboxHook.loading;
  const activeError = activeTab === 'lists' ? listsHook.error : inboxHook.error;
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ds-text">{t('sharedHubTitle')}</h1>
        <p className="text-sm text-ds-muted">{t('sharedHubSubtitle')}</p>
      </div>
      <SharedTabBar activeTab={activeTab} listCount={listsHook.lists.length} unreadSeriesCount={inboxHook.unreadCount} onSelect={setActiveTab} />
      {isLoading ? <LoadingState /> : null}
      {!isLoading && activeError ? <ErrorState message={activeError} onRetry={() => void (activeTab === 'lists' ? listsHook.reload() : inboxHook.reload())} /> : null}
      {!isLoading && !activeError && activeTab === 'lists' ? <SharedListsPanel lists={listsHook.lists} leavingId={listsHook.leavingId} onRequestLeave={setLeaveTarget} /> : null}
      {!isLoading && !activeError && activeTab === 'series' ? (
        <RecommendedSeriesPanel
          items={inboxHook.items}
          unreadCount={inboxHook.unreadCount}
          actingId={inboxHook.actingId}
          onAddWatchlist={(item) => void inboxHook.addToWatchlistAndMarkRead(item)}
          onMarkRead={(id) => void inboxHook.markRead(id)}
          onMarkAllRead={() => void inboxHook.markAllRead()}
          onDismiss={(id) => void inboxHook.dismiss(id)}
        />
      ) : null}
      <ConfirmDialog
        isOpen={leaveTarget !== null}
        title={t('sharedHubLeaveConfirmTitle')}
        description={t('sharedHubLeaveConfirmBody').replace('{name}', leaveTarget?.name ?? '')}
        onCancel={() => setLeaveTarget(null)}
        onConfirm={() => { if (leaveTarget) { void listsHook.leave(leaveTarget.listId); setLeaveTarget(null); } }}
      />
    </div>
  );
}
