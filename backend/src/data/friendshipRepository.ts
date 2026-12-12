import type { DatabaseClient } from './database';
import type {
  BlockedUserItem, FriendItem, FriendRequestItem, FriendshipSummary, RelationshipCleanupHook, StoredLookupCandidate,
} from '../types/friendship';
import type { ResolvedViewerRelationship } from '../types/userProfile';
import { acceptRequestTx, blockUserTx, unfriendTx } from './friendshipMutations';
import {
  SELECT_BLOCKED_USERS, SELECT_FRIENDS, SELECT_FRIENDSHIP_SUMMARY, SELECT_INCOMING_REQUESTS,
  SELECT_LOOKUP_BY_ID, SELECT_LOOKUP_BY_USERNAME, SELECT_RELATIONSHIP_STATE, SELECT_SENT_REQUESTS,
} from './friendshipQueries';
import {
  mapBlockedUserItem, mapFriendItem, mapFriendRequestItem, mapLookupCandidate, mapResolvedRelationship,
} from './friendshipRowMapper';

export type CreateFriendRequestRecord = { id: string; senderId: string; recipientId: string; message: string | null };

export type FriendshipStore = {
  getSummary(userId: string): Promise<FriendshipSummary>;
  resolveRelationship(viewerUserId: string, targetUserId: string): Promise<ResolvedViewerRelationship>;
  findActiveUserPreviewByLowerUsername(lowerUsername: string): Promise<StoredLookupCandidate | null>;
  findActiveUserById(userId: string): Promise<StoredLookupCandidate | null>;
  listFriends(userId: string): Promise<FriendItem[]>;
  listIncomingRequests(userId: string): Promise<FriendRequestItem[]>;
  listSentRequests(userId: string): Promise<FriendRequestItem[]>;
  listBlockedUsers(userId: string): Promise<BlockedUserItem[]>;
  createRequest(input: CreateFriendRequestRecord): Promise<{ id: string; createdAt: string }>;
  acceptRequest(recipientId: string, requestId: string): Promise<{ accepted: boolean; senderId: string | null }>;
  declineRequest(recipientId: string, requestId: string): Promise<boolean>;
  cancelRequest(senderId: string, requestId: string): Promise<boolean>;
  unfriend(userId: string, friendUserId: string, hooks: RelationshipCleanupHook[]): Promise<boolean>;
  blockUser(blockerId: string, blockedId: string, hooks: RelationshipCleanupHook[]): Promise<BlockedUserItem>;
  unblockUser(blockerId: string, blockedId: string): Promise<boolean>;
};

export class FriendshipRepository implements FriendshipStore {
  constructor(private readonly db: DatabaseClient) {}

  async getSummary(userId: string): Promise<FriendshipSummary> {
    const res = await this.db.query(SELECT_FRIENDSHIP_SUMMARY, [userId]);
    return {
      pendingIncomingCount: Number(res.rows[0]?.pending_incoming_count ?? 0),
      friendsCount: Number(res.rows[0]?.friends_count ?? 0),
    };
  }

  async resolveRelationship(viewerUserId: string, targetUserId: string): Promise<ResolvedViewerRelationship> {
    if (viewerUserId === targetUserId) return { kind: 'owner', relationship: null };
    const res = await this.db.query(SELECT_RELATIONSHIP_STATE, [viewerUserId, targetUserId]);
    return mapResolvedRelationship(viewerUserId, res.rows[0] ?? {});
  }

  async findActiveUserPreviewByLowerUsername(lowerUsername: string): Promise<StoredLookupCandidate | null> {
    const res = await this.db.query(SELECT_LOOKUP_BY_USERNAME, [lowerUsername]);
    if (res.rows.length === 0) return null;
    const candidate = mapLookupCandidate(res.rows[0]);
    return candidate.isActive ? candidate : null;
  }

  async findActiveUserById(userId: string): Promise<StoredLookupCandidate | null> {
    const res = await this.db.query(SELECT_LOOKUP_BY_ID, [userId]);
    if (res.rows.length === 0) return null;
    const candidate = mapLookupCandidate(res.rows[0]);
    return candidate.isActive ? candidate : null;
  }

  async listFriends(userId: string): Promise<FriendItem[]> {
    return (await this.db.query(SELECT_FRIENDS, [userId])).rows.map(mapFriendItem);
  }

  async listIncomingRequests(userId: string): Promise<FriendRequestItem[]> {
    return (await this.db.query(SELECT_INCOMING_REQUESTS, [userId])).rows.map(mapFriendRequestItem);
  }

  async listSentRequests(userId: string): Promise<FriendRequestItem[]> {
    return (await this.db.query(SELECT_SENT_REQUESTS, [userId])).rows.map(mapFriendRequestItem);
  }

  async listBlockedUsers(userId: string): Promise<BlockedUserItem[]> {
    return (await this.db.query(SELECT_BLOCKED_USERS, [userId])).rows.map(mapBlockedUserItem);
  }

  async createRequest(input: CreateFriendRequestRecord): Promise<{ id: string; createdAt: string }> {
    const res = await this.db.query(
      'INSERT INTO friend_requests (id, sender_id, recipient_id, message) VALUES ($1, $2, $3, $4) RETURNING id, created_at',
      [input.id, input.senderId, input.recipientId, input.message],
    );
    const createdAt = res.rows[0].created_at;
    return { id: String(res.rows[0].id), createdAt: createdAt instanceof Date ? createdAt.toISOString() : String(createdAt) };
  }

  async acceptRequest(recipientId: string, requestId: string): Promise<{ accepted: boolean; senderId: string | null }> {
    return acceptRequestTx(this.db, recipientId, requestId);
  }

  async declineRequest(recipientId: string, requestId: string): Promise<boolean> {
    const res = await this.db.query('DELETE FROM friend_requests WHERE id = $1 AND recipient_id = $2 RETURNING id', [requestId, recipientId]);
    return res.rows.length > 0;
  }

  async cancelRequest(senderId: string, requestId: string): Promise<boolean> {
    const res = await this.db.query('DELETE FROM friend_requests WHERE id = $1 AND sender_id = $2 RETURNING id', [requestId, senderId]);
    return res.rows.length > 0;
  }

  async unfriend(userId: string, friendUserId: string, hooks: RelationshipCleanupHook[]): Promise<boolean> {
    return unfriendTx(this.db, { userId, friendUserId }, hooks);
  }

  async blockUser(blockerId: string, blockedId: string, hooks: RelationshipCleanupHook[]): Promise<BlockedUserItem> {
    return blockUserTx(this.db, { blockerId, blockedId }, hooks);
  }

  async unblockUser(blockerId: string, blockedId: string): Promise<boolean> {
    const res = await this.db.query('DELETE FROM user_blocks WHERE blocker_id = $1 AND blocked_id = $2 RETURNING blocked_id', [blockerId, blockedId]);
    return res.rows.length > 0;
  }
}
