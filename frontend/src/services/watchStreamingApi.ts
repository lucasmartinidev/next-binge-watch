import type { Locale } from '@/types/locale';
import type {
  CreateWatchStreamingInput,
  SeriesWatchStreaming,
  UpdateWatchStreamingInput,
} from '@/types/watchStreaming';
import { apiRequest } from './apiClient';

export async function listSeriesWatchStreamings(
  seriesId: number,
  locale: Locale,
  signal?: AbortSignal,
): Promise<SeriesWatchStreaming[]> {
  const response = await apiRequest<{ entries: SeriesWatchStreaming[] }>(
    `/api/series/${seriesId}/watch-streamings`,
    { locale, signal },
  );
  return response.entries;
}

export async function createSeriesWatchStreaming(
  seriesId: number,
  input: CreateWatchStreamingInput,
  locale: Locale,
): Promise<SeriesWatchStreaming> {
  const response = await apiRequest<{ entry: SeriesWatchStreaming }>(
    `/api/series/${seriesId}/watch-streamings`,
    { method: 'POST', locale, body: input },
  );
  return response.entry;
}

export async function updateSeriesWatchStreaming(
  target: { seriesId: number; entryId: string },
  patch: UpdateWatchStreamingInput,
  locale: Locale,
): Promise<SeriesWatchStreaming> {
  const response = await apiRequest<{ entry: SeriesWatchStreaming }>(
    `/api/series/${target.seriesId}/watch-streamings/${encodeURIComponent(target.entryId)}`,
    { method: 'PATCH', locale, body: patch },
  );
  return response.entry;
}

export function deleteSeriesWatchStreaming(seriesId: number, entryId: string, locale: Locale): Promise<void> {
  return apiRequest<void>(`/api/series/${seriesId}/watch-streamings/${encodeURIComponent(entryId)}`, {
    method: 'DELETE',
    locale,
  });
}
