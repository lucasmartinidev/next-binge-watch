import type { AudioLanguageCode } from './audioPreference';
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
  dubbedLanguages: AudioLanguageCode[];
  subtitleLanguages: AudioLanguageCode[];
  subtitledOnly: boolean;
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
  dubbedLanguages: AudioLanguageCode[];
  subtitleLanguages: AudioLanguageCode[];
  subtitledOnly: boolean;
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
  dubbedLanguages?: AudioLanguageCode[];
  subtitleLanguages?: AudioLanguageCode[];
  subtitledOnly?: boolean;
};

export type UpdateSeriesAvailabilityInput = {
  streamingServiceId?: string;
  countryCode?: string;
  availableFrom?: string | null;
  availableTo?: string | null;
  dubbedLanguages?: AudioLanguageCode[];
  subtitleLanguages?: AudioLanguageCode[];
  subtitledOnly?: boolean;
};

export type CreateStoredSeriesAvailabilityInput = {
  id: string;
  seriesId: number;
  streamingServiceId: string;
  countryCode: string;
  availableFrom: string | null;
  availableTo: string | null;
  dubbedLanguages: AudioLanguageCode[];
  subtitleLanguages: AudioLanguageCode[];
  subtitledOnly: boolean;
  createdByUserId: string;
};

export type UpdateStoredSeriesAvailabilityInput = {
  entryId: string;
  seriesId: number;
  streamingServiceId: string;
  countryCode: string;
  availableFrom: string | null;
  availableTo: string | null;
  dubbedLanguages: AudioLanguageCode[];
  subtitleLanguages: AudioLanguageCode[];
  subtitledOnly: boolean;
  updatedByUserId: string;
};
