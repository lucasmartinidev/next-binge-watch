import type { UserRole } from './auth';
import type { SubscriptionServiceSummary } from './subscription';

export type AvailabilityStatus = 'current' | 'upcoming' | 'past';

export type AvailabilityViewer = {
  id: string;
  role: UserRole;
};

export type StoredSeriesAvailability = {
  id: string;
  seriesId: number;
  streamingServiceId: string;
  service: SubscriptionServiceSummary;
  countryCode: string;
  availableFrom: string | null;
  availableTo: string | null;
  isSubscribed: boolean;
  createdByUserId: string | null;
  createdByUsername: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SeriesStreamingAvailability = {
  id: string;
  seriesId: number;
  streamingServiceId: string;
  service: SubscriptionServiceSummary;
  countryCode: string;
  availableFrom: string | null;
  availableTo: string | null;
  availabilityStatus: AvailabilityStatus;
  isSubscribed: boolean;
  canManage: boolean;
  createdByUsername: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateSeriesAvailabilityInput = {
  streamingServiceId: string;
  countryCode?: string;
  availableFrom?: string | null;
  availableTo?: string | null;
};

export type UpdateSeriesAvailabilityInput = {
  streamingServiceId?: string;
  countryCode?: string;
  availableFrom?: string | null;
  availableTo?: string | null;
};

export type CreateStoredSeriesAvailabilityInput = {
  id: string;
  seriesId: number;
  streamingServiceId: string;
  countryCode: string;
  availableFrom: string | null;
  availableTo: string | null;
  createdByUserId: string;
};

export type UpdateStoredSeriesAvailabilityInput = {
  entryId: string;
  seriesId: number;
  streamingServiceId: string;
  countryCode: string;
  availableFrom: string | null;
  availableTo: string | null;
  updatedByUserId: string;
};
