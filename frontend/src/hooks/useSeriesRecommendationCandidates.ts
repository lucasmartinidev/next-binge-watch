import { useEffect, useState } from 'react';
import { useI18n } from '@/hooks/useI18n';
import { getSeriesRecommendationCandidates } from '@/services/seriesShareContextApi';
import type { SeriesRecommendationCandidate } from '@/types/seriesShareContext';

export function useSeriesRecommendationCandidates(seriesId: number, enabled: boolean) {
  const { locale } = useI18n();
  const [candidates, setCandidates] = useState<SeriesRecommendationCandidate[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled || !Number.isSafeInteger(seriesId) || seriesId <= 0) {
      setCandidates([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    getSeriesRecommendationCandidates(seriesId, locale, controller.signal)
      .then((res) => setCandidates(res.candidates))
      .catch(() => {
        if (!controller.signal.aborted) setCandidates([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [seriesId, enabled, locale]);

  return { candidates, loading };
}
