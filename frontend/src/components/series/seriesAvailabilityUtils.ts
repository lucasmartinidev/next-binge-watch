import type { TranslationKey } from '@/i18n/en';
import type { AudioLanguageCode } from '@/types/audioPreference';
import type { Locale } from '@/types/locale';
import type { PartitionedSeriesAvailability, SeriesStreamingAvailability } from '@/types/seriesAvailability';

const ISO_COUNTRY_PATTERN = /^[A-Z]{2}$/;

export type AvailabilityErrorTarget = 'service' | 'country' | 'dates' | 'form' | null;

export type AvailabilityFormValues = {
  streamingServiceId: string;
  countryCode: string;
  availableFrom: string;
  availableTo: string;
  dubbedLanguages: AudioLanguageCode[];
  subtitleLanguages: AudioLanguageCode[];
  subtitledOnly: boolean;
};

export function partitionSeriesAvailability(entries: SeriesStreamingAvailability[]): PartitionedSeriesAvailability {
  const partitioned: PartitionedSeriesAvailability = { current: [], upcoming: [], past: [] };
  for (const entry of entries) {
    partitioned[entry.availabilityStatus].push(entry);
  }
  return partitioned;
}

export function isLeavingInFuture(entry: SeriesStreamingAvailability): boolean {
  return entry.availabilityStatus === 'current' && entry.availableTo !== null;
}

export function normalizeCountryCodeInput(value: string): string {
  return value.trim().toUpperCase();
}

export function validateSeriesAvailabilityForm(input: AvailabilityFormValues): TranslationKey | null {
  if (!input.streamingServiceId.trim()) return 'availabilityErrorServiceRequired';
  if (!ISO_COUNTRY_PATTERN.test(normalizeCountryCodeInput(input.countryCode))) return 'availabilityErrorCountryInvalid';
  if (input.availableFrom && input.availableTo && input.availableTo < input.availableFrom) return 'availabilityErrorDateOrder';
  return null;
}

export function resolveAvailabilityErrorTarget(errorKey: TranslationKey | null): AvailabilityErrorTarget {
  if (errorKey === 'availabilityErrorServiceRequired') return 'service';
  if (errorKey === 'availabilityErrorCountryInvalid') return 'country';
  if (errorKey === 'availabilityErrorDateOrder') return 'dates';
  return null;
}

export function formatAvailabilityDate(isoDate: string | null, locale: Locale): string {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale === 'pt-BR' ? 'pt-BR' : 'en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(parsed);
}
