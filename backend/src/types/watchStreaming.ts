import type { SubscriptionServiceSummary } from './subscription';
import type { WatchStatus } from './watchlist';

export type SeriesWatchStreaming = {
  id: string;
  seriesId: number;
  streamingServiceId: string;
  service: SubscriptionServiceSummary;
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

export type CreateStoredWatchStreamingInput = {
  id: string;
  userId: string;
  seriesId: number;
  streamingServiceId: string;
  watchStatus: WatchStatus;
  startedAt: string | null;
  finishedAt: string | null;
};

export type UpdateStoredWatchStreamingInput = {
  userId: string;
  seriesId: number;
  entryId: string;
  streamingServiceId: string;
  watchStatus: WatchStatus;
  startedAt: string | null;
  finishedAt: string | null;
};

export type WatchStreamingListResponse = {
  entries: SeriesWatchStreaming[];
};

export type WatchStreamingResponse = {
  entry: SeriesWatchStreaming;
};
