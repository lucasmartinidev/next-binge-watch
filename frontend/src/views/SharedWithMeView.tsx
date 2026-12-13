import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { SharedListsPanel } from '@/components/shared/SharedListsPanel';
import { SharedTabBar, type SharedHubTab } from '@/components/shared/SharedTabBar';
import { usePageGenreTheme } from '@/hooks/useGenreTheme';
import { useI18n } from '@/hooks/useI18n';
import { useSharedWithMeLists } from '@/hooks/useSharedWithMeLists';
import type { SharedWithMeListItem } from '@/types/sharedList';

export function SharedWithMeView() {
  const { t } = useI18n();
  const { lists, loading, leavingId, error, reload, leave } = useSharedWithMeLists();
  const [activeTab, setActiveTab] = useState<SharedHubTab>('lists');
  const [leaveTarget, setLeaveTarget] = useState<SharedWithMeListItem | null>(null);
  usePageGenreTheme('default');
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ds-text">{t('sharedHubTitle')}</h1>
        <p className="text-sm text-ds-muted">{t('sharedHubSubtitle')}</p>
      </div>
      <SharedTabBar activeTab={activeTab} listCount={lists.length} onSelect={setActiveTab} />
      {loading ? <LoadingState /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={() => void reload()} /> : null}
      {!loading && !error && activeTab === 'lists' ? <SharedListsPanel lists={lists} leavingId={leavingId} onRequestLeave={setLeaveTarget} /> : null}
      {!loading && !error && activeTab === 'series' ? <p className="rounded-card border border-ds-border bg-ds-surface p-6 text-center text-sm text-ds-muted">{t('sharedHubEmptyLists')}</p> : null}
      <ConfirmDialog
        isOpen={leaveTarget !== null}
        title={t('sharedHubLeaveConfirmTitle')}
        description={t('sharedHubLeaveConfirmBody').replace('{name}', leaveTarget?.name ?? '')}
        onCancel={() => setLeaveTarget(null)}
        onConfirm={() => { if (leaveTarget) { void leave(leaveTarget.listId); setLeaveTarget(null); } }}
      />
    </div>
  );
}
