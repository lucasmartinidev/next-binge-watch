import {
  AUDIO_PREFERENCE_VALUES,
  SUPPORTED_AUDIO_LANGUAGES,
  type AudioLanguageCode,
  type AudioPreference,
} from '../types/audioPreference';
import { AppError, type MessageKey } from '../types/error';

const AUDIO_PREFERENCE_SET = new Set<string>(AUDIO_PREFERENCE_VALUES);
const AUDIO_LANGUAGE_SET = new Set<string>(SUPPORTED_AUDIO_LANGUAGES);

export function isAudioPreference(value: unknown): value is AudioPreference {
  return typeof value === 'string' && AUDIO_PREFERENCE_SET.has(value);
}

export function isAudioLanguageCode(value: unknown): value is AudioLanguageCode {
  return typeof value === 'string' && AUDIO_LANGUAGE_SET.has(value);
}

export function validateAudioPreference(raw: unknown): AudioPreference | null | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (raw === null || raw === '') {
    return null;
  }
  if (!isAudioPreference(raw)) {
    throw new AppError('VALIDATION_ERROR', 'profile.invalidAudioPreference');
  }
  return raw;
}

export function validatePreferredAudioLanguage(raw: unknown): AudioLanguageCode | null | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (raw === null || raw === '') {
    return null;
  }
  if (!isAudioLanguageCode(raw)) {
    throw new AppError('VALIDATION_ERROR', 'profile.invalidPreferredAudioLanguage');
  }
  return raw;
}

export function validateLanguageCodeList(
  raw: unknown,
  errorKey: MessageKey = 'seriesAvailability.invalidLanguageList',
): AudioLanguageCode[] | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (!Array.isArray(raw)) {
    throw new AppError('VALIDATION_ERROR', errorKey);
  }
  const seen = new Set<AudioLanguageCode>();
  for (const item of raw) {
    if (!isAudioLanguageCode(item)) {
      throw new AppError('VALIDATION_ERROR', errorKey);
    }
    seen.add(item);
  }
  return Array.from(seen);
}

export function validateSubtitledOnlyConsistency(
  subtitledOnly: boolean,
  dubbedLanguages: AudioLanguageCode[],
): void {
  if (subtitledOnly && dubbedLanguages.length > 0) {
    throw new AppError('VALIDATION_ERROR', 'seriesAvailability.subtitledOnlyConflict');
  }
}
