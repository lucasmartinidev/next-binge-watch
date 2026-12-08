import type { SubscriptionServiceSummary } from './subscription';
import type { WatchStatus } from './watchlist';

export type WatchStreamingServiceSummary = SubscriptionServiceSummary;

export type SeriesWatchStreaming = {
  id: string;
  seriesId: number;
  streamingServiceId: string;
  service: WatchStreamingServiceSummary;
  isSubscribed: boolean;
  watchStatus: WatchStatus;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateWatchStreamingInput = {
  streamingServiceId: string;
  watchStatus: WatchStatus;
  startedAt?: string | null;
  finishedAt?: string | null;
};

export type UpdateWatchStreamingInput = {
  streamingServiceId?: string;
  watchStatus?: WatchStatus;
  startedAt?: string | null;
  finishedAt?: string | null;
};

export type WatchStreamingFilter = 'all' | 'subscribed' | 'unlinked' | `service:${string}`;
