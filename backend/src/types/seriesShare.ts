import type { FriendUserPreview } from './friendship';
import type { WatchStatus } from './watchlist';

export type CreateSeriesShareInput = {
  seriesId: number;
  recipientUserIds: string[];
  note?: string | null;
};

export type SeriesShareSnapshot = {
  id: number;
  name: string;
  localizedName: string | null;
  imageUrl: string | null;
  genres: string[];
  rating: number | null;
  tvmazeUrl: string;
};

export type SeriesShareInboxItem = {
  id: string;
  series: SeriesShareSnapshot;
  sender: FriendUserPreview;
  note: string | null;
  isRead: boolean;
  sharedAt: string;
  viewerInWatchlist: boolean;
  viewerStatus: WatchStatus | null;
};

export type SeriesShareSummary = {
  unreadCount: number;
};

export type SeriesShareInboxResponse = {
  items: SeriesShareInboxItem[];
  unreadCount: number;
};

export type CreateSeriesShareResult = {
  deliveredCount: number;
};
