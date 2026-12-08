import type { TranslationKey } from '@/i18n/en';
import { useI18n } from '@/hooks/useI18n';
import type { WatchStatus } from '@/types/watchlist';
import { getLocalTodayCalendarDate } from './watchStreamingUtils';

export type WatchStreamingDateFieldsProps = {
  idPrefix: string;
  watchStatus: WatchStatus;
  startedAt: string;
  finishedAt: string;
  errorId?: string;
  onChange: (patch: { startedAt?: string; finishedAt?: string }) => void;
};

function getStatusHintKey(watchStatus: WatchStatus): TranslationKey {
  if (watchStatus === 'want_to_watch') return 'watchStreamingsWantToWatchHint';
  if (watchStatus === 'watching') return 'watchStreamingsWatchingHint';
  return 'watchStreamingsWatchedHint';
}

export function WatchStreamingDateFields(props: WatchStreamingDateFieldsProps) {
  const { t } = useI18n();
  const { idPrefix, watchStatus, startedAt, finishedAt, errorId, onChange } = props;
  const today = getLocalTodayCalendarDate();
  const isPlanned = watchStatus === 'want_to_watch';
  const startId = `${idPrefix}-started-at`;
  const finishId = `${idPrefix}-finished-at`;
  const startLabel = isPlanned ? t('watchStreamingsPlannedStartLabel') : t('watchStreamingsStartDateLabel');
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label htmlFor={startId} className="block space-y-1 text-xs font-medium text-ds-text">
          <span>{startLabel}</span>
          <input id={startId} type="date" value={startedAt} required={!isPlanned} max={isPlanned ? undefined : today} aria-describedby={errorId} onChange={(e) => onChange({ startedAt: e.target.value })} className="w-full rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
        </label>
        {watchStatus === 'watched' ? (
          <label htmlFor={finishId} className="block space-y-1 text-xs font-medium text-ds-text">
            <span>{t('watchStreamingsFinishDateLabel')}</span>
            <input id={finishId} type="date" value={finishedAt} required min={startedAt || undefined} max={today} aria-describedby={errorId} onChange={(e) => onChange({ finishedAt: e.target.value })} className="w-full rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
          </label>
        ) : null}
      </div>
      <p className="text-xs text-ds-muted">{t(getStatusHintKey(watchStatus))}</p>
    </div>
  );
}
