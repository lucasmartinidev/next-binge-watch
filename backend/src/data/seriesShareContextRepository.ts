import type { CandidateStreamingSummary, FriendContextProfileRecord } from '../types/seriesShareContext';
import type { WatchStatus } from '../types/watchlist';
import type { DatabaseClient } from './database';
import {
  SELECT_FRIEND_CONTEXT_PROFILES, SELECT_FRIENDS_ACTIVE_SUBSCRIPTIONS,
  SELECT_FRIENDS_VISIBLE_CUSTOM_LISTS, SELECT_FRIENDS_WATCHED_EPISODES,
  SELECT_FRIENDS_WATCHLIST_STATUS, SELECT_LATEST_SENT_BY_SERIES, SELECT_RECEIVED_BY_SERIES,
} from './seriesShareContextQueries';
import { mapFriendContextProfile } from './seriesShareContextRowMapper';
import { toIsoTimestamp } from './watchlistRowMapper';

export type StoredSentSeriesShare = { shareId: string; friendUserId: string; note: string | null; sharedAt: string };
export type StoredReceivedSeriesShare = StoredSentSeriesShare & { isRead: boolean };
export type FriendsWatchStateMap = { statuses: Map<string, WatchStatus>; watchedIds: Map<string, Set<number>> };

export type SeriesShareContextStore = {
  listLatestSentBySeries(viewerUserId: string, seriesId: number): Promise<StoredSentSeriesShare[]>;
  listReceivedBySeries(viewerUserId: string, seriesId: number): Promise<StoredReceivedSeriesShare[]>;
  listFriendContextProfiles(friendIds: string[]): Promise<Map<string, FriendContextProfileRecord>>;
  listFriendsWatchStateForSeries(friendIds: string[], seriesId: number): Promise<FriendsWatchStateMap>;
  listFriendsVisibleCustomListsForSeries(viewerUserId: string, friendIds: string[], seriesId: number): Promise<Map<string, string[]>>;
  listFriendsActiveSubscriptions(friendIds: string[]): Promise<Map<string, CandidateStreamingSummary[]>>;
};

export class SeriesShareContextRepository implements SeriesShareContextStore {
  constructor(private readonly db: DatabaseClient) {}

  async listLatestSentBySeries(viewerUserId: string, seriesId: number): Promise<StoredSentSeriesShare[]> {
    const result = await this.db.query(SELECT_LATEST_SENT_BY_SERIES, [viewerUserId, seriesId]);
    return result.rows.map((r) => ({
      shareId: String(r.share_id), friendUserId: String(r.friend_user_id),
      note: r.note === null ? null : String(r.note), sharedAt: toIsoTimestamp(r.shared_at),
    })).sort((a, b) => b.sharedAt.localeCompare(a.sharedAt));
  }

  async listReceivedBySeries(viewerUserId: string, seriesId: number): Promise<StoredReceivedSeriesShare[]> {
    const result = await this.db.query(SELECT_RECEIVED_BY_SERIES, [viewerUserId, seriesId]);
    return result.rows.map((r) => ({
      shareId: String(r.share_id), friendUserId: String(r.friend_user_id),
      note: r.note === null ? null : String(r.note), sharedAt: toIsoTimestamp(r.shared_at), isRead: r.read_at !== null,
    }));
  }

  async listFriendContextProfiles(friendIds: string[]): Promise<Map<string, FriendContextProfileRecord>> {
    const map = new Map<string, FriendContextProfileRecord>();
    if (friendIds.length === 0) return map;
    const result = await this.db.query(SELECT_FRIEND_CONTEXT_PROFILES, [friendIds]);
    for (const row of result.rows) {
      const profile = mapFriendContextProfile(row as Record<string, unknown>);
      map.set(profile.userId, profile);
    }
    return map;
  }

  async listFriendsWatchStateForSeries(friendIds: string[], seriesId: number): Promise<FriendsWatchStateMap> {
    const statuses = new Map<string, WatchStatus>();
    const watchedIds = new Map<string, Set<number>>();
    if (friendIds.length === 0) return { statuses, watchedIds };
    const [statusRes, epRes] = await Promise.all([
      this.db.query(SELECT_FRIENDS_WATCHLIST_STATUS, [friendIds, seriesId]),
      this.db.query(SELECT_FRIENDS_WATCHED_EPISODES, [friendIds, seriesId]),
    ]);
    for (const row of statusRes.rows) statuses.set(String(row.user_id), String(row.status) as WatchStatus);
    for (const row of epRes.rows) {
      const uid = String(row.user_id);
      const set = watchedIds.get(uid) ?? new Set<number>();
      set.add(Number(row.episode_id));
      watchedIds.set(uid, set);
    }
    return { statuses, watchedIds };
  }

  async listFriendsVisibleCustomListsForSeries(viewerUserId: string, friendIds: string[], seriesId: number): Promise<Map<string, string[]>> {
    const map = new Map<string, string[]>();
    if (friendIds.length === 0) return map;
    const result = await this.db.query(SELECT_FRIENDS_VISIBLE_CUSTOM_LISTS, [friendIds, seriesId, viewerUserId]);
    for (const row of result.rows) {
      const uid = String(row.user_id);
      const names = map.get(uid) ?? [];
      names.push(String(row.name));
      map.set(uid, names);
    }
    return map;
  }

  async listFriendsActiveSubscriptions(friendIds: string[]): Promise<Map<string, CandidateStreamingSummary[]>> {
    const map = new Map<string, CandidateStreamingSummary[]>();
    if (friendIds.length === 0) return map;
    const result = await this.db.query(SELECT_FRIENDS_ACTIVE_SUBSCRIPTIONS, [friendIds]);
    for (const row of result.rows) {
      const uid = String(row.user_id);
      const subs = map.get(uid) ?? [];
      subs.push({
        streamingServiceId: String(row.streaming_service_id),
        name: String(row.name),
        logoUrl: row.logo_url === null ? null : String(row.logo_url),
      });
      map.set(uid, subs);
    }
    return map;
  }
}
