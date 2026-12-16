import type { FriendUserPreview } from './friendship';
import type { ListColorId, ListEntityType, ListIconId, ListVisibility } from './list';
import type { WatchStatus } from './watchlist';

export type SharedListRecipient = FriendUserPreview;

export type ListSharingConfig = {
  listId: string;
  visibility: ListVisibility;
  recipients: SharedListRecipient[];
};

export type UpdateListSharingInput = {
  visibility: ListVisibility;
  recipientUserIds?: string[];
};

export type ProfileVisibleListItem = {
  id: string;
  isSystem: boolean;
  systemKey: WatchStatus | null;
  entityType: ListEntityType;
  name: string;
  description: string | null;
  icon: ListIconId;
  color: ListColorId;
  tags: string[];
  itemCount: number;
  visibility?: ListVisibility;
  sharedWithCount?: number;
  updatedAt: string;
};

export type SharedWithMeListItem = {
  listId: string;
  isSystem: boolean;
  systemKey: WatchStatus | null;
  entityType: ListEntityType;
  name: string;
  description: string | null;
  icon: ListIconId;
  color: ListColorId;
  itemCount: number;
  sharedAt: string;
  owner: FriendUserPreview;
};

export type SharedSeriesListItem = {
  seriesId: number;
  name: string;
  localizedName: string | null;
  imageUrl: string | null;
  genres: string[];
  rating: number | null;
  tvmazeUrl: string;
  ownerStatus: WatchStatus;
  ownerWatchedEpisodes: number;
  ownerTotalEpisodes: number | null;
  ownerProgressPercent: number | null;
  viewerInWatchlist: boolean;
  viewerStatus: WatchStatus | null;
};

export type SharedPersonListItem = {
  personId: number;
  name: string;
  imageUrl: string | null;
  country: string | null;
  tvmazeUrl: string;
  viewerInCustomLists: boolean;
};

export type SharedListSummaryHeader = {
  id: string;
  isSystem: boolean;
  systemKey: WatchStatus | null;
  entityType: ListEntityType;
  name: string;
  description: string | null;
  icon: ListIconId;
  color: ListColorId;
  tags: string[];
  itemCount: number;
  updatedAt: string;
};

export type SharedListDetailResponse =
  | { list: SharedListSummaryHeader & { entityType: 'series' }; owner: FriendUserPreview; isOwner: boolean; items: SharedSeriesListItem[] }
  | { list: SharedListSummaryHeader & { entityType: 'person' }; owner: FriendUserPreview; isOwner: boolean; items: SharedPersonListItem[] };
