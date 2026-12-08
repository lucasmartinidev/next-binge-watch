export type SubscriptionStatus = 'active' | 'inactive';

export type SubscriptionStatusFilter = 'all' | SubscriptionStatus;

export type RenewalPeriod = 'monthly' | 'yearly';

export type SubscriptionServiceSummary = {
  id: string;
  name: string;
  websiteUrl: string;
  logoUrl: string | null;
  isActive: boolean;
};

export type UserSubscription = {
  id: string;
  streamingServiceId: string;
  service: SubscriptionServiceSummary;
  status: SubscriptionStatus;
  startDate: string;
  endDate: string | null;
  renewalPeriod: RenewalPeriod;
  price: number | null;
  currency: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SubscriptionSummary = {
  activeCount: number;
  inactiveCount: number;
  pricedActiveCount: number;
  unpricedActiveCount: number;
  estimatedMonthlySpend: number;
  currency: 'BRL';
  activeServiceIds: string[];
};

export type SubscriptionsResponse = {
  subscriptions: UserSubscription[];
  summary: SubscriptionSummary;
};

export type SubscriptionResponse = {
  subscription: UserSubscription;
};

export type CreateSubscriptionInput = {
  streamingServiceId: string;
  startDate: string;
  endDate?: string | null;
  renewalPeriod: RenewalPeriod;
  price?: number | null;
  currency?: string;
  notes?: string | null;
};

export type UpdateSubscriptionInput = {
  startDate?: string;
  endDate?: string;
  renewalPeriod?: RenewalPeriod;
  price?: number | null;
  notes?: string | null;
};

export type InactivateSubscriptionInput = {
  endDate: string;
};

export type CreateStoredSubscriptionInput = {
  id: string;
  userId: string;
  streamingServiceId: string;
  status: SubscriptionStatus;
  startDate: string;
  endDate: string | null;
  renewalPeriod: RenewalPeriod;
  price: number | null;
  currency: string;
  notes: string | null;
};

export type UpdateStoredSubscriptionInput = {
  userId: string;
  subscriptionId: string;
  startDate?: string;
  endDate?: string;
  renewalPeriod?: RenewalPeriod;
  price?: number | null;
  notes?: string | null;
};

export type InactivateStoredSubscriptionInput = {
  userId: string;
  subscriptionId: string;
  endDate: string;
};
