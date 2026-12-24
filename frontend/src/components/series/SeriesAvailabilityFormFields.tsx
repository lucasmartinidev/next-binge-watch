import type { FormEvent } from 'react';
import { StreamingServiceSelect } from '@/components/streaming/StreamingServiceSelect';
import { useI18n } from '@/hooks/useI18n';
import type { SeriesStreamingAvailability } from '@/types/seriesAvailability';
import type { StreamingService } from '@/types/streamingService';
import { AvailabilityLanguageFields } from './AvailabilityLanguageFields';
import type { AvailabilityErrorTarget, AvailabilityFormValues } from './seriesAvailabilityUtils';

type SeriesAvailabilityFormFieldsProps = {
  baseId: string;
  entry: SeriesStreamingAvailability | null;
  services: StreamingService[];
  servicesLoading: boolean;
  draft: AvailabilityFormValues;
  saving: boolean;
  errorId?: string;
  errorTarget: AvailabilityErrorTarget;
  onPatchDraft: (patch: Partial<AvailabilityFormValues>) => void;
  onSubmit: (event: FormEvent) => void;
  onClose: () => void;
};

const EMPTY_SUBSCRIBED: string[] = [];

function DateRangeInputs({ baseId, draft, errorId, errorTarget, onPatchDraft }: Pick<SeriesAvailabilityFormFieldsProps, 'baseId' | 'draft' | 'errorId' | 'errorTarget' | 'onPatchDraft'>) {
  const { t } = useI18n();
  const datesInvalid = errorTarget === 'dates';
  const datesDescribedBy = datesInvalid ? errorId : undefined;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
        <label htmlFor={`${baseId}-from`} className="block space-y-1 text-xs font-medium text-ds-text">
          <span className="block">{t('availabilityFromLabel')}</span>
          <input id={`${baseId}-from`} type="date" value={draft.availableFrom} aria-invalid={datesInvalid} aria-describedby={datesDescribedBy} onChange={(e) => onPatchDraft({ availableFrom: e.target.value })} className="w-full rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
        </label>
        <label htmlFor={`${baseId}-to`} className="block space-y-1 text-xs font-medium text-ds-text">
          <span className="block">{t('availabilityToLabel')}</span>
          <input id={`${baseId}-to`} type="date" min={draft.availableFrom || undefined} value={draft.availableTo} aria-invalid={datesInvalid} aria-describedby={datesDescribedBy} onChange={(e) => onPatchDraft({ availableTo: e.target.value })} className="w-full rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
        </label>
      </div>
      <p className="text-xs text-ds-muted">{t('availabilityPeriodHint')}</p>
    </div>
  );
}

export function SeriesAvailabilityFormFields(props: SeriesAvailabilityFormFieldsProps) {
  const { t } = useI18n();
  const { baseId, entry, services, servicesLoading, draft, saving, errorId, errorTarget, onPatchDraft, onSubmit, onClose } = props;
  const serviceInvalid = errorTarget === 'service';
  const countryInvalid = errorTarget === 'country';
  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <label htmlFor={`${baseId}-service`} className="block space-y-1 text-xs font-medium text-ds-text">
        <span className="block">{t('availabilityServiceLabel')}</span>
        <StreamingServiceSelect id={`${baseId}-service`} value={draft.streamingServiceId} services={services} activeServiceIds={EMPTY_SUBSCRIBED} fallbackService={entry?.service} disabled={servicesLoading && services.length === 0} ariaInvalid={serviceInvalid} ariaDescribedBy={serviceInvalid ? errorId : undefined} onChange={(streamingServiceId) => onPatchDraft({ streamingServiceId })} />
      </label>
      <div>
        <label htmlFor={`${baseId}-country`} className="block space-y-1 text-xs font-medium text-ds-text">
          <span className="block">{t('availabilityCountryLabel')}</span>
          <input id={`${baseId}-country`} type="text" maxLength={2} value={draft.countryCode} aria-invalid={countryInvalid} aria-describedby={countryInvalid ? errorId : undefined} onChange={(e) => onPatchDraft({ countryCode: e.target.value.toUpperCase() })} className="block w-28 rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm uppercase text-ds-text focus:border-ds-accent focus:outline-none" />
        </label>
        <p className="mt-1 text-xs text-ds-muted">{t('availabilityCountryHint')}</p>
      </div>
      <DateRangeInputs baseId={baseId} draft={draft} errorId={errorId} errorTarget={errorTarget} onPatchDraft={onPatchDraft} />
      <AvailabilityLanguageFields
        baseId={baseId}
        dubbedLanguages={draft.dubbedLanguages}
        subtitleLanguages={draft.subtitleLanguages}
        subtitledOnly={draft.subtitledOnly}
        onChangeDubbed={(dubbedLanguages) => onPatchDraft({ dubbedLanguages })}
        onChangeSubtitles={(subtitleLanguages) => onPatchDraft({ subtitleLanguages })}
        onChangeSubtitledOnly={(subtitledOnly) => onPatchDraft({ subtitledOnly })}
      />
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" disabled={saving} onClick={onClose} className="rounded-control border border-ds-border px-4 py-2 text-sm font-medium text-ds-text hover:bg-white/10 disabled:opacity-50">{t('availabilityCancel')}</button>
        <button type="submit" disabled={saving} className="rounded-control bg-ds-accent px-4 py-2 text-sm font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50">{saving ? t('availabilitySaving') : t(entry ? 'availabilitySaveEdit' : 'availabilitySaveAdd')}</button>
      </div>
    </form>
  );
}
