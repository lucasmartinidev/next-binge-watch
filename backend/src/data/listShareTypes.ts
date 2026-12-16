import type { ListVisibility } from '../types/list';
import type { Locale } from '../types/locale';
import type { ListSharingConfig, ProfileVisibleListItem, SharedPersonListItem, SharedWithMeListItem } from '../types/sharedList';
import type { WatchStatus } from '../types/watchlist';

export type StoredSharedSeriesRow = {
  seriesId: number;
  name: string;
  localizedName: string | null;
  imageUrl: string | null;
  genres: string[];
  rating: number | null;
  tvmazeUrl: string;
  ownerStatus: WatchStatus;
  ownerWatchedEpisodes: number;
  viewerStatus: WatchStatus | null;
};

export type StoredAuthorizedList = {
  id: string;
  isSystem: boolean;
  systemKey: string | null;
  entityType: 'series' | 'person';
  row: Record<string, unknown>;
};

export type UpdateSharingParams = {
  ownerUserId: string;
  listId: string;
  visibility: ListVisibility;
  recipientUserIds: string[];
};

export type ProfileAccessParams = {
  ownerUserId: string;
  viewerUserId: string;
  isOwner: boolean;
  isFriend: boolean;
  locale: Locale;
};

export type FindAuthorizedListParams = {
  ownerUserId: string;
  viewerUserId: string;
  isOwner: boolean;
  isFriend: boolean;
  listId: string;
};

export type ListShareStore = {
  getSharingConfig(ownerUserId: string, listId: string): Promise<ListSharingConfig | null>;
  updateSharingTransactional(params: UpdateSharingParams): Promise<ListSharingConfig | null>;
  listAuthorizedForProfile(params: ProfileAccessParams): Promise<ProfileVisibleListItem[]>;
  findAuthorizedList(params: FindAuthorizedListParams): Promise<StoredAuthorizedList | null>;
  listDirectlySharedWithUser(viewerUserId: string, locale: Locale): Promise<SharedWithMeListItem[]>;
  leaveDirectShare(viewerUserId: string, listId: string): Promise<boolean>;
  loadSharedSeriesRows(ownerUserId: string, list: StoredAuthorizedList, viewerUserId: string): Promise<StoredSharedSeriesRow[]>;
  loadSharedPeopleRows(ownerUserId: string, listId: string, viewerUserId: string): Promise<SharedPersonListItem[]>;
};
