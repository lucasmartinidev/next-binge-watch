import { useId, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  buildWatchStreamingPayload,
  validateWatchStreamingForm,
  type WatchStreamingFormDraft,
} from '@/components/streaming/watchStreamingUtils';
import { toErrorMessage } from '@/hooks/asyncErrors';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import type { StreamingService } from '@/types/streamingService';
import type { CreateWatchStreamingInput, SeriesWatchStreaming } from '@/types/watchStreaming';
import { SeriesWatchStreamingForm } from './SeriesWatchStreamingForm';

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
  const dialogRef = useDialogFocus(true);
  const form = useWatchStreamingModalForm(entry, onSubmit, onClose);
  useEscapeKey(!form.saving, onClose);
  const errorId = form.error ? `${baseId}-error` : undefined;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={`${baseId}-title`} className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-card border border-ds-border bg-ds-surface p-5 shadow-card outline-none">
        <h2 id={`${baseId}-title`} className="font-display text-lg font-bold text-ds-text">{entry ? t('watchStreamingsEditTitle') : t('watchStreamingsCreateTitle')}</h2>
        {form.error ? <p id={errorId} role="alert" className="rounded-control border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">{form.error}</p> : null}
        <SeriesWatchStreamingForm baseId={baseId} entry={entry} services={services} activeServiceIds={activeServiceIds} draft={form.draft} saving={form.saving} errorId={errorId} onPatchDraft={form.patchDraft} onSubmit={(e) => void form.handleSubmit(e)} onClose={onClose} />
      </div>
    </div>,
    document.body,
  );
}
