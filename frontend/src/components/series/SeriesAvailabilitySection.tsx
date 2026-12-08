import { ChevronDown, ChevronUp, Globe, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useI18n } from '@/hooks/useI18n';
import { useSeriesAvailability } from '@/hooks/useSeriesAvailability';
import type { CreateSeriesAvailabilityInput, SeriesStreamingAvailability } from '@/types/seriesAvailability';
import { SeriesAvailabilityModal } from './SeriesAvailabilityModal';
import { SeriesAvailabilityRow } from './SeriesAvailabilityRow';
import { partitionSeriesAvailability } from './seriesAvailabilityUtils';

type SeriesAvailabilitySectionProps = {
  seriesId: number;
  initialEntries: SeriesStreamingAvailability[];
  isAuthenticated: boolean;
};

type BucketProps = {
  title: string;
  entries: SeriesStreamingAvailability[];
  busyId: string | null;
  onEdit: (entry: SeriesStreamingAvailability) => void;
  onDelete: (entry: SeriesStreamingAvailability) => void;
};

function AvailabilityHeader({ isAuthenticated, onAdd }: { isAuthenticated: boolean; onAdd: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="series-availability-heading" className="inline-flex items-center gap-2 font-display text-lg font-bold text-ds-text">
        <Globe className="h-5 w-5 text-ds-accent" aria-hidden="true" />
        <span>{t('availabilitySectionTitle')}</span>
      </h2>
      {isAuthenticated ? (
        <button type="button" onClick={onAdd} className="inline-flex items-center gap-1.5 rounded-control bg-ds-accent px-3 py-1.5 text-xs font-semibold text-slate-950 hover:opacity-90">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('availabilityAddButton')}</span>
        </button>
      ) : (
        <Link to="/login" className="text-xs font-medium text-ds-accent hover:underline">{t('availabilitySignInPrompt')}</Link>
      )}
    </div>
  );
}

function AvailabilityBucketList({ title, entries, busyId, onEdit, onDelete }: BucketProps) {
  if (entries.length === 0) return null;
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-ds-muted">{title}</h3>
      <ul className="space-y-2">{entries.map((entry) => <SeriesAvailabilityRow key={entry.id} entry={entry} busy={busyId === entry.id} onEdit={onEdit} onDelete={onDelete} />)}</ul>
    </div>
  );
}

function PastAvailabilityGroup({ entries, busyId, onEdit, onDelete }: Omit<BucketProps, 'title'>) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  if (entries.length === 0) return null;
  const label = `${expanded ? t('availabilityHidePastPrefix') : t('availabilityShowPastPrefix')} ${t('availabilityPastHeading')} (${entries.length})`;
  return (
    <div className="space-y-2 pt-1">
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded((prev) => !prev)} className="inline-flex items-center gap-1.5 rounded-control border border-ds-border px-3 py-1.5 text-xs font-medium text-ds-muted hover:bg-white/10 hover:text-ds-text">
        {expanded ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
        <span>{label}</span>
      </button>
      {expanded ? <ul className="space-y-2">{entries.map((entry) => <SeriesAvailabilityRow key={entry.id} entry={entry} busy={busyId === entry.id} onEdit={onEdit} onDelete={onDelete} />)}</ul> : null}
    </div>
  );
}

export function SeriesAvailabilitySection({ seriesId, initialEntries, isAuthenticated }: SeriesAvailabilitySectionProps) {
  const { t } = useI18n();
  const state = useSeriesAvailability({ seriesId, initialEntries, isAuthenticated });
  const [modalEntry, setModalEntry] = useState<SeriesStreamingAvailability | 'new' | null>(null);
  const [deletingEntry, setDeletingEntry] = useState<SeriesStreamingAvailability | null>(null);
  const groups = partitionSeriesAvailability(state.entries);
  const openModal = (target: SeriesStreamingAvailability | 'new') => { setModalEntry(target); void state.loadServiceOptions(); };
  const saveModal = (input: CreateSeriesAvailabilityInput) => (modalEntry && modalEntry !== 'new' ? state.updateEntry(modalEntry.id, input) : state.createEntry(input)).then(() => undefined);
  return (
    <section aria-labelledby="series-availability-heading" className="space-y-4 rounded-card border border-ds-border bg-ds-surface/80 p-5 shadow-card backdrop-blur-md">
      <AvailabilityHeader isAuthenticated={isAuthenticated} onAdd={() => openModal('new')} />
      {state.error ? <p role="alert" className="rounded-control border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{state.error}</p> : null}
      {state.entries.length === 0 ? (
        <div className="space-y-1 rounded-control border border-dashed border-ds-border p-4 text-sm"><p className="font-medium text-ds-text">{t('availabilityEmpty')}</p><p className="text-xs text-ds-muted">{t('availabilityEmptyCta')}</p></div>
      ) : (
        <div className="space-y-4">
          <AvailabilityBucketList title={t('availabilityCurrentHeading')} entries={groups.current} busyId={state.busyId} onEdit={openModal} onDelete={setDeletingEntry} />
          <AvailabilityBucketList title={t('availabilityUpcomingHeading')} entries={groups.upcoming} busyId={state.busyId} onEdit={openModal} onDelete={setDeletingEntry} />
          <PastAvailabilityGroup entries={groups.past} busyId={state.busyId} onEdit={openModal} onDelete={setDeletingEntry} />
        </div>
      )}
      {modalEntry !== null ? <SeriesAvailabilityModal key={modalEntry === 'new' ? 'new' : modalEntry.id} entry={modalEntry === 'new' ? null : modalEntry} services={state.services} servicesLoading={state.servicesLoading} servicesError={state.servicesError} onClose={() => setModalEntry(null)} onSubmit={saveModal} /> : null}
      <ConfirmDialog isOpen={Boolean(deletingEntry)} title={t('availabilityDeleteTitle')} description={t('availabilityDeleteBody')} confirmLabel={t('availabilityDeleteConfirm')} cancelLabel={t('availabilityCancel')} busy={Boolean(deletingEntry && state.busyId === deletingEntry.id)} onCancel={() => setDeletingEntry(null)} onConfirm={() => { if (!deletingEntry) return; const target = deletingEntry; setDeletingEntry(null); void state.deleteEntry(target.id); }} />
    </section>
  );
}
