import { ChevronDown, ChevronRight } from 'lucide-react';
import { useId } from 'react';
import { StreamingServiceSelect } from '@/components/streaming/StreamingServiceSelect';
import { WatchStreamingDateFields } from '@/components/streaming/WatchStreamingDateFields';
import { useI18n } from '@/hooks/useI18n';
import type { WatchStatus } from '@/types/watchlist';
import type { useListMembershipStreaming } from './useListMembershipStreaming';

type ListMembershipStreamingSectionProps = {
  streaming: ReturnType<typeof useListMembershipStreaming>;
};

function StreamingSectionFields({ streaming, baseId }: ListMembershipStreamingSectionProps & { baseId: string }) {
  const { t } = useI18n();
  const serviceId = `${baseId}-service`;
  const statusId = `${baseId}-status`;
  const errorId = streaming.errorKey ? `${baseId}-error` : undefined;
  return (
    <div className="mt-3 space-y-3 border-t border-white/10 pt-3">
      {streaming.catalogLoading ? <p className="text-xs text-[var(--ds-muted)]">{t('loading')}</p> : null}
      {!streaming.catalogLoading && streaming.services.length === 0 ? <p className="text-xs text-[var(--ds-muted)]">{t('watchStreamingsNoActiveServices')}</p> : null}
      <label htmlFor={serviceId} className="block space-y-1 text-xs font-medium text-white">
        <span>{t('watchStreamingsServiceLabel')}</span>
        <StreamingServiceSelect id={serviceId} value={streaming.draft.streamingServiceId} services={streaming.services} activeServiceIds={streaming.activeServiceIds} ariaInvalid={streaming.errorKey === 'watchStreamingsErrorServiceRequired'} ariaDescribedBy={errorId} onChange={(streamingServiceId) => streaming.updateDraft({ streamingServiceId })} />
      </label>
      <label htmlFor={statusId} className="block space-y-1 text-xs font-medium text-white">
        <span>{t('watchStreamingsStatusLabel')}</span>
        <select id={statusId} value={streaming.draft.watchStatus} onChange={(e) => streaming.updateDraft({ watchStatus: e.target.value as WatchStatus })} className="w-full rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none">
          <option value="want_to_watch">{t('statusWantToWatch')}</option>
          <option value="watching">{t('statusWatching')}</option>
          <option value="watched">{t('statusWatched')}</option>
        </select>
      </label>
      <WatchStreamingDateFields idPrefix={baseId} watchStatus={streaming.draft.watchStatus} startedAt={streaming.draft.startedAt} finishedAt={streaming.draft.finishedAt} errorId={errorId} onChange={streaming.updateDraft} />
      {streaming.errorKey ? <p id={errorId} role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-xs text-rose-300">{t(streaming.errorKey)}</p> : null}
    </div>
  );
}

export function ListMembershipStreamingSection({ streaming }: ListMembershipStreamingSectionProps) {
  const { t } = useI18n();
  const baseId = useId();
  return (
    <section className="rounded-xl border border-white/10 bg-white/5 p-3">
      <button type="button" aria-expanded={streaming.expanded} onClick={streaming.toggleExpanded} className="flex w-full items-center justify-between text-left text-xs font-semibold text-white hover:text-[var(--ds-accent)]">
        <span>{t('watchStreamingsModalToggle')}</span>
        {streaming.expanded ? <ChevronDown className="h-4 w-4" aria-hidden="true" /> : <ChevronRight className="h-4 w-4" aria-hidden="true" />}
      </button>
      {streaming.expanded ? <StreamingSectionFields streaming={streaming} baseId={baseId} /> : null}
    </section>
  );
}
