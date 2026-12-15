import type { RelationshipCleanupHook } from '../types/friendship';
import type { ListVisibility } from '../types/list';
import type { Locale } from '../types/locale';
import type { ListSharingConfig, ProfileVisibleListItem, SharedPersonListItem, SharedWithMeListItem } from '../types/sharedList';
import type { DatabaseClient } from './database';
import { runInTransaction } from './friendshipMutations';
import {
  DELETE_MUTUAL_LIST_SHARES, SELECT_OWNER_LIST, SELECT_PROFILE_VISIBLE_LISTS, SELECT_SHARED_CUSTOM_PEOPLE,
  SELECT_SHARED_CUSTOM_SERIES, SELECT_SHARED_PRIMARY_SERIES, SELECT_SHARED_WITH_ME_LISTS, SELECT_SHARE_RECIPIENTS,
} from './listShareQueries';
import { mapProfileVisibleList, mapRecipientPreview, mapSharedPersonRow, mapSharedSeriesRow, mapSharedWithMeItem } from './listShareRowMapper';
import type {
  FindAuthorizedListParams, ListShareStore, ProfileAccessParams, StoredAuthorizedList, StoredSharedSeriesRow, UpdateSharingParams,
} from './listShareTypes';

export type { ListShareStore, StoredAuthorizedList, StoredSharedSeriesRow } from './listShareTypes';

export function createListShareCleanupHook(): RelationshipCleanupHook {
  return async (client, userAId, userBId) => {
    await client.query(DELETE_MUTUAL_LIST_SHARES, [userAId, userBId]);
  };
}

export class ListShareRepository implements ListShareStore {
  constructor(private readonly db: DatabaseClient) {}

  async getSharingConfig(ownerUserId: string, listId: string): Promise<ListSharingConfig | null> {
    const listRes = await this.db.query(SELECT_OWNER_LIST, [ownerUserId, listId]);
    if (listRes.rows.length === 0) return null;
    const resolvedId = String(listRes.rows[0].id);
    const recipientsRes = await this.db.query(SELECT_SHARE_RECIPIENTS, [resolvedId]);
    return {
      listId: resolvedId,
      visibility: (listRes.rows[0].visibility as ListVisibility | null) ?? 'private',
      recipients: recipientsRes.rows.map((r) => mapRecipientPreview(r, 'friend')),
    };
  }

  async updateSharingTransactional(params: UpdateSharingParams): Promise<ListSharingConfig | null> {
    const resolvedId = await runInTransaction(this.db, async (client) => {
      const listRes = await client.query(SELECT_OWNER_LIST, [params.ownerUserId, params.listId]);
      if (listRes.rows.length === 0) return null;
      const id = String(listRes.rows[0].id);
      await client.query('UPDATE user_lists SET visibility = $1, updated_at = NOW() WHERE id = $2', [params.visibility, id]);
      await client.query('DELETE FROM list_shares WHERE list_id = $1', [id]);
      if (params.visibility === 'selected' && params.recipientUserIds.length > 0) {
        await client.query('INSERT INTO list_shares (list_id, shared_with_user_id) SELECT $1, UNNEST($2::uuid[]) ON CONFLICT DO NOTHING', [id, params.recipientUserIds]);
      }
      return id;
    });
    return resolvedId ? this.getSharingConfig(params.ownerUserId, resolvedId) : null;
  }

  async listAuthorizedForProfile(params: ProfileAccessParams): Promise<ProfileVisibleListItem[]> {
    const res = await this.db.query(SELECT_PROFILE_VISIBLE_LISTS, [params.ownerUserId, params.isOwner, params.isFriend, params.viewerUserId]);
    return res.rows.map((r) => mapProfileVisibleList(r, params.isOwner, params.locale));
  }

  async findAuthorizedList(params: FindAuthorizedListParams): Promise<StoredAuthorizedList | null> {
    const res = await this.db.query(SELECT_PROFILE_VISIBLE_LISTS, [params.ownerUserId, params.isOwner, params.isFriend, params.viewerUserId]);
    const match = res.rows.find((r) => String(r.id) === params.listId || String(r.system_key) === params.listId);
    if (!match) return null;
    return {
      id: String(match.id),
      isSystem: Boolean(match.is_system),
      systemKey: match.system_key ? String(match.system_key) : null,
      entityType: String(match.entity_type) === 'person' ? 'person' : 'series',
      row: match,
    };
  }

  async listDirectlySharedWithUser(viewerUserId: string, locale: Locale): Promise<SharedWithMeListItem[]> {
    const res = await this.db.query(SELECT_SHARED_WITH_ME_LISTS, [viewerUserId]);
    return res.rows.map((r) => mapSharedWithMeItem(r, locale));
  }

  async leaveDirectShare(viewerUserId: string, listId: string): Promise<boolean> {
    return (await this.db.query('DELETE FROM list_shares WHERE shared_with_user_id = $1 AND list_id = $2 RETURNING list_id', [viewerUserId, listId])).rows.length > 0;
  }

  async loadSharedSeriesRows(ownerUserId: string, list: StoredAuthorizedList, viewerUserId: string): Promise<StoredSharedSeriesRow[]> {
    const res = list.isSystem && list.systemKey
      ? await this.db.query(SELECT_SHARED_PRIMARY_SERIES, [ownerUserId, list.systemKey, viewerUserId])
      : await this.db.query(SELECT_SHARED_CUSTOM_SERIES, [ownerUserId, list.id, viewerUserId]);
    return res.rows.map(mapSharedSeriesRow);
  }

  async loadSharedPeopleRows(ownerUserId: string, listId: string, viewerUserId: string): Promise<SharedPersonListItem[]> {
    return (await this.db.query(SELECT_SHARED_CUSTOM_PEOPLE, [ownerUserId, listId, viewerUserId])).rows.map(mapSharedPersonRow);
  }
}
