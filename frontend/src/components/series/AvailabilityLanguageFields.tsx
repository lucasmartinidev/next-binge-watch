import { AUDIO_LANGUAGE_LABEL_KEYS, formatShortLanguageCode } from '@/components/profile/audioPreferenceLabels';
import { useI18n } from '@/hooks/useI18n';
import { SUPPORTED_AUDIO_LANGUAGES, type AudioLanguageCode } from '@/types/audioPreference';

type LanguageChipGroupProps = {
  legend: string;
  selected: AudioLanguageCode[];
  disabled?: boolean;
  onToggle: (code: AudioLanguageCode) => void;
};

function LanguageChipGroup({ legend, selected, disabled = false, onToggle }: LanguageChipGroupProps) {
  const { t } = useI18n();
  return (
    <fieldset className="space-y-1.5" disabled={disabled}>
      <legend className="text-xs font-medium text-ds-text">{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {SUPPORTED_AUDIO_LANGUAGES.map((code) => {
          const active = selected.includes(code);
          const chipClass = active
            ? 'border-ds-accent bg-ds-accent/20 text-ds-accent'
            : 'border-ds-border bg-ds-surface text-ds-muted hover:text-ds-text';
          return (
            <button key={code} type="button" disabled={disabled} aria-pressed={active} aria-label={`${legend}: ${t(AUDIO_LANGUAGE_LABEL_KEYS[code])}`} onClick={() => onToggle(code)} className={`rounded-chip border px-2 py-1 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent disabled:cursor-not-allowed disabled:opacity-40 ${chipClass}`}>
              {formatShortLanguageCode(code)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function SubtitledOnlyToggle({ id, checked, onChange }: { id: string; checked: boolean; onChange: (checked: boolean) => void }) {
  const { t } = useI18n();
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-2 text-xs text-ds-text">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-ds-border accent-ds-accent" />
      <span>
        <span className="block font-semibold">{t('availSubtitledOnlyLabel')}</span>
        <span className="block text-[11px] text-ds-muted">{t('availSubtitledOnlyHint')}</span>
      </span>
    </label>
  );
}

type AvailabilityLanguageFieldsProps = {
  baseId: string;
  dubbedLanguages: AudioLanguageCode[];
  subtitleLanguages: AudioLanguageCode[];
  subtitledOnly: boolean;
  onChangeDubbed: (languages: AudioLanguageCode[]) => void;
  onChangeSubtitles: (languages: AudioLanguageCode[]) => void;
  onChangeSubtitledOnly: (value: boolean) => void;
};

function toggleLanguage(current: AudioLanguageCode[], code: AudioLanguageCode): AudioLanguageCode[] {
  return current.includes(code) ? current.filter((item) => item !== code) : [...current, code];
}

export function AvailabilityLanguageFields(props: AvailabilityLanguageFieldsProps) {
  const { baseId, dubbedLanguages, subtitleLanguages, subtitledOnly, onChangeDubbed, onChangeSubtitles, onChangeSubtitledOnly } = props;
  const { t } = useI18n();
  const handleToggleSubtitledOnly = (checked: boolean) => {
    onChangeSubtitledOnly(checked);
    if (checked) onChangeDubbed([]);
  };
  return (
    <div className="space-y-3 rounded-control border border-ds-border/80 bg-ds-elevated/40 p-3">
      <p className="text-xs font-bold uppercase tracking-wider text-ds-accent">{t('availLanguagesHeading')}</p>
      <SubtitledOnlyToggle id={`${baseId}-subtitled-only`} checked={subtitledOnly} onChange={handleToggleSubtitledOnly} />
      <LanguageChipGroup legend={t('availDubbedLanguagesLabel')} selected={dubbedLanguages} disabled={subtitledOnly} onToggle={(c) => onChangeDubbed(toggleLanguage(dubbedLanguages, c))} />
      {subtitledOnly ? <p className="text-[11px] text-amber-200">{t('availDubbedDisabledHint')}</p> : null}
      <LanguageChipGroup legend={t('availSubtitleLanguagesLabel')} selected={subtitleLanguages} onToggle={(c) => onChangeSubtitles(toggleLanguage(subtitleLanguages, c))} />
    </div>
  );
}
