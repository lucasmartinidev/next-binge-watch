import { Plus } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { InactivateSubscriptionModal } from '@/components/subscriptions/InactivateSubscriptionModal';
import { SubscriptionList } from '@/components/subscriptions/SubscriptionList';
import { SubscriptionModal } from '@/components/subscriptions/SubscriptionModal';
import { SubscriptionStatusTabs } from '@/components/subscriptions/SubscriptionStatusTabs';
import { SubscriptionSummaryCard } from '@/components/subscriptions/SubscriptionSummaryCard';
import { useI18n } from '@/hooks/useI18n';
import { useSubscriptions } from '@/hooks/useSubscriptions';
import type { UserSubscription } from '@/types/subscription';

type BodyProps = {
  loading: boolean;
  subscriptions: UserSubscription[];
  totalCount: number;
  hasActiveCatalog: boolean;
  busyId: string | null;
  onEdit: (subscription: UserSubscription) => void;
  onInactivate: (subscription: UserSubscription) => void;
  onRequestDelete: (subscription: UserSubscription) => void;
};

function SubscriptionsHeader({ onCreate }: { onCreate: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 id="subscriptions-heading" className="font-display text-2xl font-bold text-ds-text">{t('subscriptionsTitle')}</h1>
        <p className="text-sm text-ds-muted">{t('subscriptionsSubtitle')}</p>
      </div>
      <button type="button" onClick={onCreate} className="min-h-[42px] inline-flex items-center gap-2 rounded-control bg-ds-accent px-4 py-2 text-sm font-bold text-ds-ink shadow-neon hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span>{t('subscriptionsAddButton')}</span>
      </button>
    </div>
  );
}

function SubscriptionsBody({ loading, subscriptions, totalCount, hasActiveCatalog, busyId, onEdit, onInactivate, onRequestDelete }: BodyProps) {
  const { t } = useI18n();
  if (loading && subscriptions.length === 0) return <LoadingState />;
  if (subscriptions.length === 0) {
    const description = totalCount > 0 ? t('subscriptionsFilteredEmptyBody') : t('subscriptionsEmptyBody');
    return (
      <div className="space-y-3">
        <EmptyState title={t('subscriptionsEmptyTitle')} description={description} />
        {!hasActiveCatalog ? <p className="text-center text-xs text-amber-200">{t('subscriptionsNoActiveServicesNotice')}</p> : null}
      </div>
    );
  }
  return <SubscriptionList subscriptions={subscriptions} busyId={busyId} onEdit={onEdit} onInactivate={onInactivate} onRequestDelete={onRequestDelete} />;
}

export function SubscriptionsView() {
  const { t } = useI18n();
  const state = useSubscriptions();
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<UserSubscription | null>(null);
  const [inactivateTarget, setInactivateTarget] = useState<UserSubscription | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserSubscription | null>(null);
  const openCreate = () => { setEditTarget(null); setModalOpen(true); };
  const openEdit = (sub: UserSubscription) => { setEditTarget(sub); setModalOpen(true); };
  const totalCount = state.summary.activeCount + state.summary.inactiveCount;
  return (
    <section aria-labelledby="subscriptions-heading" className="space-y-6">
      <SubscriptionsHeader onCreate={openCreate} />
      <SubscriptionSummaryCard summary={state.summary} />
      <SubscriptionStatusTabs statusFilter={state.statusFilter} summary={state.summary} onChange={state.setStatusFilter} />
      {state.error ? <ErrorState message={state.error} onRetry={() => void state.load()} /> : null}
      <SubscriptionsBody loading={state.loading} subscriptions={state.subscriptions} totalCount={totalCount} hasActiveCatalog={state.activeServices.length > 0} busyId={state.busyId} onEdit={openEdit} onInactivate={setInactivateTarget} onRequestDelete={setDeleteTarget} />
      {modalOpen ? <SubscriptionModal key={editTarget?.id ?? 'create'} isOpen={modalOpen} subscription={editTarget} activeServices={state.activeServices} onClose={() => setModalOpen(false)} onCreate={async (input) => { await state.createItem(input); }} onUpdate={async (id, patch) => { await state.updateItem(id, patch); }} /> : null}
      {inactivateTarget ? <InactivateSubscriptionModal key={inactivateTarget.id} subscription={inactivateTarget} onClose={() => setInactivateTarget(null)} onConfirm={async (id, endDate) => { await state.inactivateItem(id, endDate); }} /> : null}
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title={t('subscriptionsDeleteTitle')} description={`${t('subscriptionsDeleteBody')} (${deleteTarget?.service.name ?? ''})`} confirmLabel={t('subscriptionsDeleteConfirm')} cancelLabel={t('subscriptionsCancel')} onCancel={() => setDeleteTarget(null)} onConfirm={() => { const id = deleteTarget?.id; setDeleteTarget(null); if (id) void state.deleteItem(id); }} />
    </section>
  );
}
