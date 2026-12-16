import { randomUUID } from 'node:crypto';
import type { RelationshipCleanupHook } from '../types/friendship';
import type { SeriesShareInboxItem, SeriesShareSnapshot, SeriesShareSummary } from '../types/seriesShare';
import type { DatabaseClient } from './database';
import { runInTransaction } from './friendshipMutations';
import {
  DELETE_MUTUAL_SERIES_SHARES, DISMISS_SERIES_SHARE, MARK_ALL_SERIES_SHARES_READ,
  MARK_SERIES_SHARE_READ, SELECT_SERIES_SHARE_INBOX, SELECT_SERIES_SHARE_SUMMARY, UPSERT_SERIES_SHARES,
} from './seriesShareQueries';
import { mapSeriesShareInboxRow } from './seriesShareRowMapper';

export type UpsertSeriesSharesRecord = {
  senderUserId: string;
  recipientUserIds: string[];
  series: SeriesShareSnapshot;
  note: string | null;
};

export type SeriesShareStore = {
  upsertActiveShares(input: UpsertSeriesSharesRecord): Promise<number>;
  listActiveInbox(recipientUserId: string): Promise<SeriesShareInboxItem[]>;
  getUnreadSummary(recipientUserId: string): Promise<SeriesShareSummary>;
  markAsRead(recipientUserId: string, shareId: string): Promise<boolean>;
  markAllAsRead(recipientUserId: string): Promise<number>;
  dismissShare(recipientUserId: string, shareId: string): Promise<boolean>;
};

export function createSeriesShareCleanupHook(): RelationshipCleanupHook {
  return async (client, userAId, userBId) => {
    await client.query(DELETE_MUTUAL_SERIES_SHARES, [userAId, userBId]);
  };
}

export class SeriesShareRepository implements SeriesShareStore {
  constructor(private readonly db: DatabaseClient) {}

  async upsertActiveShares(input: UpsertSeriesSharesRecord): Promise<number> {
    const shareIds = input.recipientUserIds.map(() => randomUUID());
    return runInTransaction(this.db, async (client) => {
      const res = await client.query(UPSERT_SERIES_SHARES, [
        shareIds,
        input.senderUserId,
        input.recipientUserIds,
        input.series.id,
        input.series.name,
        input.series.localizedName,
        input.series.imageUrl,
        JSON.stringify(input.series.genres),
        input.series.rating,
        input.series.tvmazeUrl,
        input.note,
      ]);
      return res.rows.length;
    });
  }

  async listActiveInbox(recipientUserId: string): Promise<SeriesShareInboxItem[]> {
    const res = await this.db.query(SELECT_SERIES_SHARE_INBOX, [recipientUserId]);
    return res.rows.map(mapSeriesShareInboxRow);
  }

  async getUnreadSummary(recipientUserId: string): Promise<SeriesShareSummary> {
    const res = await this.db.query(SELECT_SERIES_SHARE_SUMMARY, [recipientUserId]);
    return { unreadCount: Number(res.rows[0]?.unread_count ?? 0) };
  }

  async markAsRead(recipientUserId: string, shareId: string): Promise<boolean> {
    const res = await this.db.query(MARK_SERIES_SHARE_READ, [shareId, recipientUserId]);
    return res.rows.length > 0;
  }

  async markAllAsRead(recipientUserId: string): Promise<number> {
    const res = await this.db.query(MARK_ALL_SERIES_SHARES_READ, [recipientUserId]);
    return res.rows.length;
  }

  async dismissShare(recipientUserId: string, shareId: string): Promise<boolean> {
    const res = await this.db.query(DISMISS_SERIES_SHARE, [shareId, recipientUserId]);
    return res.rows.length > 0;
  }
}
