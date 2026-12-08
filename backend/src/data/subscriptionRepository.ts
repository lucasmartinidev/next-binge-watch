import type {
  CreateStoredSubscriptionInput,
  InactivateStoredSubscriptionInput,
  UpdateStoredSubscriptionInput,
  UserSubscription,
} from '../types/subscription';
import type { DatabaseClient } from './database';
import {
  FIND_ACTIVE_SUBSCRIPTION_SQL,
  FIND_SUBSCRIPTION_BY_ID_SQL,
  INACTIVATE_SUBSCRIPTION_SQL,
  INSERT_SUBSCRIPTION_SQL,
  LIST_USER_SUBSCRIPTIONS_SQL,
  UPDATE_SUBSCRIPTION_SQL,
} from './subscriptionQueries';
import { mapSubscriptionRow, rethrowSubscriptionPgConflict } from './subscriptionRowMapper';

export type SubscriptionStore = {
  listAllForUser(userId: string): Promise<UserSubscription[]>;
  findByIdForUser(userId: string, subscriptionId: string): Promise<UserSubscription | null>;
  findActiveByUserAndService(userId: string, streamingServiceId: string): Promise<UserSubscription | null>;
  create(input: CreateStoredSubscriptionInput): Promise<UserSubscription>;
  update(input: UpdateStoredSubscriptionInput): Promise<UserSubscription | null>;
  inactivate(input: InactivateStoredSubscriptionInput): Promise<UserSubscription | null>;
  deleteForUser(userId: string, subscriptionId: string): Promise<boolean>;
};

export class SubscriptionRepository implements SubscriptionStore {
  constructor(private readonly db: DatabaseClient) {}

  async listAllForUser(userId: string): Promise<UserSubscription[]> {
    const res = await this.db.query(LIST_USER_SUBSCRIPTIONS_SQL, [userId]);
    return res.rows.map((row) => mapSubscriptionRow(row as Record<string, unknown>));
  }

  async findByIdForUser(userId: string, subscriptionId: string): Promise<UserSubscription | null> {
    const res = await this.db.query(FIND_SUBSCRIPTION_BY_ID_SQL, [userId, subscriptionId]);
    return res.rows[0] ? mapSubscriptionRow(res.rows[0] as Record<string, unknown>) : null;
  }

  async findActiveByUserAndService(userId: string, streamingServiceId: string): Promise<UserSubscription | null> {
    const res = await this.db.query(FIND_ACTIVE_SUBSCRIPTION_SQL, [userId, streamingServiceId]);
    return res.rows[0] ? mapSubscriptionRow(res.rows[0] as Record<string, unknown>) : null;
  }

  async create(input: CreateStoredSubscriptionInput): Promise<UserSubscription> {
    try {
      const res = await this.db.query(INSERT_SUBSCRIPTION_SQL, [
        input.id, input.userId, input.streamingServiceId, input.status, input.startDate,
        input.endDate, input.renewalPeriod, input.price, input.currency, input.notes,
      ]);
      return mapSubscriptionRow(res.rows[0] as Record<string, unknown>);
    } catch (error: unknown) {
      rethrowSubscriptionPgConflict(error);
    }
  }

  async update(input: UpdateStoredSubscriptionInput): Promise<UserSubscription | null> {
    const existing = await this.findByIdForUser(input.userId, input.subscriptionId);
    if (!existing) return null;
    const res = await this.db.query(UPDATE_SUBSCRIPTION_SQL, [
      input.startDate ?? existing.startDate,
      input.endDate === undefined ? existing.endDate : input.endDate,
      input.renewalPeriod ?? existing.renewalPeriod,
      input.price === undefined ? existing.price : input.price,
      input.notes === undefined ? existing.notes : input.notes,
      new Date().toISOString(),
      input.subscriptionId,
      input.userId,
    ]);
    return res.rows[0] ? mapSubscriptionRow(res.rows[0] as Record<string, unknown>) : null;
  }

  async inactivate(input: InactivateStoredSubscriptionInput): Promise<UserSubscription | null> {
    const res = await this.db.query(INACTIVATE_SUBSCRIPTION_SQL, [
      input.endDate, new Date().toISOString(), input.subscriptionId, input.userId,
    ]);
    return res.rows[0] ? mapSubscriptionRow(res.rows[0] as Record<string, unknown>) : null;
  }

  async deleteForUser(userId: string, subscriptionId: string): Promise<boolean> {
    const res = await this.db.query('DELETE FROM user_streaming_subscriptions WHERE id = $1 AND user_id = $2', [
      subscriptionId, userId,
    ]);
    return (res.rowCount ?? 0) > 0;
  }
}
