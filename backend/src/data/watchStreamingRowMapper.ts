import type { SeriesWatchStreaming } from '../types/watchStreaming';
import type { WatchStatus } from '../types/watchlist';
import { toIsoTimestamp } from './watchlistRowMapper';

export function mapWatchStreamingRow(row: Record<string, unknown>): SeriesWatchStreaming {
  return {
    id: String(row.id),
    seriesId: Number(row.series_id),
    streamingServiceId: String(row.streaming_service_id),
    service: {
      id: String(row.streaming_service_id),
      name: String(row.service_name),
      websiteUrl: String(row.service_website_url),
      logoUrl: row.service_logo_url === null ? null : String(row.service_logo_url),
      isActive: Boolean(row.service_is_active),
    },
    isSubscribed: Boolean(row.is_subscribed),
    watchStatus: String(row.watch_status) as WatchStatus,
    startedAt: row.started_at === null ? null : String(row.started_at),
    finishedAt: row.finished_at === null ? null : String(row.finished_at),
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}
