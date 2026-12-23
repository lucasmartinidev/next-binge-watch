import { Link } from 'react-router-dom';
import { Lock, RefreshCw } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import type { SentSeriesRecommendationItem } from '@/types/seriesShareContext';
import { formatFriendName, formatShortDate, getProgressSummaryText } from './recommendationFormat';

type Props = {
  item: SentSeriesRecommendationItem;
  onResend: (item: SentSeriesRecommendationItem) => void;
};

function SentProgressBar({ item, name }: { item: SentSeriesRecommendationItem; name: string }) {
  const { t } = useI18n();
  if (item.progressHidden) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs text-slate-300">
        <Lock className="h-3 w-3" aria-hidden="true" />
        {t('seriesRecsPrivateProgress')}
      </span>
    );
  }
  const percent = item.progressPercent ?? 0;
  return (
    <div className="mt-2 space-y-1.5">
      <p className="text-xs font-medium text-slate-200">{getProgressSummaryText(item, t)}</p>
      <div
        role="progressbar"
        aria-label={t('seriesRecsProgressAria').replace('{name}', name).replace('{percent}', String(percent))}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-white/10"
      >
        <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function SentRecommendationRow({ item, onResend }: Props) {
  const { locale, t } = useI18n();
  const displayName = formatFriendName(item.recipient.displayName, item.recipient.username);
  return (
    <li className="rounded-control border border-white/10 bg-slate-900/50 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <Link to={`/u/${item.recipient.username}`} className="text-sm font-semibold text-white hover:text-cyan-300">
              {displayName}
            </Link>
            <span className="text-xs text-slate-400">@{item.recipient.username}</span>
            <span className="text-xs text-slate-500">· {t('seriesRecsSentOn').replace('{date}', formatShortDate(item.sharedAt, locale))}</span>
          </div>
          {item.note ? <p className="mt-1 text-xs italic text-slate-300">“{item.note}”</p> : null}
          <SentProgressBar item={item} name={displayName} />
        </div>
        <button
          type="button"
          onClick={() => onResend(item)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-control border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          {t('seriesRecsResendNote')}
        </button>
      </div>
    </li>
  );
}
