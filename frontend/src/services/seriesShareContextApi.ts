import type { Locale } from '@/types/locale';
import type {
  SeriesRecommendationCandidatesResponse,
  SeriesRecommendationTrackingResponse,
} from '@/types/seriesShareContext';
import { apiRequest } from './apiClient';

export async function getSeriesRecommendations(
  seriesId: number,
  locale: Locale,
  signal?: AbortSignal,
): Promise<SeriesRecommendationTrackingResponse> {
  return apiRequest<SeriesRecommendationTrackingResponse>(
    `/api/series-shares/series/${seriesId}`,
    { locale, signal },
  );
}

export async function getSeriesRecommendationCandidates(
  seriesId: number,
  locale: Locale,
  signal?: AbortSignal,
): Promise<SeriesRecommendationCandidatesResponse> {
  return apiRequest<SeriesRecommendationCandidatesResponse>(
    `/api/series-shares/series/${seriesId}/candidates`,
    { locale, signal },
  );
}
