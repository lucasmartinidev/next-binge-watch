import type { Locale } from '@/types/locale';
import type {
  CreateSeriesShareInput,
  CreateSeriesShareResult,
  SeriesShareInboxResponse,
  SeriesShareSummary,
} from '@/types/seriesShare';
import { apiRequest } from './apiClient';

export async function getSeriesShareSummary(locale: Locale, signal?: AbortSignal): Promise<SeriesShareSummary> {
  return apiRequest<SeriesShareSummary>('/api/series-shares/summary', { locale, signal });
}

export async function listSeriesShareInbox(locale: Locale, signal?: AbortSignal): Promise<SeriesShareInboxResponse> {
  return apiRequest<SeriesShareInboxResponse>('/api/series-shares/inbox', { locale, signal });
}

export async function createSeriesShares(input: CreateSeriesShareInput, locale: Locale): Promise<CreateSeriesShareResult> {
  return apiRequest<CreateSeriesShareResult>('/api/series-shares', { method: 'POST', locale, body: input });
}

export async function markSeriesShareRead(shareId: string, locale: Locale): Promise<void> {
  await apiRequest<void>(`/api/series-shares/${encodeURIComponent(shareId)}/read`, { method: 'POST', locale });
}

export async function markAllSeriesSharesRead(locale: Locale): Promise<{ updatedCount: number }> {
  return apiRequest<{ updatedCount: number }>('/api/series-shares/read-all', { method: 'POST', locale });
}

export async function dismissSeriesShare(shareId: string, locale: Locale): Promise<void> {
  await apiRequest<void>(`/api/series-shares/${encodeURIComponent(shareId)}`, { method: 'DELETE', locale });
}
