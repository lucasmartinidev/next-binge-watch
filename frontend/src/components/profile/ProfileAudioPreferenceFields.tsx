import { useI18n } from '@/hooks/useI18n';
import {
  AUDIO_PREFERENCE_VALUES,
  SUPPORTED_AUDIO_LANGUAGES,
  type AudioLanguageCode,
  type AudioPreference,
} from '@/types/audioPreference';
import { AUDIO_LANGUAGE_LABEL_KEYS, AUDIO_PREFERENCE_LABEL_KEYS } from './audioPreferenceLabels';

type ProfileAudioPreferenceFieldsProps = {
  baseId: string;
  audioPreference: AudioPreference | '';
  preferredAudioLanguage: AudioLanguageCode | '';
  onChangeMode: (value: AudioPreference | '') => void;
  onChangeLanguage: (value: AudioLanguageCode | '') => void;
};

export function ProfileAudioPreferenceFields({
  baseId,
  audioPreference,
  preferredAudioLanguage,
  onChangeMode,
  onChangeLanguage,
}: ProfileAudioPreferenceFieldsProps) {
  const { t } = useI18n();
  return (
    <fieldset className="space-y-3 rounded-control border border-ds-border/80 bg-ds-elevated/40 p-4">
      <legend className="px-1 text-xs font-bold uppercase tracking-wider text-ds-accent">
        {t('audioPrefHeading')}
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor={`${baseId}-audio-pref`} className="block text-xs font-semibold text-ds-text">
            {t('audioPrefModeLabel')}
          </label>
          <select
            id={`${baseId}-audio-pref`}
            value={audioPreference}
            onChange={(event) => onChangeMode(event.target.value as AudioPreference | '')}
            className="min-h-[40px] w-full rounded-control border border-ds-border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent"
          >
            <option value="">{t('audioPrefNotSpecified')}</option>
            {AUDIO_PREFERENCE_VALUES.map((value) => (
              <option key={value} value={value}>{t(AUDIO_PREFERENCE_LABEL_KEYS[value])}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor={`${baseId}-audio-lang`} className="block text-xs font-semibold text-ds-text">
            {t('audioPrefLanguageLabel')}
          </label>
          <select
            id={`${baseId}-audio-lang`}
            value={preferredAudioLanguage}
            onChange={(event) => onChangeLanguage(event.target.value as AudioLanguageCode | '')}
            className="min-h-[40px] w-full rounded-control border border-ds-border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent"
          >
            <option value="">{t('audioPrefNotSpecified')}</option>
            {SUPPORTED_AUDIO_LANGUAGES.map((code) => (
              <option key={code} value={code}>{t(AUDIO_LANGUAGE_LABEL_KEYS[code])}</option>
            ))}
          </select>
        </div>
      </div>
    </fieldset>
  );
}
