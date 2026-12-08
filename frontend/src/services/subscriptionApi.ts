import type { Locale } from '@/types/locale';
import type {
  CreateSubscriptionInput,
  SubscriptionsResponse,
  SubscriptionStatusFilter,
  UpdateSubscriptionInput,
  UserSubscription,
} from '@/types/subscription';
import { apiRequest } from './apiClient';

function buildListPath(status: SubscriptionStatusFilter): string {
  return status === 'all' ? '/api/subscriptions' : `/api/subscriptions?status=${encodeURIComponent(status)}`;
}

export function listSubscriptions(
  status: SubscriptionStatusFilter,
  locale: Locale,
  signal?: AbortSignal,
): Promise<SubscriptionsResponse> {
  return apiRequest<SubscriptionsResponse>(buildListPath(status), { locale, signal });
}

export async function createSubscription(input: CreateSubscriptionInput, locale: Locale): Promise<UserSubscription> {
  const response = await apiRequest<{ subscription: UserSubscription }>('/api/subscriptions', {
    method: 'POST',
    locale,
    body: input,
  });
  return response.subscription;
}

export async function updateSubscription(
  subscriptionId: string,
  patch: UpdateSubscriptionInput,
  locale: Locale,
): Promise<UserSubscription> {
  const response = await apiRequest<{ subscription: UserSubscription }>(
    `/api/subscriptions/${encodeURIComponent(subscriptionId)}`,
    { method: 'PATCH', locale, body: patch },
  );
  return response.subscription;
}

export async function inactivateSubscription(
  subscriptionId: string,
  endDate: string,
  locale: Locale,
): Promise<UserSubscription> {
  const response = await apiRequest<{ subscription: UserSubscription }>(
    `/api/subscriptions/${encodeURIComponent(subscriptionId)}/inactivate`,
    { method: 'PATCH', locale, body: { endDate } },
  );
  return response.subscription;
}

export function deleteSubscription(subscriptionId: string, locale: Locale): Promise<void> {
  return apiRequest<void>(`/api/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    method: 'DELETE',
    locale,
  });
}
