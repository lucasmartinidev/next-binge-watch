export const AUDIO_PREFERENCE_VALUES = [
  'dubbed_only',
  'prefer_dubbed',
  'no_preference',
  'prefer_subtitled',
  'subtitled_only',
] as const;

export type AudioPreference = (typeof AUDIO_PREFERENCE_VALUES)[number];

export const SUPPORTED_AUDIO_LANGUAGES = [
  'pt-BR',
  'en',
  'es',
  'ja',
  'ko',
  'fr',
  'de',
  'it',
  'zh',
  'pt-PT',
] as const;

export type AudioLanguageCode = (typeof SUPPORTED_AUDIO_LANGUAGES)[number];
