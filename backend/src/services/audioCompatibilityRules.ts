import type { AudioLanguageCode } from '../types/audioPreference';
import type { SeriesStreamingAvailability } from '../types/seriesAvailability';
import type { AudioCompatibilityEvaluation } from '../types/seriesShareContext';

export const NEUTRAL_COMPATIBILITY: AudioCompatibilityEvaluation = {
  status: 'neutral',
  severity: 'none',
  reason: 'no_preference',
  matchingPlatformNames: [],
  conflictingPlatformNames: [],
};

export const UNKNOWN_COMPATIBILITY: AudioCompatibilityEvaluation = {
  status: 'unknown',
  severity: 'none',
  reason: 'no_metadata',
  matchingPlatformNames: [],
  conflictingPlatformNames: [],
};

function uniqueNames(entries: SeriesStreamingAvailability[]): string[] {
  return [...new Set(entries.map((entry) => entry.service.name))];
}

function matchesDubbed(item: SeriesStreamingAvailability, lang: AudioLanguageCode | null): boolean {
  if (item.subtitledOnly) {
    return false;
  }
  return lang === null ? item.dubbedLanguages.length > 0 : item.dubbedLanguages.includes(lang);
}

function matchesSubtitled(item: SeriesStreamingAvailability, lang: AudioLanguageCode | null): boolean {
  return lang === null
    ? item.subtitledOnly || item.subtitleLanguages.length > 0
    : item.subtitleLanguages.includes(lang);
}

export function evaluateDubbedEntries(
  entries: SeriesStreamingAvailability[],
  preferredLanguage: AudioLanguageCode | null,
  isStrict: boolean,
): AudioCompatibilityEvaluation {
  const withMeta = entries.filter((item) => item.subtitledOnly || item.dubbedLanguages.length > 0);
  if (withMeta.length === 0) {
    return UNKNOWN_COMPATIBILITY;
  }
  const matches = withMeta.filter((item) => matchesDubbed(item, preferredLanguage));
  if (matches.length > 0) {
    return {
      status: 'compatible',
      severity: 'none',
      reason: 'dubbed_available',
      matchingPlatformNames: uniqueNames(matches),
      conflictingPlatformNames: [],
    };
  }
  const allSubtitledOnly = withMeta.every((item) => item.subtitledOnly);
  return {
    status: 'incompatible',
    severity: isStrict ? 'warning' : 'info',
    reason: allSubtitledOnly ? 'subtitled_only_platform' : 'missing_dubbed_language',
    matchingPlatformNames: [],
    conflictingPlatformNames: uniqueNames(withMeta),
  };
}

export function evaluateSubtitledEntries(
  entries: SeriesStreamingAvailability[],
  preferredLanguage: AudioLanguageCode | null,
  isStrict: boolean,
): AudioCompatibilityEvaluation {
  const withMeta = entries.filter((item) => item.subtitledOnly || item.subtitleLanguages.length > 0);
  if (withMeta.length === 0) {
    return UNKNOWN_COMPATIBILITY;
  }
  const matches = withMeta.filter((item) => matchesSubtitled(item, preferredLanguage));
  if (matches.length > 0) {
    return {
      status: 'compatible',
      severity: 'none',
      reason: 'subtitled_available',
      matchingPlatformNames: uniqueNames(matches),
      conflictingPlatformNames: [],
    };
  }
  return {
    status: 'incompatible',
    severity: isStrict ? 'warning' : 'info',
    reason: 'missing_subtitle_language',
    matchingPlatformNames: [],
    conflictingPlatformNames: uniqueNames(withMeta),
  };
}
