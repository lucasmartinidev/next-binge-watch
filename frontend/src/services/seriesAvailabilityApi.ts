import type { Locale } from '@/types/locale';
import type {
  CreateSeriesAvailabilityInput,
  SeriesStreamingAvailability,
  UpdateSeriesAvailabilityInput,
} from '@/types/seriesAvailability';
import { apiRequest } from './apiClient';

export async function listSeriesAvailability(
  seriesId: number,
  locale: Locale,
  options?: { country?: string; signal?: AbortSignal },
): Promise<SeriesStreamingAvailability[]> {
  const country = options?.country?.trim().toUpperCase();
  const path = country
    ? `/api/series/${seriesId}/streaming-availability?country=${encodeURIComponent(country)}`
    : `/api/series/${seriesId}/streaming-availability`;
  const response = await apiRequest<{ entries: SeriesStreamingAvailability[] }>(path, { locale, signal: options?.signal });
  return response.entries;
}

export async function createSeriesAvailability(
  seriesId: number,
  input: CreateSeriesAvailabilityInput,
  locale: Locale,
): Promise<SeriesStreamingAvailability> {
  const response = await apiRequest<{ entry: SeriesStreamingAvailability }>(
    `/api/series/${seriesId}/streaming-availability`,
    { method: 'POST', locale, body: input },
  );
  return response.entry;
}

export async function updateSeriesAvailability(
  target: { seriesId: number; entryId: string },
  patch: UpdateSeriesAvailabilityInput,
  locale: Locale,
): Promise<SeriesStreamingAvailability> {
  const response = await apiRequest<{ entry: SeriesStreamingAvailability }>(
    `/api/series/${target.seriesId}/streaming-availability/${encodeURIComponent(target.entryId)}`,
    { method: 'PATCH', locale, body: patch },
  );
  return response.entry;
}

export function deleteSeriesAvailability(seriesId: number, entryId: string, locale: Locale): Promise<void> {
  return apiRequest<void>(`/api/series/${seriesId}/streaming-availability/${encodeURIComponent(entryId)}`, {
    method: 'DELETE',
    locale,
  });
}
