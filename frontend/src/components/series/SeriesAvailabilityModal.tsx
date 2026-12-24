import { useId, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { toErrorMessage } from '@/hooks/asyncErrors';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import type { CreateSeriesAvailabilityInput, SeriesStreamingAvailability } from '@/types/seriesAvailability';
import type { StreamingService } from '@/types/streamingService';
import { SeriesAvailabilityFormFields } from './SeriesAvailabilityFormFields';
import {
  normalizeCountryCodeInput,
  resolveAvailabilityErrorTarget,
  validateSeriesAvailabilityForm,
  type AvailabilityErrorTarget,
  type AvailabilityFormValues,
} from './seriesAvailabilityUtils';

type SeriesAvailabilityModalProps = {
  entry: SeriesStreamingAvailability | null;
  services: StreamingService[];
  servicesLoading: boolean;
  servicesError: string | null;
  onClose: () => void;
  onSubmit: (input: CreateSeriesAvailabilityInput) => Promise<void>;
};

function toInitialDraft(entry: SeriesStreamingAvailability | null): AvailabilityFormValues {
  if (!entry) {
    return {
      streamingServiceId: '', countryCode: 'BR', availableFrom: '', availableTo: '',
      dubbedLanguages: [], subtitleLanguages: [], subtitledOnly: false,
    };
  }
  return {
    streamingServiceId: entry.streamingServiceId, countryCode: entry.countryCode,
    availableFrom: entry.availableFrom ?? '', availableTo: entry.availableTo ?? '',
    dubbedLanguages: entry.dubbedLanguages, subtitleLanguages: entry.subtitleLanguages, subtitledOnly: entry.subtitledOnly,
  };
}

function toPayload(draft: AvailabilityFormValues): CreateSeriesAvailabilityInput {
  return {
    streamingServiceId: draft.streamingServiceId,
    countryCode: normalizeCountryCodeInput(draft.countryCode),
    availableFrom: draft.availableFrom || null,
    availableTo: draft.availableTo || null,
    dubbedLanguages: draft.subtitledOnly ? [] : draft.dubbedLanguages,
    subtitleLanguages: draft.subtitleLanguages,
    subtitledOnly: draft.subtitledOnly,
  };
}

function useAvailabilityModalForm(entry: SeriesStreamingAvailability | null, onSubmit: (input: CreateSeriesAvailabilityInput) => Promise<void>, onClose: () => void) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<AvailabilityFormValues>(() => toInitialDraft(entry));
  const [error, setError] = useState<string | null>(null);
  const [errorTarget, setErrorTarget] = useState<AvailabilityErrorTarget>(null);
  const [saving, setSaving] = useState(false);
  const patchDraft = (patch: Partial<AvailabilityFormValues>) => {
    setError(null);
    setErrorTarget(null);
    setDraft((prev) => ({ ...prev, ...patch }));
  };
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const errorKey = validateSeriesAvailabilityForm(draft);
    if (errorKey) { setError(t(errorKey)); setErrorTarget(resolveAvailabilityErrorTarget(errorKey)); return; }
    setSaving(true);
    setError(null);
    setErrorTarget(null);
    try { await onSubmit(toPayload(draft)); onClose(); }
    catch (err) { setError(toErrorMessage(err, t('genericError'))); setErrorTarget('form'); }
    finally { setSaving(false); }
  };
  return { draft, error, errorTarget, saving, patchDraft, handleSubmit };
}

export function SeriesAvailabilityModal(props: SeriesAvailabilityModalProps) {
  const { entry, services, servicesLoading, servicesError, onClose, onSubmit } = props;
  const { t } = useI18n();
  const baseId = useId();
  const dialogRef = useDialogFocus(true);
  const form = useAvailabilityModalForm(entry, onSubmit, onClose);
  useEscapeKey(!form.saving, onClose);
  const activeError = form.error ?? servicesError;
  const errorId = activeError ? `${baseId}-error` : undefined;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={`${baseId}-title`} className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-card border border-ds-border bg-ds-surface p-5 shadow-card outline-none">
        <h2 id={`${baseId}-title`} className="font-display text-lg font-bold text-ds-text">{entry ? t('availabilityEditTitle') : t('availabilityCreateTitle')}</h2>
        {activeError ? <p id={errorId} role="alert" className="rounded-control border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">{activeError}</p> : null}
        <SeriesAvailabilityFormFields baseId={baseId} entry={entry} services={services} servicesLoading={servicesLoading} draft={form.draft} saving={form.saving} errorId={errorId} errorTarget={form.errorTarget} onPatchDraft={form.patchDraft} onSubmit={(e) => void form.handleSubmit(e)} onClose={onClose} />
      </div>
    </div>,
    document.body,
  );
}
