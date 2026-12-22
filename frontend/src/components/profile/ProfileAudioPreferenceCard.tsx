import { Headphones } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import type { AudioLanguageCode, AudioPreference } from '@/types/audioPreference';
import type { ProfileVisibility } from '@/types/userProfile';
import { AUDIO_LANGUAGE_LABEL_KEYS, AUDIO_PREFERENCE_LABEL_KEYS } from './audioPreferenceLabels';
import { ProfileVisibilityBadge } from './ProfileVisibilityBadge';

type ProfileAudioPreferenceCardProps = {
  audioPreference: AudioPreference | null;
  preferredAudioLanguage: AudioLanguageCode | null;
  visibility?: ProfileVisibility;
  isOwner: boolean;
};

export function ProfileAudioPreferenceCard({
  audioPreference,
  preferredAudioLanguage,
  visibility,
  isOwner,
}: ProfileAudioPreferenceCardProps) {
  const { t } = useI18n();
  if (!isOwner && !audioPreference && !preferredAudioLanguage) return null;
  const modeLabel = audioPreference ? t(AUDIO_PREFERENCE_LABEL_KEYS[audioPreference]) : null;
  const langLabel = preferredAudioLanguage ? t(AUDIO_LANGUAGE_LABEL_KEYS[preferredAudioLanguage]) : null;
  const summaryText = [modeLabel, langLabel].filter(Boolean).join(' · ');
  return (
    <section aria-labelledby="profile-audio-pref-heading" className="rounded-panel border border-ds-border bg-ds-surface/85 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="profile-audio-pref-heading" className="inline-flex items-center gap-2 font-display text-lg font-bold text-ds-text">
          <Headphones className="h-5 w-5 text-ds-accent" aria-hidden="true" />
          <span>{t('audioPrefHeading')}</span>
        </h2>
        {visibility ? <ProfileVisibilityBadge visibility={visibility} /> : null}
      </div>
      {summaryText ? (
        <p className="inline-flex items-center rounded-pill border border-ds-accent/40 bg-ds-accent/10 px-3 py-1.5 text-sm font-semibold text-ds-text">
          {summaryText}
        </p>
      ) : (
        <p className="text-sm text-ds-muted">{t('audioPrefEmptyOwner')}</p>
      )}
    </section>
  );
}
