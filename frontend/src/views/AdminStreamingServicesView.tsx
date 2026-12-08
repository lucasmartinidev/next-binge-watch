import { Plus } from 'lucide-react';
import { useState } from 'react';
import { StreamingServiceFilterBar } from '@/components/admin/StreamingServiceFilterBar';
import { StreamingServiceModal } from '@/components/admin/StreamingServiceModal';
import { StreamingServiceTable } from '@/components/admin/StreamingServiceTable';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { useAdminStreamingServices } from '@/hooks/useAdminStreamingServices';
import { useI18n } from '@/hooks/useI18n';
import type { CreateStreamingServiceInput, StreamingService } from '@/types/streamingService';

type AdminBodyProps = {
  loading: boolean;
  services: StreamingService[];
  busyId: string | null;
  onEdit: (service: StreamingService) => void;
  onToggleActive: (serviceId: string, nextActive: boolean) => void;
  onRequestDelete: (service: StreamingService) => void;
};

function AdminStreamingHeader({ onCreate }: { onCreate: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 id="admin-streaming-heading" className="font-display text-2xl font-bold text-ds-text">{t('adminStreamingTitle')}</h1>
        <p className="text-sm text-ds-muted">{t('adminStreamingSubtitle')}</p>
      </div>
      <button type="button" onClick={onCreate} className="min-h-[42px] inline-flex items-center gap-2 rounded-control bg-ds-accent px-4 py-2 text-sm font-bold text-ds-ink shadow-neon hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span>{t('adminStreamingCreateButton')}</span>
      </button>
    </div>
  );
}

function AdminStreamingBody({ loading, services, busyId, onEdit, onToggleActive, onRequestDelete }: AdminBodyProps) {
  const { t } = useI18n();
  if (loading && services.length === 0) return <LoadingState />;
  if (services.length === 0) return <EmptyState title={t('adminStreamingEmptyTitle')} description={t('adminStreamingEmptyBody')} />;
  return <StreamingServiceTable services={services} busyId={busyId} onEdit={onEdit} onToggleActive={onToggleActive} onRequestDelete={onRequestDelete} />;
}

export function AdminStreamingServicesView() {
  const { t } = useI18n();
  const admin = useAdminStreamingServices();
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<StreamingService | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StreamingService | null>(null);
  const openCreate = () => { setEditTarget(null); setModalOpen(true); };
  const openEdit = (service: StreamingService) => { setEditTarget(service); setModalOpen(true); };
  const handleSave = (values: CreateStreamingServiceInput) =>
    editTarget ? admin.updateService(editTarget.id, values) : admin.createService(values);
  return (
    <section aria-labelledby="admin-streaming-heading" className="space-y-6">
      <AdminStreamingHeader onCreate={openCreate} />
      <StreamingServiceFilterBar searchQuery={admin.searchQuery} statusFilter={admin.statusFilter} onSearchChange={admin.setSearchQuery} onStatusChange={admin.setStatusFilter} />
      {admin.error ? <ErrorState message={admin.error} onRetry={() => void admin.load()} /> : null}
      <AdminStreamingBody loading={admin.loading} services={admin.services} busyId={admin.busyId} onEdit={openEdit} onToggleActive={(id, next) => void admin.toggleActive(id, next)} onRequestDelete={setDeleteTarget} />
      {modalOpen ? <StreamingServiceModal key={editTarget?.id ?? 'create'} isOpen={modalOpen} service={editTarget} onClose={() => setModalOpen(false)} onSubmit={handleSave} /> : null}
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title={t('adminStreamingDeleteTitle')} description={`${t('adminStreamingDeleteBody')} (${deleteTarget?.name ?? ''})`} confirmLabel={t('adminStreamingDeleteConfirm')} cancelLabel={t('adminCancelButton')} onCancel={() => setDeleteTarget(null)} onConfirm={() => { const id = deleteTarget?.id; setDeleteTarget(null); if (id) void admin.deleteService(id); }} />
    </section>
  );
}
