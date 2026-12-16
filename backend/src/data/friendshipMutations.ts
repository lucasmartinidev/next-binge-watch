import type { DatabaseClient } from './database';
import type { BlockedUserItem, QueryRunner, RelationshipCleanupHook } from '../types/friendship';
import { mapBlockedUserItem } from './friendshipRowMapper';

export async function runInTransaction<T>(db: DatabaseClient, fn: (client: QueryRunner) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function acceptRequestTx(
  db: DatabaseClient,
  recipientId: string,
  requestId: string,
): Promise<{ accepted: boolean; senderId: string | null }> {
  return runInTransaction(db, async (client) => {
    const deleted = await client.query(
      'DELETE FROM friend_requests WHERE id = $1 AND recipient_id = $2 RETURNING sender_id',
      [requestId, recipientId],
    );
    if (deleted.rows.length === 0) return { accepted: false, senderId: null };
    const senderId = String(deleted.rows[0].sender_id);
    await client.query(
      'INSERT INTO user_friendships (user_low_id, user_high_id) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid)) ON CONFLICT DO NOTHING',
      [senderId, recipientId],
    );
    return { accepted: true, senderId };
  });
}

export async function unfriendTx(
  db: DatabaseClient,
  pair: { userId: string; friendUserId: string },
  hooks: RelationshipCleanupHook[],
): Promise<boolean> {
  return runInTransaction(db, async (client) => {
    const deleted = await client.query(
      'DELETE FROM user_friendships WHERE user_low_id = LEAST($1::uuid, $2::uuid) AND user_high_id = GREATEST($1::uuid, $2::uuid) RETURNING user_low_id',
      [pair.userId, pair.friendUserId],
    );
    if (deleted.rows.length === 0) return false;
    for (const hook of hooks) {
      await hook(client, pair.userId, pair.friendUserId);
    }
    return true;
  });
}

export async function blockUserTx(
  db: DatabaseClient,
  pair: { blockerId: string; blockedId: string },
  hooks: RelationshipCleanupHook[],
): Promise<BlockedUserItem> {
  return runInTransaction(db, async (client) => {
    await client.query(
      'DELETE FROM user_friendships WHERE user_low_id = LEAST($1::uuid, $2::uuid) AND user_high_id = GREATEST($1::uuid, $2::uuid)',
      [pair.blockerId, pair.blockedId],
    );
    await client.query(
      'DELETE FROM friend_requests WHERE (sender_id = $1 AND recipient_id = $2) OR (sender_id = $2 AND recipient_id = $1)',
      [pair.blockerId, pair.blockedId],
    );
    await client.query(
      'INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2) ON CONFLICT (blocker_id, blocked_id) DO NOTHING',
      [pair.blockerId, pair.blockedId],
    );
    for (const hook of hooks) {
      await hook(client, pair.blockerId, pair.blockedId);
    }
    const res = await client.query(
      'SELECT u.id AS user_id, u.username, ub.created_at AS blocked_at FROM user_blocks ub JOIN users u ON u.id = ub.blocked_id WHERE ub.blocker_id = $1 AND ub.blocked_id = $2',
      [pair.blockerId, pair.blockedId],
    );
    return mapBlockedUserItem(res.rows[0]);
  });
}
