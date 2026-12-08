import type { FormEvent } from 'react';
import { StreamingServiceSelect } from '@/components/streaming/StreamingServiceSelect';
import { useI18n } from '@/hooks/useI18n';
import type { SeriesStreamingAvailability } from '@/types/seriesAvailability';
import type { StreamingService } from '@/types/streamingService';
import type { AvailabilityFormValues } from './seriesAvailabilityUtils';

type SeriesAvailabilityFormFieldsProps = {
  baseId: string;
  entry: SeriesStreamingAvailability | null;
  services: StreamingService[];
  servicesLoading: boolean;
  draft: AvailabilityFormValues;
  saving: boolean;
  errorId?: string;
  onPatchDraft: (patch: Partial<AvailabilityFormValues>) => void;
  onSubmit: (event: FormEvent) => void;
  onClose: () => void;
};

const EMPTY_SUBSCRIBED: string[] = [];

function DateRangeInputs({ baseId, draft, errorId, onPatchDraft }: Pick<SeriesAvailabilityFormFieldsProps, 'baseId' | 'draft' | 'errorId' | 'onPatchDraft'>) {
  const { t } = useI18n();
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label htmlFor={`${baseId}-from`} className="block space-y-1 text-xs font-medium text-ds-text">
          <span>{t('availabilityFromLabel')}</span>
          <input id={`${baseId}-from`} type="date" value={draft.availableFrom} aria-invalid={Boolean(errorId)} aria-describedby={errorId} onChange={(e) => onPatchDraft({ availableFrom: e.target.value })} className="w-full rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
        </label>
        <label htmlFor={`${baseId}-to`} className="block space-y-1 text-xs font-medium text-ds-text">
          <span>{t('availabilityToLabel')}</span>
          <input id={`${baseId}-to`} type="date" min={draft.availableFrom || undefined} value={draft.availableTo} aria-invalid={Boolean(errorId)} aria-describedby={errorId} onChange={(e) => onPatchDraft({ availableTo: e.target.value })} className="w-full rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
        </label>
      </div>
      <p className="text-[11px] text-ds-muted">{t('availabilityPeriodHint')}</p>
    </div>
  );
}

export function SeriesAvailabilityFormFields(props: SeriesAvailabilityFormFieldsProps) {
  const { t } = useI18n();
  const { baseId, entry, services, servicesLoading, draft, saving, errorId, onPatchDraft, onSubmit, onClose } = props;
  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <label htmlFor={`${baseId}-service`} className="block space-y-1 text-xs font-medium text-ds-text">
        <span>{t('availabilityServiceLabel')}</span>
        <StreamingServiceSelect id={`${baseId}-service`} value={draft.streamingServiceId} services={services} activeServiceIds={EMPTY_SUBSCRIBED} fallbackService={entry?.service} disabled={servicesLoading && services.length === 0} ariaInvalid={Boolean(errorId)} ariaDescribedBy={errorId} onChange={(streamingServiceId) => onPatchDraft({ streamingServiceId })} />
      </label>
      <div>
        <label htmlFor={`${baseId}-country`} className="block space-y-1 text-xs font-medium text-ds-text">
          <span>{t('availabilityCountryLabel')}</span>
          <input id={`${baseId}-country`} type="text" maxLength={2} value={draft.countryCode} aria-invalid={Boolean(errorId)} aria-describedby={errorId} onChange={(e) => onPatchDraft({ countryCode: e.target.value.toUpperCase() })} className="w-28 rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm uppercase text-ds-text focus:border-ds-accent focus:outline-none" />
        </label>
        <p className="mt-1 text-[11px] text-ds-muted">{t('availabilityCountryHint')}</p>
      </div>
      <DateRangeInputs baseId={baseId} draft={draft} errorId={errorId} onPatchDraft={onPatchDraft} />
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" disabled={saving} onClick={onClose} className="rounded-control border border-ds-border px-4 py-2 text-sm font-medium text-ds-text hover:bg-white/10 disabled:opacity-50">{t('availabilityCancel')}</button>
        <button type="submit" disabled={saving} className="rounded-control bg-ds-accent px-4 py-2 text-sm font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50">{saving ? t('availabilitySaving') : t(entry ? 'availabilitySaveEdit' : 'availabilitySaveAdd')}</button>
      </div>
    </form>
  );
}
