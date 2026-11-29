import { ListChecks, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MediaImage } from '@/components/common/MediaImage';
import { HudPanel } from '@/components/ds/HudPanel';
import { NeonButton } from '@/components/ds/NeonButton';
import { ListMembershipBadges } from '@/components/lists/ListMembershipBadges';
import { useI18n } from '@/hooks/useI18n';
import type { CollaborationContributor, CollaborationSeriesItem } from '@/types/collaboration';

export type CollaborationResultCardProps = {
  item: CollaborationSeriesItem;
  onManageLists: (item: CollaborationSeriesItem) => void;
};

function ContributorCreditsRow({ contributor }: { contributor: CollaborationContributor }) {
  const { t } = useI18n();
  const formatted = contributor.credits
    .map((c) => {
      const kind = c.creditType === 'cast' ? t('collaborationsCreditCast') : t('collaborationsCreditCrew');
      return c.role ? `${kind}: ${c.role}` : kind;
    })
    .join(' · ');
  return (
    <li className="text-xs text-ds-muted">
      <span className="font-semibold text-ds-text">{contributor.personName}</span>
      {formatted ? <span> — {formatted}</span> : null}
    </li>
  );
}

function SeriesCardHeader({ item }: { item: CollaborationSeriesItem }) {
  const { t } = useI18n();
  const matchBadge = t('collaborationsMatchBadge').replace('{count}', String(item.matchCount)).replace('{total}', String(item.totalSelected));
  const matchStyle = item.isFullMatch ? 'border-ds-accent/60 bg-ds-accent/15 text-ds-accent' : 'border-white/20 bg-white/5 text-ds-muted';
  return (
    <div className="flex gap-4">
      <Link to={`/series/${item.seriesId}`} className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
        <MediaImage src={item.imageUrl} alt={item.seriesName} variant="series" className="h-32 w-24 shrink-0" />
      </Link>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <Link to={`/series/${item.seriesId}`} className="font-display text-lg font-bold text-ds-text hover:text-ds-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
            {item.seriesName}
          </Link>
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${matchStyle}`}>{matchBadge}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-ds-muted">
          {item.premieredYear ? <span>{item.premieredYear}</span> : null}
          {item.rating !== null ? <span className="inline-flex items-center gap-1 text-amber-300"><Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />{item.rating.toFixed(1)}</span> : null}
        </div>
        <ListMembershipBadges lists={item.lists} />
      </div>
    </div>
  );
}

export function CollaborationResultCard({ item, onManageLists }: CollaborationResultCardProps) {
  const { t } = useI18n();
  return (
    <HudPanel as="article" className="flex flex-col gap-4 p-4">
      <SeriesCardHeader item={item} />
      <ul className="space-y-1 border-t border-ds-border/50 pt-3">
        {item.contributors.map((contributor) => (
          <ContributorCreditsRow key={contributor.personId} contributor={contributor} />
        ))}
      </ul>
      <div className="mt-auto flex justify-end pt-1">
        <NeonButton variant="secondary" type="button" onClick={() => onManageLists(item)}>
          <ListChecks className="h-4 w-4" aria-hidden="true" />
          <span>{t('collaborationsManageLists')}</span>
        </NeonButton>
      </div>
    </HudPanel>
  );
}
