import { randomUUID } from 'node:crypto';
import { logger } from '../config/logger';
import type { FriendshipStore } from '../data/friendshipRepository';
import { AppError } from '../types/error';
import type {
  BlockedUserItem, FriendItem, FriendRequestItem, FriendRequestList, FriendshipSummary,
  ProfileRelationshipStatus, RelationshipCleanupHook, StoredLookupCandidate, UsernameLookupResult,
} from '../types/friendship';
import type { ViewerRelationshipKind } from '../types/userProfile';
import { normalizeExactUsernameLookup, validateRequestId, validateSendRequestInput, validateUserId } from './friendshipValidation';
import { canViewField } from './userProfileVisibility';

type ConflictKey = 'friendships.userBlockedByMe' | 'friendships.alreadyFriends' | 'friendships.requestAlreadySent' | 'friendships.incomingRequestExists';

const CONFLICT_BY_STATUS: Partial<Record<ProfileRelationshipStatus, ConflictKey>> = {
  blocked_by_me: 'friendships.userBlockedByMe',
  friends: 'friendships.alreadyFriends',
  pending_outgoing: 'friendships.requestAlreadySent',
  pending_incoming: 'friendships.incomingRequestExists',
};

function buildLookupPreview(candidate: StoredLookupCandidate, kind: ViewerRelationshipKind) {
  return {
    displayName: canViewField(candidate.visibilityDisplayName, kind) ? candidate.displayName : null,
    avatarColor: canViewField(candidate.visibilityAvatar, kind) ? candidate.avatarColor : null,
  };
}

export class FriendshipService {
  private readonly cleanupHooks: RelationshipCleanupHook[];
  constructor(private readonly deps: { store: FriendshipStore; cleanupHooks?: RelationshipCleanupHook[] }) {
    this.cleanupHooks = deps.cleanupHooks ?? [];
  }
  async getSummary(userId: string): Promise<FriendshipSummary> { return this.deps.store.getSummary(userId); }
  async listFriends(userId: string): Promise<FriendItem[]> { return this.deps.store.listFriends(userId); }
  async listBlocked(userId: string): Promise<BlockedUserItem[]> { return this.deps.store.listBlockedUsers(userId); }

  async lookupByUsername(viewerUserId: string, rawUsername: string): Promise<UsernameLookupResult> {
    const candidate = await this.deps.store.findActiveUserPreviewByLowerUsername(normalizeExactUsernameLookup(rawUsername));
    if (!candidate) throw new AppError('NOT_FOUND', 'friendships.userNotFound');
    const resolved = await this.deps.store.resolveRelationship(viewerUserId, candidate.userId);
    if (resolved.kind === 'blocked_by_target') throw new AppError('NOT_FOUND', 'friendships.userNotFound');
    const preview = buildLookupPreview(candidate, resolved.kind);
    return { userId: candidate.userId, username: candidate.username, ...preview, isSelf: resolved.kind === 'owner', relationship: resolved.relationship };
  }

  async listRequests(userId: string): Promise<FriendRequestList> {
    const [incoming, sent] = await Promise.all([this.deps.store.listIncomingRequests(userId), this.deps.store.listSentRequests(userId)]);
    return { incoming, sent };
  }

  async sendRequest(senderId: string, body: unknown): Promise<FriendRequestItem> {
    const { targetUserId, message } = validateSendRequestInput(senderId, body);
    const target = await this.deps.store.findActiveUserById(targetUserId);
    if (!target) throw new AppError('NOT_FOUND', 'friendships.userNotFound');
    const resolved = await this.deps.store.resolveRelationship(senderId, targetUserId);
    if (resolved.kind === 'blocked_by_target') throw new AppError('NOT_FOUND', 'friendships.userNotFound');
    const conflictKey = resolved.relationship ? CONFLICT_BY_STATUS[resolved.relationship.status] : undefined;
    if (conflictKey) throw new AppError('CONFLICT', conflictKey);
    const created = await this.createRequestSafely({ id: randomUUID(), senderId, recipientId: targetUserId, message });
    logger.info('Friend request sent', { senderId, recipientId: targetUserId, requestId: created.id });
    return { id: created.id, direction: 'sent', user: { userId: target.userId, username: target.username, ...buildLookupPreview(target, 'authenticated') }, message, createdAt: created.createdAt };
  }

  private async createRequestSafely(input: { id: string; senderId: string; recipientId: string; message: string | null }) {
    try {
      return await this.deps.store.createRequest(input);
    } catch (error: unknown) {
      if ((error as { code?: string })?.code === '23505') throw new AppError('CONFLICT', 'friendships.requestAlreadySent');
      throw error;
    }
  }

  async acceptRequest(recipientId: string, rawRequestId: string): Promise<void> {
    const requestId = validateRequestId(rawRequestId);
    const outcome = await this.deps.store.acceptRequest(recipientId, requestId);
    if (!outcome.accepted) throw new AppError('NOT_FOUND', 'friendships.requestNotFound');
    logger.info('Friend request accepted', { recipientId, senderId: outcome.senderId, requestId });
  }

  async declineRequest(recipientId: string, rawRequestId: string): Promise<void> {
    const requestId = validateRequestId(rawRequestId);
    if (!(await this.deps.store.declineRequest(recipientId, requestId))) throw new AppError('NOT_FOUND', 'friendships.requestNotFound');
    logger.info('Friend request declined', { recipientId, requestId });
  }

  async cancelRequest(senderId: string, rawRequestId: string): Promise<void> {
    const requestId = validateRequestId(rawRequestId);
    if (!(await this.deps.store.cancelRequest(senderId, requestId))) throw new AppError('NOT_FOUND', 'friendships.requestNotFound');
    logger.info('Friend request cancelled', { senderId, requestId });
  }

  async unfriend(userId: string, rawFriendUserId: string): Promise<void> {
    const friendUserId = validateUserId(rawFriendUserId);
    if (!(await this.deps.store.unfriend(userId, friendUserId, this.cleanupHooks))) throw new AppError('NOT_FOUND', 'friendships.notFriends');
    logger.info('Friendship removed', { userId, friendUserId });
  }

  async blockUser(blockerId: string, rawTargetUserId: string): Promise<BlockedUserItem> {
    const targetUserId = validateUserId(rawTargetUserId);
    if (targetUserId === blockerId) throw new AppError('VALIDATION_ERROR', 'friendships.cannotTargetSelf');
    if (!(await this.deps.store.findActiveUserById(targetUserId))) throw new AppError('NOT_FOUND', 'friendships.userNotFound');
    const blocked = await this.deps.store.blockUser(blockerId, targetUserId, this.cleanupHooks);
    logger.info('User blocked', { blockerId, blockedId: targetUserId });
    return blocked;
  }

  async unblockUser(blockerId: string, rawTargetUserId: string): Promise<void> {
    const targetUserId = validateUserId(rawTargetUserId);
    if (!(await this.deps.store.unblockUser(blockerId, targetUserId))) throw new AppError('NOT_FOUND', 'friendships.blockNotFound');
    logger.info('User unblocked', { blockerId, blockedId: targetUserId });
  }
}
