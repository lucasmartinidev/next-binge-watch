export const DEFAULT_USER_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type CacheHeaderStatus = 'HIT-USER' | 'HIT-CATALOG' | 'MISS' | 'STALE';

export type CachedResult<T> = {
  data: T;
  cacheStatus: CacheHeaderStatus;
};

export type SeriesPersonalStateChangeInput = {
  userId: string;
  seriesId: number;
  affectsBadges: boolean;
};

export type UserCacheInvalidator = {
  onSeriesPersonalStateChanged(input: SeriesPersonalStateChangeInput): Promise<void>;
  onPersonListMembershipChanged(userId: string, personId: number): Promise<void>;
  onUserListMetadataChanged(userId: string): Promise<void>;
  onUserSubscriptionsChanged(userId: string): Promise<void>;
  onSeriesAvailabilityChanged(seriesId: number): Promise<void>;
  onGlobalStreamingServiceChanged(): Promise<void>;
  onUserRoleChanged(userId: string): Promise<void>;
  onUserDeleted(userId: string, contributedSeriesIds: number[]): Promise<void>;
};
