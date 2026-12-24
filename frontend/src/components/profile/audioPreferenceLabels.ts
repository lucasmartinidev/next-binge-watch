import type { TranslationKey } from '@/i18n/en';
import type { AudioLanguageCode, AudioPreference } from '@/types/audioPreference';

export const AUDIO_PREFERENCE_LABEL_KEYS: Record<AudioPreference, TranslationKey> = {
  dubbed_only: 'audioPrefDubbedOnly',
  prefer_dubbed: 'audioPrefPreferDubbed',
  no_preference: 'audioPrefNoPreference',
  prefer_subtitled: 'audioPrefPreferSubtitled',
  subtitled_only: 'audioPrefSubtitledOnly',
};

export const AUDIO_LANGUAGE_LABEL_KEYS: Record<AudioLanguageCode, TranslationKey> = {
  'pt-BR': 'audioLangPtBR',
  en: 'audioLangEn',
  es: 'audioLangEs',
  ja: 'audioLangJa',
  ko: 'audioLangKo',
  fr: 'audioLangFr',
  de: 'audioLangDe',
  it: 'audioLangIt',
  zh: 'audioLangZh',
  'pt-PT': 'audioLangPtPT',
};

export function formatShortLanguageCode(code: AudioLanguageCode): string {
  return code.toUpperCase();
}
