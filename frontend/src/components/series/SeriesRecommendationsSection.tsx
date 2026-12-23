import { Send } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { useSeriesRecommendations } from '@/hooks/useSeriesRecommendations';
import type { SentSeriesRecommendationItem } from '@/types/seriesShareContext';
import { ReceivedRecommendationsNotice } from './ReceivedRecommendationsNotice';
import { SentRecommendationRow } from './SentRecommendationRow';

type Props = {
  seriesId: number;
  isAuthenticated: boolean;
  syncVersion?: number;
  onOpenShare: () => void;
  onResendFriend: (item: SentSeriesRecommendationItem) => void;
};

export function SeriesRecommendationsSection({
  seriesId,
  isAuthenticated,
  syncVersion = 0,
  onOpenShare,
  onResendFriend,
}: Props) {
  const { t } = useI18n();
  const { data, loading, error } = useSeriesRecommendations({ seriesId, enabled: isAuthenticated, syncVersion });
  if (!isAuthenticated) return null;
  const sent = data?.sent ?? [];
  const received = data?.received ?? [];
  return (
    <section aria-labelledby="series-recs-heading" className="glass-panel space-y-4 rounded-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="series-recs-heading" className="text-lg font-semibold text-white">{t('seriesRecsHeading')}</h2>
        <button
          type="button"
          onClick={onOpenShare}
          className="inline-flex items-center gap-2 rounded-control bg-cyan-500/20 px-3.5 py-2 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-400/40 transition hover:bg-cyan-500/30 focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          {t('seriesRecsRecommendCta')}
        </button>
      </div>
      <ReceivedRecommendationsNotice items={received} />
      {loading ? <p role="status" className="text-xs text-slate-400">{t('loading')}</p> : null}
      {error ? <p role="alert" className="text-xs text-rose-300">{t('seriesRecsLoadError')}</p> : null}
      {!loading && !error && sent.length === 0 ? (
        <div className="rounded-control border border-dashed border-white/15 p-4 text-center">
          <p className="text-sm font-medium text-slate-200">{t('seriesRecsEmptyTitle')}</p>
          <p className="mt-1 text-xs text-slate-400">{t('seriesRecsEmptyBody')}</p>
        </div>
      ) : null}
      {sent.length > 0 ? (
        <ul className="space-y-3">
          {sent.map((item) => <SentRecommendationRow key={item.shareId} item={item} onResend={onResendFriend} />)}
        </ul>
      ) : null}
    </section>
  );
}
