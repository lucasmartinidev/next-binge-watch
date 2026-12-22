import type {
  ProfileSubscriptionItem,
  StoredUserProfilePatch,
  StoredUserProfileRecord,
  UserProfileStats,
} from '../types/userProfile';
import type { DatabaseClient } from './database';
import {
  FIND_PROFILE_BY_LOWER_USERNAME_SQL,
  FIND_PROFILE_BY_USER_ID_SQL,
  GET_WATCHING_STATS_SQL,
  LIST_ACTIVE_PROFILE_SUBSCRIPTIONS_SQL,
  UPDATE_PROFILE_SQL,
} from './userProfileQueries';
import {
  mapProfileSubscriptionRow,
  mapUserProfileRow,
  mapWatchingStatsRow,
} from './userProfileRowMapper';

export type UserProfileStore = {
  findByUserId(userId: string): Promise<StoredUserProfileRecord | null>;
  findByLowerUsername(lowerUsername: string): Promise<StoredUserProfileRecord | null>;
  updateForUser(userId: string, patch: StoredUserProfilePatch): Promise<StoredUserProfileRecord | null>;
  getWatchingStats(userId: string): Promise<UserProfileStats>;
  listActiveSubscriptions(userId: string): Promise<ProfileSubscriptionItem[]>;
};

export class UserProfileRepository implements UserProfileStore {
  constructor(private readonly db: DatabaseClient) {}

  async findByUserId(userId: string): Promise<StoredUserProfileRecord | null> {
    const res = await this.db.query(FIND_PROFILE_BY_USER_ID_SQL, [userId]);
    return res.rows[0] ? mapUserProfileRow(res.rows[0] as Record<string, unknown>) : null;
  }

  async findByLowerUsername(lowerUsername: string): Promise<StoredUserProfileRecord | null> {
    const res = await this.db.query(FIND_PROFILE_BY_LOWER_USERNAME_SQL, [lowerUsername]);
    return res.rows[0] ? mapUserProfileRow(res.rows[0] as Record<string, unknown>) : null;
  }

  async updateForUser(userId: string, patch: StoredUserProfilePatch): Promise<StoredUserProfileRecord | null> {
    const existing = await this.findByUserId(userId);
    if (!existing) return null;
    const nextVis = { ...existing.visibility, ...patch.visibility };
    await this.db.query(UPDATE_PROFILE_SQL, [
      patch.displayName === undefined ? existing.displayName : patch.displayName,
      patch.bio === undefined ? existing.bio : patch.bio,
      patch.avatarColor ?? existing.avatarColor,
      patch.country === undefined ? existing.country : patch.country,
      patch.audioPreference === undefined ? existing.audioPreference : patch.audioPreference,
      patch.preferredAudioLanguage === undefined ? existing.preferredAudioLanguage : patch.preferredAudioLanguage,
      nextVis.displayName,
      nextVis.avatar,
      nextVis.bio,
      nextVis.country,
      nextVis.memberSince,
      nextVis.stats,
      nextVis.subscriptions,
      nextVis.audioPreference,
      nextVis.watchingProgress,
      new Date().toISOString(),
      userId,
    ]);
    return this.findByUserId(userId);
  }

  async getWatchingStats(userId: string): Promise<UserProfileStats> {
    const res = await this.db.query(GET_WATCHING_STATS_SQL, [userId]);
    return mapWatchingStatsRow(res.rows[0] as Record<string, unknown> | undefined);
  }

  async listActiveSubscriptions(userId: string): Promise<ProfileSubscriptionItem[]> {
    const res = await this.db.query(LIST_ACTIVE_PROFILE_SUBSCRIPTIONS_SQL, [userId]);
    return res.rows.map((row) => mapProfileSubscriptionRow(row as Record<string, unknown>));
  }
}
