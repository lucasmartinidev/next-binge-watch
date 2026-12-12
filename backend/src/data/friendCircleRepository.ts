import type {
  FriendCircleColor, FriendCircleMemberPreview, StoredFriendCircleRow,
} from '../types/friendCircle';
import type { RelationshipCleanupHook } from '../types/friendship';
import type { DatabaseClient } from './database';
import {
  DELETE_MUTUAL_CIRCLE_MEMBERSHIPS, SELECT_CIRCLES_BY_OWNER, SELECT_CIRCLE_BY_ID_AND_OWNER, SELECT_MEMBERS_BY_CIRCLE_IDS,
} from './friendCircleQueries';
import { mapCircleMemberRow, mapStoredCircle } from './friendCircleRowMapper';
import { runInTransaction } from './friendshipMutations';

export type CreateStoredCircleInput = { id: string; userId: string; name: string; color: FriendCircleColor; description: string | null };
export type UpdateStoredCirclePatch = { name?: string; color?: FriendCircleColor; description?: string | null };

export type FriendCircleStore = {
  listByOwner(ownerUserId: string): Promise<StoredFriendCircleRow[]>;
  findByIdForOwner(ownerUserId: string, circleId: string): Promise<StoredFriendCircleRow | null>;
  findByLowerName(ownerUserId: string, lowerName: string, excludeCircleId?: string): Promise<boolean>;
  create(input: CreateStoredCircleInput): Promise<StoredFriendCircleRow>;
  update(ownerUserId: string, circleId: string, patch: UpdateStoredCirclePatch): Promise<StoredFriendCircleRow | null>;
  delete(ownerUserId: string, circleId: string): Promise<boolean>;
  replaceCircleMembers(ownerUserId: string, circleId: string, friendUserIds: string[]): Promise<StoredFriendCircleRow | null>;
  replaceFriendCircles(ownerUserId: string, friendUserId: string, circleIds: string[]): Promise<void>;
};

export function createCircleCleanupHook(): RelationshipCleanupHook {
  return async (client, userAId, userBId) => {
    await client.query(DELETE_MUTUAL_CIRCLE_MEMBERSHIPS, [userAId, userBId]);
  };
}

export class FriendCircleRepository implements FriendCircleStore {
  constructor(private readonly db: DatabaseClient) {}

  private async loadMembersMap(circleIds: string[]): Promise<Map<string, FriendCircleMemberPreview[]>> {
    const map = new Map<string, FriendCircleMemberPreview[]>();
    if (circleIds.length === 0) return map;
    const res = await this.db.query(SELECT_MEMBERS_BY_CIRCLE_IDS, [circleIds]);
    for (const row of res.rows) {
      const { circleId, preview } = mapCircleMemberRow(row);
      map.set(circleId, [...(map.get(circleId) ?? []), preview]);
    }
    return map;
  }

  async listByOwner(ownerUserId: string): Promise<StoredFriendCircleRow[]> {
    const res = await this.db.query(SELECT_CIRCLES_BY_OWNER, [ownerUserId]);
    const membersMap = await this.loadMembersMap(res.rows.map((r) => String(r.id)));
    return res.rows.map((r) => mapStoredCircle(r, membersMap));
  }

  async findByIdForOwner(ownerUserId: string, circleId: string): Promise<StoredFriendCircleRow | null> {
    const res = await this.db.query(SELECT_CIRCLE_BY_ID_AND_OWNER, [circleId, ownerUserId]);
    if (res.rows.length === 0) return null;
    const membersMap = await this.loadMembersMap([circleId]);
    return mapStoredCircle(res.rows[0], membersMap);
  }

  async findByLowerName(ownerUserId: string, lowerName: string, excludeCircleId?: string): Promise<boolean> {
    const sql = excludeCircleId
      ? 'SELECT 1 FROM friend_circles WHERE user_id = $1 AND LOWER(name) = $2 AND id <> $3 LIMIT 1'
      : 'SELECT 1 FROM friend_circles WHERE user_id = $1 AND LOWER(name) = $2 LIMIT 1';
    const params = excludeCircleId ? [ownerUserId, lowerName, excludeCircleId] : [ownerUserId, lowerName];
    return (await this.db.query(sql, params)).rows.length > 0;
  }

  async create(input: CreateStoredCircleInput): Promise<StoredFriendCircleRow> {
    const res = await this.db.query(
      'INSERT INTO friend_circles (id, user_id, name, color, description) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [input.id, input.userId, input.name, input.color, input.description],
    );
    return mapStoredCircle(res.rows[0], new Map());
  }

  async update(ownerUserId: string, circleId: string, patch: UpdateStoredCirclePatch): Promise<StoredFriendCircleRow | null> {
    const sets: string[] = ['updated_at = NOW()'];
    const params: unknown[] = [circleId, ownerUserId];
    for (const [col, val] of [['name', patch.name], ['color', patch.color], ['description', patch.description]] as const) {
      if (val !== undefined) { params.push(val); sets.push(`${col} = $${params.length}`); }
    }
    const res = await this.db.query(`UPDATE friend_circles SET ${sets.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING *`, params);
    if (res.rows.length === 0) return null;
    return mapStoredCircle(res.rows[0], await this.loadMembersMap([circleId]));
  }

  async delete(ownerUserId: string, circleId: string): Promise<boolean> {
    return (await this.db.query('DELETE FROM friend_circles WHERE id = $1 AND user_id = $2 RETURNING id', [circleId, ownerUserId])).rows.length > 0;
  }

  async replaceCircleMembers(ownerUserId: string, circleId: string, friendUserIds: string[]): Promise<StoredFriendCircleRow | null> {
    const updated = await runInTransaction(this.db, async (client) => {
      if ((await client.query(SELECT_CIRCLE_BY_ID_AND_OWNER, [circleId, ownerUserId])).rows.length === 0) return false;
      await client.query('DELETE FROM friend_circle_members WHERE circle_id = $1', [circleId]);
      if (friendUserIds.length > 0) {
        await client.query('INSERT INTO friend_circle_members (circle_id, friend_user_id) SELECT $1, UNNEST($2::uuid[])', [circleId, friendUserIds]);
      }
      await client.query('UPDATE friend_circles SET updated_at = NOW() WHERE id = $1', [circleId]);
      return true;
    });
    return updated ? this.findByIdForOwner(ownerUserId, circleId) : null;
  }

  async replaceFriendCircles(ownerUserId: string, friendUserId: string, circleIds: string[]): Promise<void> {
    await runInTransaction(this.db, async (client) => {
      await client.query('DELETE FROM friend_circle_members fcm USING friend_circles fc WHERE fcm.circle_id = fc.id AND fc.user_id = $1 AND fcm.friend_user_id = $2', [ownerUserId, friendUserId]);
      if (circleIds.length > 0) {
        await client.query('INSERT INTO friend_circle_members (circle_id, friend_user_id) SELECT UNNEST($1::uuid[]), $2', [circleIds, friendUserId]);
      }
    });
  }
}
