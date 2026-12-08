import { Pencil, Trash2 } from 'lucide-react';
import { StreamingServiceLogo } from '@/components/streaming/StreamingServiceLogo';
import { useI18n } from '@/hooks/useI18n';
import type { TranslationKey } from '@/i18n/en';
import type { SeriesWatchStreaming } from '@/types/watchStreaming';
import type { WatchStatus } from '@/types/watchlist';

type SeriesWatchStreamingRowProps = {
  entry: SeriesWatchStreaming;
  busy: boolean;
  onEdit: (entry: SeriesWatchStreaming) => void;
  onDelete: (entry: SeriesWatchStreaming) => void;
};

function getWatchStatusKey(status: WatchStatus): TranslationKey {
  if (status === 'want_to_watch') return 'statusWantToWatch';
  if (status === 'watching') return 'statusWatching';
  return 'statusWatched';
}

export function SeriesWatchStreamingRow({ entry, busy, onEdit, onDelete }: SeriesWatchStreamingRowProps) {
  const { t } = useI18n();
  const statusLabel = t(getWatchStatusKey(entry.watchStatus));
  const dates = [
    entry.startedAt ? `${t('watchStreamingsStartedPrefix')}: ${entry.startedAt}` : null,
    entry.finishedAt ? `${t('watchStreamingsFinishedPrefix')}: ${entry.finishedAt}` : null,
  ].filter(Boolean).join(' · ');
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-ds-border bg-ds-elevated/70 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <StreamingServiceLogo name={entry.service.name} logoUrl={entry.service.logoUrl} size="sm" />
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-ds-text">{entry.service.name}</span>
            <span className="rounded-chip border border-ds-accent/35 bg-ds-accent/10 px-2 py-0.5 text-[11px] font-medium text-ds-accent">{statusLabel}</span>
            {entry.isSubscribed ? <span className="rounded-chip border border-emerald-400/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">{t('watchStreamingsSubscribedBadge')}</span> : null}
            {!entry.service.isActive ? <span className="rounded-chip border border-amber-400/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-200">{t('watchStreamingsCatalogInactiveBadge')}</span> : null}
          </div>
          {dates ? <p className="text-xs text-ds-muted">{dates}</p> : null}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" disabled={busy} onClick={() => onEdit(entry)} aria-label={`${t('watchStreamingsEditAction')} ${entry.service.name}`} className="inline-flex items-center gap-1 rounded-control border border-ds-border px-2.5 py-1.5 text-xs font-medium text-ds-text hover:bg-white/10 disabled:opacity-50"><Pencil className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('watchStreamingsEditAction')}</span></button>
        <button type="button" disabled={busy} onClick={() => onDelete(entry)} aria-label={`${t('watchStreamingsDeleteAction')} ${entry.service.name}`} className="inline-flex items-center gap-1 rounded-control border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('watchStreamingsDeleteAction')}</span></button>
      </div>
    </li>
  );
}
