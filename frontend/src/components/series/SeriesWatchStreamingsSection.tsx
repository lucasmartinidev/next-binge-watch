import { Plus, Tv } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useI18n } from '@/hooks/useI18n';
import { useSeriesWatchStreamings } from '@/hooks/useSeriesWatchStreamings';
import type { CreateWatchStreamingInput, SeriesWatchStreaming } from '@/types/watchStreaming';
import { SeriesWatchStreamingModal } from './SeriesWatchStreamingModal';
import { SeriesWatchStreamingRow } from './SeriesWatchStreamingRow';

type SeriesWatchStreamingsSectionProps = { seriesId: number; isAuthenticated: boolean; inWatchlist: boolean; syncVersion?: number };

type SectionBodyProps = {
  isAuthenticated: boolean; inWatchlist: boolean; loading: boolean; error: string | null;
  entries: SeriesWatchStreaming[]; busyId: string | null; onEdit: (e: SeriesWatchStreaming) => void; onDelete: (e: SeriesWatchStreaming) => void;
};

function SectionHeader({ canAdd, onAdd }: { canAdd: boolean; onAdd: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="watch-streamings-heading" className="inline-flex items-center gap-2 font-display text-lg font-bold text-ds-text">
        <Tv className="h-5 w-5 text-ds-accent" aria-hidden="true" />
        <span>{t('watchStreamingsSectionTitle')}</span>
      </h2>
      {canAdd ? (
        <button type="button" onClick={onAdd} className="inline-flex items-center gap-1.5 rounded-control bg-ds-accent px-3 py-1.5 text-xs font-semibold text-slate-950 hover:opacity-90">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('watchStreamingsAddButton')}</span>
        </button>
      ) : null}
    </div>
  );
}

function SectionBody({ isAuthenticated, inWatchlist, loading, error, entries, busyId, onEdit, onDelete }: SectionBodyProps) {
  const { t } = useI18n();
  if (!isAuthenticated) return <p className="text-sm text-ds-muted">{t('watchStreamingsSignInPrompt')}</p>;
  if (!inWatchlist) return <p className="text-sm text-ds-muted">{t('watchStreamingsTrackToManage')}</p>;
  if (loading && entries.length === 0) return <p className="text-sm text-ds-muted">{t('loading')}</p>;
  return (
    <div className="space-y-3">
      {error ? <p role="alert" className="rounded-control border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p> : null}
      {entries.length === 0 ? (
        <div className="space-y-1 rounded-control border border-dashed border-ds-border p-4 text-sm">
          <p className="font-medium text-ds-text">{t('watchStreamingsEmpty')}</p>
          <p className="text-xs text-ds-muted">{t('watchStreamingsEmptyCta')}</p>
        </div>
      ) : (
        <ul className="space-y-2">{entries.map((entry) => <SeriesWatchStreamingRow key={entry.id} entry={entry} busy={busyId === entry.id} onEdit={onEdit} onDelete={onDelete} />)}</ul>
      )}
    </div>
  );
}

export function SeriesWatchStreamingsSection({ seriesId, isAuthenticated, inWatchlist, syncVersion = 0 }: SeriesWatchStreamingsSectionProps) {
  const { t } = useI18n();
  const state = useSeriesWatchStreamings({ seriesId, enabled: isAuthenticated, inWatchlist, syncVersion });
  const [modalEntry, setModalEntry] = useState<SeriesWatchStreaming | 'new' | null>(null);
  const [deletingEntry, setDeletingEntry] = useState<SeriesWatchStreaming | null>(null);
  const handleSaveModal = (input: CreateWatchStreamingInput) => (modalEntry && modalEntry !== 'new' ? state.updateEntry(modalEntry.id, input) : state.createEntry(input)).then(() => undefined);
  return (
    <section aria-labelledby="watch-streamings-heading" className="rounded-card border border-ds-border bg-ds-surface/80 p-5 shadow-card backdrop-blur-md space-y-4">
      <SectionHeader canAdd={isAuthenticated && inWatchlist} onAdd={() => setModalEntry('new')} />
      <SectionBody isAuthenticated={isAuthenticated} inWatchlist={inWatchlist} loading={state.loading} error={state.error} entries={state.entries} busyId={state.busyId} onEdit={setModalEntry} onDelete={setDeletingEntry} />
      {modalEntry !== null ? (
        <SeriesWatchStreamingModal key={modalEntry === 'new' ? 'new' : modalEntry.id} entry={modalEntry === 'new' ? null : modalEntry} services={state.services} activeServiceIds={state.activeServiceIds} onClose={() => setModalEntry(null)} onSubmit={handleSaveModal} />
      ) : null}
      <ConfirmDialog isOpen={Boolean(deletingEntry)} title={t('watchStreamingsDeleteTitle')} description={t('watchStreamingsDeleteBody')} confirmLabel={t('watchStreamingsDeleteConfirm')} cancelLabel={t('watchStreamingsCancel')} busy={Boolean(deletingEntry && state.busyId === deletingEntry.id)} onCancel={() => setDeletingEntry(null)} onConfirm={() => { if (!deletingEntry) return; const target = deletingEntry; setDeletingEntry(null); void state.deleteEntry(target.id); }} />
    </section>
  );
}
