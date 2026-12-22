import { formatShortLanguageCode } from '@/components/profile/audioPreferenceLabels';
import { useI18n } from '@/hooks/useI18n';
import type { AudioLanguageCode } from '@/types/audioPreference';

type AvailabilityLanguageBadgesProps = {
  dubbedLanguages: AudioLanguageCode[];
  subtitleLanguages: AudioLanguageCode[];
  subtitledOnly: boolean;
};

export function AvailabilityLanguageBadges({
  dubbedLanguages,
  subtitleLanguages,
  subtitledOnly,
}: AvailabilityLanguageBadgesProps) {
  const { t } = useI18n();
  const hasDubbed = dubbedLanguages.length > 0;
  const hasSubtitles = subtitleLanguages.length > 0;
  if (!subtitledOnly && !hasDubbed && !hasSubtitles) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5" data-testid="availability-language-badges">
      {subtitledOnly ? (
        <span className="rounded-chip border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
          {t('availBadgeSubtitledOnly')}
        </span>
      ) : null}
      {hasDubbed ? (
        <span className="rounded-chip border border-cyan-400/40 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-semibold text-cyan-200">
          {`${t('availBadgeDubbedPrefix')}: ${dubbedLanguages.map(formatShortLanguageCode).join(', ')}`}
        </span>
      ) : null}
      {hasSubtitles ? (
        <span className="rounded-chip border border-sky-400/40 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-200">
          {`${t('availBadgeSubtitlesPrefix')}: ${subtitleLanguages.map(formatShortLanguageCode).join(', ')}`}
        </span>
      ) : null}
    </div>
  );
}
