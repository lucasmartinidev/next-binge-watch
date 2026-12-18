import { randomUUID } from 'node:crypto';
import { logger } from '../config/logger';
import { loadTimezoneConfig } from '../config/timezoneConfig';
import type { SubscriptionStore } from '../data/subscriptionRepository';
import type { UserCacheInvalidator } from '../types/cache';
import { AppError } from '../types/error';
import type { StreamingServiceStore } from '../types/streamingService';
import type { SubscriptionsResponse, UserSubscription } from '../types/subscription';
import { getTodayCalendarDate } from './calendarDate';
import {
  buildCreateSubscriptionInput,
  buildSubscriptionUpdatePatch,
  hasUpdateFields,
  type CreateSubscriptionCommand,
  type DeleteSubscriptionCommand,
  type InactivateSubscriptionCommand,
  type ListSubscriptionsCommand,
  type UpdateSubscriptionCommand,
} from './subscriptionPatchHelper';
import { calculateSubscriptionSummary } from './subscriptionSummary';
import { validateRequiredEndDate, validateSubscriptionStatusFilter } from './subscriptionValidation';
import { validateUuid } from './userValidation';

export type SubscriptionServiceDeps = {
  store: SubscriptionStore;
  streamingServiceStore: StreamingServiceStore;
  cacheInvalidator?: UserCacheInvalidator;
  now?: () => Date;
  timeZone?: string;
};

export class SubscriptionService {
  private readonly store: SubscriptionStore;
  private readonly streamingServiceStore: StreamingServiceStore;
  private readonly cacheInvalidator?: UserCacheInvalidator;
  private readonly now: () => Date;
  private readonly timeZone: string;

  constructor(deps: SubscriptionServiceDeps) {
    this.store = deps.store;
    this.streamingServiceStore = deps.streamingServiceStore;
    this.cacheInvalidator = deps.cacheInvalidator;
    this.now = deps.now ?? (() => new Date());
    this.timeZone = deps.timeZone ?? loadTimezoneConfig();
  }

  private today(): string {
    return getTodayCalendarDate(this.now(), this.timeZone);
  }

  async listForUser(command: ListSubscriptionsCommand): Promise<SubscriptionsResponse> {
    const statusFilter = validateSubscriptionStatusFilter(command.status);
    const all = await this.store.listAllForUser(command.userId);
    const summary = calculateSubscriptionSummary(all);
    const subscriptions = statusFilter === 'all' ? all : all.filter((item) => item.status === statusFilter);
    return { subscriptions, summary };
  }

  async create(command: CreateSubscriptionCommand): Promise<UserSubscription> {
    const input = buildCreateSubscriptionInput(randomUUID(), command, this.today());
    const service = await this.streamingServiceStore.findById(input.streamingServiceId);
    if (!service) throw new AppError('NOT_FOUND', 'streamingServices.notFound');
    if (!service.isActive) throw new AppError('VALIDATION_ERROR', 'subscriptions.serviceInactive');
    if (input.status === 'active' && (await this.store.findActiveByUserAndService(command.userId, input.streamingServiceId))) {
      throw new AppError('CONFLICT', 'subscriptions.alreadyActive');
    }
    const created = await this.store.create(input);
    await this.cacheInvalidator?.onUserSubscriptionsChanged(command.userId);
    logger.info('User created subscription', { userId: command.userId, subscriptionId: created.id, streamingServiceId: input.streamingServiceId });
    return created;
  }

  async update(command: UpdateSubscriptionCommand): Promise<UserSubscription> {
    const subscriptionId = validateUuid(command.subscriptionId);
    if (!hasUpdateFields(command)) throw new AppError('VALIDATION_ERROR', 'subscriptions.invalidUpdate');
    const existing = await this.store.findByIdForUser(command.userId, subscriptionId);
    if (!existing) throw new AppError('NOT_FOUND', 'subscriptions.notFound');
    const patch = buildSubscriptionUpdatePatch(command, existing, this.today());
    const updated = await this.store.update(patch);
    if (!updated) throw new AppError('NOT_FOUND', 'subscriptions.notFound');
    await this.cacheInvalidator?.onUserSubscriptionsChanged(command.userId);
    logger.info('User updated subscription', { userId: command.userId, subscriptionId: updated.id, streamingServiceId: updated.streamingServiceId });
    return updated;
  }

  async inactivate(command: InactivateSubscriptionCommand): Promise<UserSubscription> {
    const subscriptionId = validateUuid(command.subscriptionId);
    const existing = await this.store.findByIdForUser(command.userId, subscriptionId);
    if (!existing) throw new AppError('NOT_FOUND', 'subscriptions.notFound');
    if (existing.status === 'inactive') throw new AppError('CONFLICT', 'subscriptions.alreadyInactive');
    const endDate = validateRequiredEndDate(command.endDate, existing.startDate, this.today());
    const updated = await this.store.inactivate({ userId: command.userId, subscriptionId, endDate });
    if (!updated) throw new AppError('CONFLICT', 'subscriptions.alreadyInactive');
    await this.cacheInvalidator?.onUserSubscriptionsChanged(command.userId);
    logger.info('User inactivated subscription', { userId: command.userId, subscriptionId: updated.id, streamingServiceId: updated.streamingServiceId });
    return updated;
  }

  async delete(command: DeleteSubscriptionCommand): Promise<void> {
    const subscriptionId = validateUuid(command.subscriptionId);
    const existing = await this.store.findByIdForUser(command.userId, subscriptionId);
    if (!existing) throw new AppError('NOT_FOUND', 'subscriptions.notFound');
    const deleted = await this.store.deleteForUser(command.userId, subscriptionId);
    if (!deleted) throw new AppError('NOT_FOUND', 'subscriptions.notFound');
    await this.cacheInvalidator?.onUserSubscriptionsChanged(command.userId);
    logger.info('User deleted subscription', { userId: command.userId, subscriptionId, streamingServiceId: existing.streamingServiceId });
  }
}
