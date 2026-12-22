import { describe, expect, it } from 'vitest';
import { AUDIO_PREFERENCE_VALUES, SUPPORTED_AUDIO_LANGUAGES } from '../types/audioPreference';
import { AppError } from '../types/error';
import {
  validateAudioPreference,
  validateLanguageCodeList,
  validatePreferredAudioLanguage,
  validateSubtitledOnlyConsistency,
} from './audioPreferenceValidation';

describe('audioPreferenceValidation (UT-01)', () => {
  it('accepts all 5 audio preference levels, null, empty string, and undefined', () => {
    for (const value of AUDIO_PREFERENCE_VALUES) {
      expect(validateAudioPreference(value)).toBe(value);
    }
    expect(validateAudioPreference(null)).toBeNull();
    expect(validateAudioPreference('')).toBeNull();
    expect(validateAudioPreference(undefined)).toBeUndefined();
  });

  it('rejects unrecognized audio preference values with profile.invalidAudioPreference', () => {
    expect(() => validateAudioPreference('original_only')).toThrowError(AppError);
    expect(() => validateAudioPreference(123)).toThrowError(AppError);
    try {
      validateAudioPreference('invalid');
    } catch (error) {
      expect((error as AppError).messageKey).toBe('profile.invalidAudioPreference');
    }
  });

  it('accepts all curated language codes, null, empty string, and undefined', () => {
    for (const code of SUPPORTED_AUDIO_LANGUAGES) {
      expect(validatePreferredAudioLanguage(code)).toBe(code);
    }
    expect(validatePreferredAudioLanguage(null)).toBeNull();
    expect(validatePreferredAudioLanguage('')).toBeNull();
    expect(validatePreferredAudioLanguage(undefined)).toBeUndefined();
  });

  it('rejects unsupported language codes with profile.invalidPreferredAudioLanguage', () => {
    try {
      validatePreferredAudioLanguage('portugues');
      expect.fail('Expected validation error');
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).messageKey).toBe('profile.invalidPreferredAudioLanguage');
    }
  });

  it('deduplicates valid language lists and rejects non-arrays or unsupported codes', () => {
    expect(validateLanguageCodeList(undefined)).toBeUndefined();
    expect(validateLanguageCodeList(['pt-BR', 'en', 'pt-BR'])).toEqual(['pt-BR', 'en']);
    expect(() => validateLanguageCodeList('pt-BR')).toThrowError(AppError);
    expect(() => validateLanguageCodeList(['pt-BR', 'xx-YY'])).toThrowError(AppError);
  });

  it('rejects subtitledOnly combined with non-empty dubbedLanguages', () => {
    expect(() => validateSubtitledOnlyConsistency(false, ['pt-BR'])).not.toThrow();
    expect(() => validateSubtitledOnlyConsistency(true, [])).not.toThrow();
    try {
      validateSubtitledOnlyConsistency(true, ['pt-BR']);
      expect.fail('Expected conflict error');
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).messageKey).toBe('seriesAvailability.subtitledOnlyConflict');
    }
  });
});
