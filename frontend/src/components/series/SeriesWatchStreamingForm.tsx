import type { FormEvent } from 'react';
import { StreamingServiceSelect } from '@/components/streaming/StreamingServiceSelect';
import { WatchStreamingDateFields } from '@/components/streaming/WatchStreamingDateFields';
import type { WatchStreamingFormDraft } from '@/components/streaming/watchStreamingUtils';
import { useI18n } from '@/hooks/useI18n';
import type { StreamingService } from '@/types/streamingService';
import type { SeriesWatchStreaming } from '@/types/watchStreaming';
import type { WatchStatus } from '@/types/watchlist';

type SeriesWatchStreamingFormProps = {
  baseId: string;
  entry: SeriesWatchStreaming | null;
  services: StreamingService[];
  activeServiceIds: string[];
  draft: WatchStreamingFormDraft;
  saving: boolean;
  errorId?: string;
  onPatchDraft: (patch: Partial<WatchStreamingFormDraft>) => void;
  onSubmit: (event: FormEvent) => void;
  onClose: () => void;
};

export function SeriesWatchStreamingForm(props: SeriesWatchStreamingFormProps) {
  const { t } = useI18n();
  const { baseId, entry, services, activeServiceIds, draft, saving, errorId, onPatchDraft, onSubmit, onClose } = props;
  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <label htmlFor={`${baseId}-service`} className="block space-y-1 text-xs font-medium text-ds-text">
        <span>{t('watchStreamingsServiceLabel')}</span>
        <StreamingServiceSelect id={`${baseId}-service`} value={draft.streamingServiceId} services={services} activeServiceIds={activeServiceIds} fallbackService={entry?.service} ariaDescribedBy={errorId} onChange={(streamingServiceId) => onPatchDraft({ streamingServiceId })} />
      </label>
      <label htmlFor={`${baseId}-status`} className="block space-y-1 text-xs font-medium text-ds-text">
        <span>{t('watchStreamingsStatusLabel')}</span>
        <select id={`${baseId}-status`} value={draft.watchStatus} onChange={(e) => onPatchDraft({ watchStatus: e.target.value as WatchStatus })} className="w-full rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none">
          <option value="want_to_watch">{t('statusWantToWatch')}</option>
          <option value="watching">{t('statusWatching')}</option>
          <option value="watched">{t('statusWatched')}</option>
        </select>
      </label>
      <WatchStreamingDateFields idPrefix={baseId} watchStatus={draft.watchStatus} startedAt={draft.startedAt} finishedAt={draft.finishedAt} errorId={errorId} onChange={onPatchDraft} />
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" disabled={saving} onClick={onClose} className="rounded-control border border-ds-border px-4 py-2 text-sm font-medium text-ds-text hover:bg-white/10 disabled:opacity-50">{t('watchStreamingsCancel')}</button>
        <button type="submit" disabled={saving} className="rounded-control bg-ds-accent px-4 py-2 text-sm font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50">{saving ? t('watchStreamingsSaving') : t(entry ? 'watchStreamingsSaveEdit' : 'watchStreamingsSaveAdd')}</button>
      </div>
    </form>
  );
}
