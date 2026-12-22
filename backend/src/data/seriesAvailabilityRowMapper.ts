import type { AudioLanguageCode } from '../types/audioPreference';
import type { StoredSeriesAvailability } from '../types/seriesAvailability';
import { toIsoTimestamp } from './watchlistRowMapper';

function toLanguageArray(value: unknown): AudioLanguageCode[] {
  return Array.isArray(value) ? (value.map(String) as AudioLanguageCode[]) : [];
}

export function mapSeriesAvailabilityRow(row: Record<string, unknown>): StoredSeriesAvailability {
  return {
    id: String(row.id),
    seriesId: Number(row.series_id),
    streamingServiceId: String(row.streaming_service_id),
    service: {
      id: String(row.streaming_service_id),
      name: String(row.service_name),
      websiteUrl: String(row.service_website_url),
      logoUrl: row.service_logo_url === null ? null : String(row.service_logo_url),
      isActive: Boolean(row.service_is_active),
    },
    countryCode: String(row.country_code),
    availableFrom: row.available_from === null ? null : String(row.available_from),
    availableTo: row.available_to === null ? null : String(row.available_to),
    dubbedLanguages: toLanguageArray(row.dubbed_languages),
    subtitleLanguages: toLanguageArray(row.subtitle_languages),
    subtitledOnly: Boolean(row.subtitled_only),
    isSubscribed: Boolean(row.is_subscribed),
    createdByUserId: row.created_by_user_id === null ? null : String(row.created_by_user_id),
    createdByUsername: row.created_by_username === null ? null : String(row.created_by_username),
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}
