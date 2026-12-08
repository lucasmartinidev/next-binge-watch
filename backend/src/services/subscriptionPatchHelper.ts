import { AppError } from '../types/error';
import type { CreateStoredSubscriptionInput, SubscriptionStatus, UpdateStoredSubscriptionInput, UserSubscription } from '../types/subscription';
import {
  validateCurrency,
  validateNotes,
  validateOptionalEndDate,
  validateOptionalPrice,
  validateRenewalPeriod,
  validateRequiredEndDate,
  validateStartDate,
} from './subscriptionValidation';
import { validateUuid } from './userValidation';

export type ListSubscriptionsCommand = { userId: string; status?: unknown };
export type DeleteSubscriptionCommand = { userId: string; subscriptionId: unknown };
export type InactivateSubscriptionCommand = { userId: string; subscriptionId: unknown; endDate: unknown };

export type CreateSubscriptionCommand = {
  userId: string;
  streamingServiceId: unknown;
  startDate: unknown;
  endDate?: unknown;
  renewalPeriod: unknown;
  price?: unknown;
  currency?: unknown;
  notes?: unknown;
};

export type UpdateSubscriptionCommand = {
  userId: string;
  subscriptionId: unknown;
  startDate?: unknown;
  endDate?: unknown;
  renewalPeriod?: unknown;
  price?: unknown;
  notes?: unknown;
};

export function hasUpdateFields(command: UpdateSubscriptionCommand): boolean {
  return (
    command.startDate !== undefined ||
    command.endDate !== undefined ||
    command.renewalPeriod !== undefined ||
    command.price !== undefined ||
    command.notes !== undefined
  );
}

export function buildCreateSubscriptionInput(
  id: string,
  command: CreateSubscriptionCommand,
  today: string,
): CreateStoredSubscriptionInput {
  const streamingServiceId = validateUuid(command.streamingServiceId);
  const startDate = validateStartDate(command.startDate, today);
  const endDate = validateOptionalEndDate(command.endDate, startDate, today);
  const status: SubscriptionStatus = endDate === null ? 'active' : 'inactive';
  return {
    id,
    userId: command.userId,
    streamingServiceId,
    status,
    startDate,
    endDate,
    renewalPeriod: validateRenewalPeriod(command.renewalPeriod),
    price: validateOptionalPrice(command.price),
    currency: validateCurrency(command.currency),
    notes: validateNotes(command.notes),
  };
}

function resolveUpdatedEndDate(
  rawEndDate: unknown,
  ctx: { existing: UserSubscription; startDate: string; today: string },
): string {
  if (ctx.existing.status === 'active') throw new AppError('VALIDATION_ERROR', 'subscriptions.useInactivateEndpoint');
  if (rawEndDate === null || (typeof rawEndDate === 'string' && !rawEndDate.trim())) {
    throw new AppError('VALIDATION_ERROR', 'subscriptions.cannotReactivate');
  }
  return validateRequiredEndDate(rawEndDate, ctx.startDate, ctx.today);
}

export function buildSubscriptionUpdatePatch(
  command: UpdateSubscriptionCommand,
  existing: UserSubscription,
  today: string,
): UpdateStoredSubscriptionInput {
  const patch: UpdateStoredSubscriptionInput = { userId: command.userId, subscriptionId: existing.id };
  const nextStartDate = command.startDate !== undefined ? validateStartDate(command.startDate, today) : existing.startDate;
  if (command.startDate !== undefined) patch.startDate = nextStartDate;
  if (command.endDate !== undefined) {
    patch.endDate = resolveUpdatedEndDate(command.endDate, { existing, startDate: nextStartDate, today });
  } else if (existing.endDate !== null && nextStartDate > existing.endDate) {
    throw new AppError('VALIDATION_ERROR', 'subscriptions.endDateBeforeStart');
  }
  if (command.renewalPeriod !== undefined) patch.renewalPeriod = validateRenewalPeriod(command.renewalPeriod);
  if (command.price !== undefined) patch.price = validateOptionalPrice(command.price);
  if (command.notes !== undefined) patch.notes = validateNotes(command.notes);
  return patch;
}
