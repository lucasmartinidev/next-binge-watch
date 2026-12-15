import { logger } from '../config/logger';
import type { FriendshipStore } from '../data/friendshipRepository';
import type { ListShareStore } from '../data/listShareRepository';
import { mapProfileVisibleList } from '../data/listShareRowMapper';
import type { TvmazeClient } from '../data/tvmazeClient';
import type { UserProfileStore } from '../data/userProfileRepository';
import { AppError } from '../types/error';
import type { Locale } from '../types/locale';
import type { ListSharingConfig, ProfileVisibleListItem, SharedListDetailResponse, SharedWithMeListItem } from '../types/sharedList';
import type { ViewerRelationshipResolver } from '../types/userProfile';
import { projectSharedSeriesItems } from './sharedListProjection';
import { validateListParam, validateUpdateSharingBody } from './sharedListValidation';
import { normalizeUsernameLookup } from './userProfileValidation';
import { canViewField } from './userProfileVisibility';

export type SharedListServiceDeps = {
  store: ListShareStore;
  friendshipStore: Pick<FriendshipStore, 'listFriends'>;
  profileStore: Pick<UserProfileStore, 'findByLowerUsername'>;
  relationshipResolver: ViewerRelationshipResolver;
  tvmaze: Pick<TvmazeClient, 'getShowWithEmbeds'>;
};

export class SharedListService {
  constructor(private readonly deps: SharedListServiceDeps) {}

  async getListSharing(ownerUserId: string, rawListId: string): Promise<ListSharingConfig> {
    const config = await this.deps.store.getSharingConfig(ownerUserId, validateListParam(rawListId));
    if (!config) throw new AppError('NOT_FOUND', 'sharedLists.notFound');
    return config;
  }

  async updateListSharing(ownerUserId: string, rawListId: string, body: unknown): Promise<ListSharingConfig> {
    const listId = validateListParam(rawListId);
    const { visibility, recipientUserIds } = validateUpdateSharingBody(body);
    if (visibility === 'selected' && recipientUserIds.length > 0) {
      const friendIds = new Set((await this.deps.friendshipStore.listFriends(ownerUserId)).map((f) => f.userId));
      if (recipientUserIds.some((id) => !friendIds.has(id))) throw new AppError('VALIDATION_ERROR', 'sharedLists.recipientMustBeFriend');
    }
    const updated = await this.deps.store.updateSharingTransactional({ ownerUserId, listId, visibility, recipientUserIds });
    if (!updated) throw new AppError('NOT_FOUND', 'sharedLists.notFound');
    logger.info('List sharing updated', { ownerUserId, listId: updated.listId, visibility, recipientCount: updated.recipients.length });
    return updated;
  }

  private async resolveTargetProfile(viewerUserId: string, rawUsername: string) {
    const lower = normalizeUsernameLookup(rawUsername);
    const record = lower ? await this.deps.profileStore.findByLowerUsername(lower) : null;
    if (!record || !record.isActive) throw new AppError('NOT_FOUND', 'sharedLists.notFound');
    const resolved = await this.deps.relationshipResolver.resolve(viewerUserId, record.userId);
    if (resolved.kind === 'blocked_by_target') throw new AppError('NOT_FOUND', 'sharedLists.notFound');
    return { record, kind: resolved.kind };
  }

  async listProfileVisibleLists(input: { viewerUserId: string; username: string; locale: Locale }): Promise<ProfileVisibleListItem[]> {
    const { record, kind } = await this.resolveTargetProfile(input.viewerUserId, input.username);
    if (kind === 'blocked_by_me') return [];
    return this.deps.store.listAuthorizedForProfile({
      ownerUserId: record.userId, viewerUserId: input.viewerUserId, isOwner: kind === 'owner', isFriend: kind === 'friend', locale: input.locale,
    });
  }

  async getSharedListDetail(input: { viewerUserId: string; username: string; listId: string; locale: Locale }): Promise<SharedListDetailResponse> {
    const { record, kind } = await this.resolveTargetProfile(input.viewerUserId, input.username);
    if (kind === 'blocked_by_me') throw new AppError('NOT_FOUND', 'sharedLists.notFound');
    const flags = { isOwner: kind === 'owner', isFriend: kind === 'friend' };
    const authList = await this.deps.store.findAuthorizedList({
      ownerUserId: record.userId, viewerUserId: input.viewerUserId, isOwner: flags.isOwner, isFriend: flags.isFriend, listId: validateListParam(input.listId),
    });
    if (!authList) throw new AppError('NOT_FOUND', 'sharedLists.notFound');
    const header = mapProfileVisibleList(authList.row, false, input.locale);
    const owner = {
      userId: record.userId,
      username: record.username,
      displayName: canViewField(record.visibility.displayName, kind) ? record.displayName : null,
      avatarColor: canViewField(record.visibility.avatar, kind) ? record.avatarColor : null,
    };
    if (authList.entityType === 'person') {
      const items = await this.deps.store.loadSharedPeopleRows(record.userId, authList.id, input.viewerUserId);
      return { list: { ...header, entityType: 'person' }, owner, isOwner: flags.isOwner, items };
    }
    const rows = await this.deps.store.loadSharedSeriesRows(record.userId, authList, input.viewerUserId);
    return { list: { ...header, entityType: 'series' }, owner, isOwner: flags.isOwner, items: await projectSharedSeriesItems(rows, this.deps.tvmaze) };
  }

  async listSharedWithMe(viewerUserId: string, locale: Locale): Promise<SharedWithMeListItem[]> {
    return this.deps.store.listDirectlySharedWithUser(viewerUserId, locale);
  }

  async leaveSharedList(viewerUserId: string, rawListId: string): Promise<void> {
    const listId = validateListParam(rawListId);
    if (!(await this.deps.store.leaveDirectShare(viewerUserId, listId))) throw new AppError('NOT_FOUND', 'sharedLists.shareNotFound');
    logger.info('User left shared list', { viewerUserId, listId });
  }
}
