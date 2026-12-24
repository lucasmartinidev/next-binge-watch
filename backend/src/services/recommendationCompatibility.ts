import type { AudioLanguageCode, AudioPreference } from '../types/audioPreference';
import type { SeriesStreamingAvailability } from '../types/seriesAvailability';
import type { AudioCompatibilityEvaluation, CandidateStreamingSummary } from '../types/seriesShareContext';
import {
  evaluateDubbedEntries,
  evaluateSubtitledEntries,
  NEUTRAL_COMPATIBILITY,
  UNKNOWN_COMPATIBILITY,
} from './audioCompatibilityRules';

export type AudioCompatibilityInput = {
  audioPreference: AudioPreference;
  preferredAudioLanguage: AudioLanguageCode | null;
  matchingStreamings: CandidateStreamingSummary[];
  currentAvailability: SeriesStreamingAvailability[];
};

function selectRelevantEntries(input: AudioCompatibilityInput): SeriesStreamingAvailability[] {
  const current = input.currentAvailability.filter((item) => item.availabilityStatus === 'current');
  if (input.matchingStreamings.length === 0) {
    return current;
  }
  const matchedIds = new Set(input.matchingStreamings.map((item) => item.streamingServiceId));
  const matched = current.filter((item) => matchedIds.has(item.streamingServiceId));
  return matched.length > 0 ? matched : current;
}

export function matchStreamingSubscriptions(
  subs: CandidateStreamingSummary[],
  currentAvailability: SeriesStreamingAvailability[],
): CandidateStreamingSummary[] {
  const currentIds = new Set(
    currentAvailability
      .filter((entry) => entry.availabilityStatus === 'current')
      .map((entry) => entry.streamingServiceId),
  );
  return subs.filter((sub) => currentIds.has(sub.streamingServiceId));
}

export function evaluateAudioCompatibility(input: AudioCompatibilityInput): AudioCompatibilityEvaluation {
  if (input.audioPreference === 'no_preference') {
    return NEUTRAL_COMPATIBILITY;
  }
  const relevant = selectRelevantEntries(input);
  if (relevant.length === 0) {
    return UNKNOWN_COMPATIBILITY;
  }
  if (input.audioPreference === 'dubbed_only' || input.audioPreference === 'prefer_dubbed') {
    return evaluateDubbedEntries(relevant, input.preferredAudioLanguage, input.audioPreference === 'dubbed_only');
  }
  return evaluateSubtitledEntries(relevant, input.preferredAudioLanguage, input.audioPreference === 'subtitled_only');
}
