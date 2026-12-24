import { useI18n } from '@/hooks/useI18n';
import {
  AUDIO_PREFERENCE_VALUES,
  SUPPORTED_AUDIO_LANGUAGES,
  type AudioLanguageCode,
  type AudioPreference,
} from '@/types/audioPreference';
import { AUDIO_LANGUAGE_LABEL_KEYS, AUDIO_PREFERENCE_LABEL_KEYS } from './audioPreferenceLabels';

type SelectOption = { value: string; label: string };

type PreferenceSelectProps = {
  id: string;
  label: string;
  emptyLabel: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
};

function PreferenceSelect({ id, label, emptyLabel, value, options, onChange }: PreferenceSelectProps) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-semibold text-ds-text">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-[40px] w-full rounded-control border border-ds-border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent"
      >
        <option value="">{emptyLabel}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}

type ProfileAudioPreferenceFieldsProps = {
  baseId: string;
  audioPreference: AudioPreference | '';
  preferredAudioLanguage: AudioLanguageCode | '';
  onChangeMode: (value: AudioPreference | '') => void;
  onChangeLanguage: (value: AudioLanguageCode | '') => void;
};

export function ProfileAudioPreferenceFields(props: ProfileAudioPreferenceFieldsProps) {
  const { baseId, audioPreference, preferredAudioLanguage, onChangeMode, onChangeLanguage } = props;
  const { t } = useI18n();
  const modeOptions = AUDIO_PREFERENCE_VALUES.map((v) => ({ value: v, label: t(AUDIO_PREFERENCE_LABEL_KEYS[v]) }));
  const langOptions = SUPPORTED_AUDIO_LANGUAGES.map((c) => ({ value: c, label: t(AUDIO_LANGUAGE_LABEL_KEYS[c]) }));
  return (
    <fieldset className="space-y-3 rounded-control border border-ds-border/80 bg-ds-elevated/40 p-4">
      <legend className="px-1 text-xs font-bold uppercase tracking-wider text-ds-accent">
        {t('audioPrefHeading')}
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <PreferenceSelect id={`${baseId}-audio-pref`} label={t('audioPrefModeLabel')} emptyLabel={t('audioPrefNotSpecified')} value={audioPreference} options={modeOptions} onChange={(v) => onChangeMode(v as AudioPreference | '')} />
        <PreferenceSelect id={`${baseId}-audio-lang`} label={t('audioPrefLanguageLabel')} emptyLabel={t('audioPrefNotSpecified')} value={preferredAudioLanguage} options={langOptions} onChange={(v) => onChangeLanguage(v as AudioLanguageCode | '')} />
      </div>
    </fieldset>
  );
}
