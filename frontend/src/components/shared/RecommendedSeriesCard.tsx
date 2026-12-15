import { Check, Eye, Plus, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HudPanel } from '@/components/ds/HudPanel';
import { ProfileAvatar } from '@/components/profile/ProfileAvatar';
import { useI18n } from '@/hooks/useI18n';
import type { SeriesShareInboxItem } from '@/types/seriesShare';

type CardProps = {
  item: SeriesShareInboxItem;
  busy: boolean;
  onAddWatchlist: (item: SeriesShareInboxItem) => void;
  onMarkRead: (shareId: string) => void;
  onDismiss: (shareId: string) => void;
};

function CardActions({ item, busy, onAddWatchlist, onMarkRead, onDismiss }: CardProps) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {item.viewerInWatchlist ? (
        <span className="inline-flex items-center gap-1 rounded-control border border-emerald-400/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200"><Check className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('seriesInboxInWatchlist')}</span></span>
      ) : (
        <button type="button" disabled={busy} onClick={() => onAddWatchlist(item)} className="inline-flex items-center gap-1 rounded-control bg-ds-accent px-3 py-1.5 text-xs font-semibold text-ds-ink hover:opacity-90 disabled:opacity-50"><Plus className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('seriesInboxAddToWatchlist')}</span></button>
      )}
      {!item.isRead ? <button type="button" disabled={busy} onClick={() => onMarkRead(item.id)} className="inline-flex items-center gap-1 rounded-control border border-ds-border px-2.5 py-1.5 text-xs font-semibold text-ds-text hover:bg-ds-elevated disabled:opacity-50"><Eye className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('seriesInboxMarkRead')}</span></button> : null}
      <button type="button" disabled={busy} onClick={() => onDismiss(item.id)} className="inline-flex items-center gap-1 rounded-control border border-rose-500/40 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 disabled:opacity-50"><X className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('seriesInboxDismiss')}</span></button>
    </div>
  );
}

export function RecommendedSeriesCard(props: CardProps) {
  const { t } = useI18n();
  const { item } = props;
  const title = item.series.localizedName ?? item.series.name;
  return (
    <HudPanel as="article" className={`flex flex-col justify-between gap-3 border p-4 ${!item.isRead ? 'border-ds-accent/60 bg-ds-accent/5' : 'border-ds-border'}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          {item.series.imageUrl ? <img src={item.series.imageUrl} alt={title} className="h-24 w-16 shrink-0 rounded-control object-cover" /> : <div className="h-24 w-16 shrink-0 rounded-control border border-ds-border bg-ds-elevated" />}
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Link to={`/series/${item.series.id}`} className="truncate font-display text-base font-bold text-ds-text hover:text-ds-accent">{title}</Link>
              {!item.isRead ? <span className="rounded-full bg-ds-accent-2 px-2 py-0.5 text-[10px] font-bold uppercase text-ds-text">{t('seriesInboxNewBadge')}</span> : null}
            </div>
            {item.series.genres.length > 0 ? <p className="truncate text-xs text-ds-muted">{item.series.genres.slice(0, 3).join(' · ')}{item.series.rating ? ` · ★ ${item.series.rating}` : ''}</p> : null}
            <Link to={`/u/${encodeURIComponent(item.sender.username)}`} className="inline-flex items-center gap-2 text-xs text-ds-muted hover:text-ds-accent">
              <ProfileAvatar displayName={item.sender.displayName} username={item.sender.username} avatarColor={item.sender.avatarColor} size="sm" />
              <span>{t('seriesInboxRecommendedBy').replace('{username}', item.sender.username)}</span>
            </Link>
            {item.note ? <blockquote className="rounded-control border-l-2 border-ds-accent/60 bg-ds-elevated/60 px-3 py-1.5 text-xs text-ds-text">{item.note}</blockquote> : null}
          </div>
        </div>
        <CardActions item={item} busy={props.busy} onAddWatchlist={props.onAddWatchlist} onMarkRead={props.onMarkRead} onDismiss={props.onDismiss} />
      </div>
    </HudPanel>
  );
}
