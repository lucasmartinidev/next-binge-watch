import type { AudioLanguageCode } from './audioPreference';
import type { SubscriptionServiceSummary } from './subscription';

export type AvailabilityStatus = 'current' | 'upcoming' | 'past';

export type AvailabilityServiceSummary = SubscriptionServiceSummary;

export type SeriesStreamingAvailability = {
  id: string;
  seriesId: number;
  streamingServiceId: string;
  service: AvailabilityServiceSummary;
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

export type PartitionedSeriesAvailability = {
  current: SeriesStreamingAvailability[];
  upcoming: SeriesStreamingAvailability[];
  past: SeriesStreamingAvailability[];
};
