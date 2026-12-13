import { Check, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HudPanel } from '@/components/ds/HudPanel';
import { useI18n } from '@/hooks/useI18n';
import type { SharedSeriesListItem } from '@/types/sharedList';
import type { WatchStatus } from '@/types/watchlist';

const STATUS_LABEL_KEYS: Record<WatchStatus, 'statusWantToWatch' | 'statusWatching' | 'statusWatched'> = {
  want_to_watch: 'statusWantToWatch',
  watching: 'statusWatching',
  watched: 'statusWatched',
};

function OwnerProgressPills({ ownerUsername, item }: { ownerUsername: string; item: SharedSeriesListItem }) {
  const { t } = useI18n();
  const progress = item.ownerTotalEpisodes !== null
    ? t('sharedDetailOwnerProgress').replace('{watched}', String(item.ownerWatchedEpisodes)).replace('{total}', String(item.ownerTotalEpisodes))
    : t('sharedDetailOwnerWatchedOnly').replace('{watched}', String(item.ownerWatchedEpisodes));
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="rounded-full border border-ds-accent/40 bg-ds-accent/10 px-2.5 py-0.5 font-semibold text-ds-accent">
        {t('sharedDetailOwnerStatus').replace('{username}', ownerUsername)}: {t(STATUS_LABEL_KEYS[item.ownerStatus])}
      </span>
      <span className="rounded-full border border-ds-border bg-ds-elevated px-2.5 py-0.5 font-mono text-ds-muted">
        {progress}{item.ownerProgressPercent !== null ? ` (${item.ownerProgressPercent}%)` : ''}
      </span>
    </div>
  );
}

export function SharedSeriesCard({ item, ownerUsername, adding, onQuickAdd }: { item: SharedSeriesListItem; ownerUsername: string; adding: boolean; onQuickAdd: (seriesId: number) => void }) {
  const { t } = useI18n();
  const title = item.localizedName ?? item.name;
  return (
    <HudPanel as="article" className="flex flex-col justify-between gap-3 border border-ds-border p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-start gap-3">
        {item.imageUrl ? <img src={item.imageUrl} alt={title} className="h-20 w-14 shrink-0 rounded-control object-cover" /> : <div className="h-20 w-14 shrink-0 rounded-control border border-ds-border bg-ds-elevated" />}
        <div className="min-w-0 space-y-1.5">
          <Link to={`/series/${item.seriesId}`} className="block truncate font-display text-base font-bold text-ds-text hover:text-ds-accent">{title}</Link>
          {item.genres.length > 0 ? <p className="truncate text-xs text-ds-muted">{item.genres.slice(0, 3).join(' · ')}</p> : null}
          <OwnerProgressPills ownerUsername={ownerUsername} item={item} />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {item.viewerInWatchlist ? (
          <span className="inline-flex items-center gap-1 rounded-control border border-emerald-400/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200"><Check className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('sharedDetailQuickAdded')}</span></span>
        ) : (
          <button type="button" disabled={adding} onClick={() => onQuickAdd(item.seriesId)} className="inline-flex items-center gap-1 rounded-control bg-ds-accent px-3 py-1.5 text-xs font-semibold text-ds-ink hover:opacity-90 disabled:opacity-50"><Plus className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('sharedDetailQuickAdd')}</span></button>
        )}
        <Link to={`/series/${item.seriesId}`} className="rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-text hover:bg-ds-elevated">{t('sharedDetailViewSeries')}</Link>
      </div>
    </HudPanel>
  );
}
