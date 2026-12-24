import { Link } from 'react-router-dom';
import { useI18n } from '@/hooks/useI18n';
import type { ReceivedSeriesRecommendationSummary } from '@/types/seriesShareContext';
import { formatFriendName } from './recommendationFormat';

type Props = {
  items: ReceivedSeriesRecommendationSummary[];
};

export function ReceivedRecommendationsNotice({ items }: Props) {
  const { t } = useI18n();
  if (items.length === 0) return null;
  return (
    <div className="rounded-control border border-cyan-400/30 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-100">
      <p className="text-xs font-semibold uppercase tracking-wide text-cyan-300">{t('seriesRecsReceivedHeading')}</p>
      <ul className="mt-1.5 space-y-1">
        {items.map((item) => (
          <li key={item.shareId} className="flex flex-wrap items-baseline gap-x-2 text-xs">
            <Link to={`/u/${item.sender.username}`} className="font-semibold text-white underline-offset-2 hover:underline">
              {formatFriendName(item.sender.displayName, item.sender.username)}
            </Link>
            {item.note ? <span className="text-cyan-100/90">“{item.note}”</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
