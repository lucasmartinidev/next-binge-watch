import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@/hooks/useI18n';
import { getSeriesRecommendations } from '@/services/seriesShareContextApi';
import type { SeriesRecommendationTrackingResponse } from '@/types/seriesShareContext';

export type UseSeriesRecommendationsOptions = {
  seriesId: number;
  enabled: boolean;
  syncVersion?: number;
};

export function useSeriesRecommendations(options: UseSeriesRecommendationsOptions) {
  const { seriesId, enabled, syncVersion = 0 } = options;
  const { locale } = useI18n();
  const [data, setData] = useState<SeriesRecommendationTrackingResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!enabled || !Number.isSafeInteger(seriesId) || seriesId <= 0) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    getSeriesRecommendations(seriesId, locale, controller.signal)
      .then((res) => setData(res))
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Error');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [seriesId, enabled, locale, version, syncVersion]);

  return { data, loading, error, reload };
}
