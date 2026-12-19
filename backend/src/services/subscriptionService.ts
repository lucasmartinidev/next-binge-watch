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
  buildCreateSubscriptionInput, buildSubscriptionUpdatePatch, hasUpdateFields,
  type CreateSubscriptionCommand, type DeleteSubscriptionCommand, type InactivateSubscriptionCommand,
  type ListSubscriptionsCommand, type UpdateSubscriptionCommand,
} from './subscriptionPatchHelper';
import { calculateSubscriptionSummary } from './subscriptionSummary';
import { validateRequiredEndDate, validateSubscriptionStatusFilter } from './subscriptionValidation';
import { validateUuid } from './userValidation';

export type SubscriptionServiceDeps = {
  store: SubscriptionStore; streamingServiceStore: StreamingServiceStore; cacheInvalidator?: UserCacheInvalidator;
  now?: () => Date; timeZone?: string;
};

export class SubscriptionService {
  private readonly now: () => Date;
  private readonly timeZone: string;

  constructor(private readonly deps: SubscriptionServiceDeps) {
    this.now = deps.now ?? (() => new Date());
    this.timeZone = deps.timeZone ?? loadTimezoneConfig();
  }

  private today(): string { return getTodayCalendarDate(this.now(), this.timeZone); }

  private async afterMutation(message: string, userId: string, item: { id: string; streamingServiceId: string }): Promise<void> {
    await this.deps.cacheInvalidator?.onUserSubscriptionsChanged(userId);
    logger.info(message, { userId, subscriptionId: item.id, streamingServiceId: item.streamingServiceId });
  }

  async listForUser(command: ListSubscriptionsCommand): Promise<SubscriptionsResponse> {
    const statusFilter = validateSubscriptionStatusFilter(command.status);
    const all = await this.deps.store.listAllForUser(command.userId);
    const summary = calculateSubscriptionSummary(all);
    const subscriptions = statusFilter === 'all' ? all : all.filter((item) => item.status === statusFilter);
    return { subscriptions, summary };
  }

  async create(command: CreateSubscriptionCommand): Promise<UserSubscription> {
    const input = buildCreateSubscriptionInput(randomUUID(), command, this.today());
    const service = await this.deps.streamingServiceStore.findById(input.streamingServiceId);
    if (!service) throw new AppError('NOT_FOUND', 'streamingServices.notFound');
    if (!service.isActive) throw new AppError('VALIDATION_ERROR', 'subscriptions.serviceInactive');
    if (input.status === 'active' && (await this.deps.store.findActiveByUserAndService(command.userId, input.streamingServiceId))) {
      throw new AppError('CONFLICT', 'subscriptions.alreadyActive');
    }
    const created = await this.deps.store.create(input);
    await this.afterMutation('User created subscription', command.userId, created);
    return created;
  }

  async update(command: UpdateSubscriptionCommand): Promise<UserSubscription> {
    const subscriptionId = validateUuid(command.subscriptionId);
    if (!hasUpdateFields(command)) throw new AppError('VALIDATION_ERROR', 'subscriptions.invalidUpdate');
    const existing = await this.deps.store.findByIdForUser(command.userId, subscriptionId);
    if (!existing) throw new AppError('NOT_FOUND', 'subscriptions.notFound');
    const updated = await this.deps.store.update(buildSubscriptionUpdatePatch(command, existing, this.today()));
    if (!updated) throw new AppError('NOT_FOUND', 'subscriptions.notFound');
    await this.afterMutation('User updated subscription', command.userId, updated);
    return updated;
  }

  async inactivate(command: InactivateSubscriptionCommand): Promise<UserSubscription> {
    const subscriptionId = validateUuid(command.subscriptionId);
    const existing = await this.deps.store.findByIdForUser(command.userId, subscriptionId);
    if (!existing) throw new AppError('NOT_FOUND', 'subscriptions.notFound');
    if (existing.status === 'inactive') throw new AppError('CONFLICT', 'subscriptions.alreadyInactive');
    const endDate = validateRequiredEndDate(command.endDate, existing.startDate, this.today());
    const updated = await this.deps.store.inactivate({ userId: command.userId, subscriptionId, endDate });
    if (!updated) throw new AppError('CONFLICT', 'subscriptions.alreadyInactive');
    await this.afterMutation('User inactivated subscription', command.userId, updated);
    return updated;
  }

  async delete(command: DeleteSubscriptionCommand): Promise<void> {
    const subscriptionId = validateUuid(command.subscriptionId);
    const existing = await this.deps.store.findByIdForUser(command.userId, subscriptionId);
    if (!existing) throw new AppError('NOT_FOUND', 'subscriptions.notFound');
    if (!(await this.deps.store.deleteForUser(command.userId, subscriptionId))) throw new AppError('NOT_FOUND', 'subscriptions.notFound');
    await this.afterMutation('User deleted subscription', command.userId, { id: subscriptionId, streamingServiceId: existing.streamingServiceId });
  }
}
