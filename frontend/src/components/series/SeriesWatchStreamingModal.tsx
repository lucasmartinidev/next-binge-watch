import { useId, useState, type FormEvent } from 'react';
import { StreamingServiceSelect } from '@/components/streaming/StreamingServiceSelect';
import { WatchStreamingDateFields } from '@/components/streaming/WatchStreamingDateFields';
import {
  buildWatchStreamingPayload,
  validateWatchStreamingForm,
  type WatchStreamingFormDraft,
} from '@/components/streaming/watchStreamingUtils';
import { toErrorMessage } from '@/hooks/asyncErrors';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import type { StreamingService } from '@/types/streamingService';
import type { CreateWatchStreamingInput, SeriesWatchStreaming } from '@/types/watchStreaming';
import type { WatchStatus } from '@/types/watchlist';

type SeriesWatchStreamingModalProps = {
  entry: SeriesWatchStreaming | null;
  services: StreamingService[];
  activeServiceIds: string[];
  onClose: () => void;
  onSubmit: (input: CreateWatchStreamingInput) => Promise<void>;
};

function toInitialDraft(entry: SeriesWatchStreaming | null): WatchStreamingFormDraft {
  if (!entry) return { streamingServiceId: '', watchStatus: 'want_to_watch', startedAt: '', finishedAt: '' };
  return { streamingServiceId: entry.streamingServiceId, watchStatus: entry.watchStatus, startedAt: entry.startedAt ?? '', finishedAt: entry.finishedAt ?? '' };
}

function useWatchStreamingModalForm(
  entry: SeriesWatchStreaming | null,
  onSubmit: (input: CreateWatchStreamingInput) => Promise<void>,
  onClose: () => void,
) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<WatchStreamingFormDraft>(() => toInitialDraft(entry));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const patchDraft = (patch: Partial<WatchStreamingFormDraft>) => {
    setError(null);
    setDraft((prev) => {
      const watchStatus = patch.watchStatus ?? prev.watchStatus;
      return { ...prev, ...patch, watchStatus, finishedAt: watchStatus === 'watched' ? (patch.finishedAt ?? prev.finishedAt) : '' };
    });
  };
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const errorKey = validateWatchStreamingForm(draft);
    if (errorKey) { setError(t(errorKey)); return; }
    setSaving(true);
    setError(null);
    try { await onSubmit(buildWatchStreamingPayload(draft)); onClose(); }
    catch (err) { setError(toErrorMessage(err, t('genericError'))); }
    finally { setSaving(false); }
  };
  return { draft, error, saving, patchDraft, handleSubmit };
}

export function SeriesWatchStreamingModal(props: SeriesWatchStreamingModalProps) {
  const { entry, services, activeServiceIds, onClose, onSubmit } = props;
  const { t } = useI18n();
  const baseId = useId();
  const form = useWatchStreamingModalForm(entry, onSubmit, onClose);
  useEscapeKey(!form.saving, onClose);
  const errorId = form.error ? `${baseId}-error` : undefined;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby={`${baseId}-title`} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
      <div className="max-h-[92vh] w-full max-w-md space-y-4 overflow-y-auto rounded-card border border-ds-border bg-ds-surface p-5 shadow-card">
        <h2 id={`${baseId}-title`} className="font-display text-lg font-bold text-ds-text">{entry ? t('watchStreamingsEditTitle') : t('watchStreamingsCreateTitle')}</h2>
        {form.error ? <p id={errorId} role="alert" className="rounded-control border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">{form.error}</p> : null}
        <form onSubmit={(e) => void form.handleSubmit(e)} className="space-y-3" noValidate>
          <label htmlFor={`${baseId}-service`} className="block space-y-1 text-xs font-medium text-ds-text">
            <span>{t('watchStreamingsServiceLabel')}</span>
            <StreamingServiceSelect id={`${baseId}-service`} value={form.draft.streamingServiceId} services={services} activeServiceIds={activeServiceIds} fallbackService={entry?.service} ariaDescribedBy={errorId} onChange={(streamingServiceId) => form.patchDraft({ streamingServiceId })} />
          </label>
          <label htmlFor={`${baseId}-status`} className="block space-y-1 text-xs font-medium text-ds-text">
            <span>{t('watchStreamingsStatusLabel')}</span>
            <select id={`${baseId}-status`} value={form.draft.watchStatus} onChange={(e) => form.patchDraft({ watchStatus: e.target.value as WatchStatus })} className="w-full rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none">
              <option value="want_to_watch">{t('statusWantToWatch')}</option>
              <option value="watching">{t('statusWatching')}</option>
              <option value="watched">{t('statusWatched')}</option>
            </select>
          </label>
          <WatchStreamingDateFields idPrefix={baseId} watchStatus={form.draft.watchStatus} startedAt={form.draft.startedAt} finishedAt={form.draft.finishedAt} errorId={errorId} onChange={form.patchDraft} />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" disabled={form.saving} onClick={onClose} className="rounded-control border border-ds-border px-4 py-2 text-sm font-medium text-ds-text hover:bg-white/10 disabled:opacity-50">{t('watchStreamingsCancel')}</button>
            <button type="submit" disabled={form.saving} className="rounded-control bg-ds-accent px-4 py-2 text-sm font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50">{form.saving ? t('watchStreamingsSaving') : t(entry ? 'watchStreamingsSaveEdit' : 'watchStreamingsSaveAdd')}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
