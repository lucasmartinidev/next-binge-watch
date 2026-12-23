import { AlertTriangle, Check, Info, Lock } from 'lucide-react';
import { AUDIO_PREFERENCE_LABEL_KEYS, formatShortLanguageCode } from '@/components/profile/audioPreferenceLabels';
import { useI18n } from '@/hooks/useI18n';
import type { FriendItem } from '@/types/friendship';
import type { AudioCompatibilityEvaluation, SeriesRecommendationCandidate } from '@/types/seriesShareContext';
import { formatFriendName, formatWatchStatusLabel } from './recommendationFormat';

function CompatibilityBadge({ evalResult }: { evalResult: AudioCompatibilityEvaluation }) {
  const { t } = useI18n();
  if (evalResult.status === 'neutral' || evalResult.status === 'unknown') return null;
  if (evalResult.status === 'compatible') {
    const key = evalResult.reason === 'dubbed_available' ? 'candCompatDubbedOk' : 'candCompatSubtitledOk';
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
        <Check className="h-3 w-3" aria-hidden="true" />
        {t(key).replace('{platforms}', evalResult.matchingPlatformNames.join(', '))}
      </span>
    );
  }
  const platforms = evalResult.conflictingPlatformNames.join(', ');
  const key = evalResult.reason === 'subtitled_only_platform' ? 'candCompatSubtitledOnlyWarn' : evalResult.reason === 'missing_dubbed_language' ? 'candCompatMissingDub' : 'candCompatMissingSub';
  const isWarning = evalResult.severity === 'warning';
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${isWarning ? 'border-amber-400/40 bg-amber-500/15 text-amber-200' : 'border-sky-400/30 bg-sky-500/10 text-sky-200'}`}>
      {isWarning ? <AlertTriangle className="h-3 w-3" aria-hidden="true" /> : <Info className="h-3 w-3" aria-hidden="true" />}
      {t(key).replace('{platforms}', platforms)}
    </span>
  );
}

function CandidateBadges({ candidate }: { candidate: SeriesRecommendationCandidate }) {
  const { t } = useI18n();
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {candidate.alreadyRecommendedByMe ? <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-200">{t('candAlreadyRecommended')}</span> : null}
      {candidate.progressHidden ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300"><Lock className="h-3 w-3" aria-hidden="true" />{t('seriesRecsPrivateProgress')}</span>
      ) : (
        <>
          {candidate.watchStatus ? <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-slate-200">{formatWatchStatusLabel(candidate.watchStatus, t)}</span> : null}
          {candidate.visibleCustomListNames.map((listName) => <span key={listName} className="rounded-full border border-violet-400/30 bg-violet-500/10 px-2 py-0.5 text-[11px] text-violet-200">{listName}</span>)}
        </>
      )}
      {candidate.matchingStreamings.length > 0 ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
          <Check className="h-3 w-3" aria-hidden="true" />
          {t('candSubscribesMatch').replace('{platforms}', candidate.matchingStreamings.map((s) => s.name).join(', '))}
        </span>
      ) : !candidate.subscriptionsHidden && candidate.activeSubscriptions.length > 0 ? (
        <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">{t('candSubscribesTo').replace('{platforms}', candidate.activeSubscriptions.map((s) => s.name).join(', '))}</span>
      ) : null}
      {!candidate.audioPreferenceHidden && candidate.audioPreference ? (
        <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] text-slate-200">
          {t(AUDIO_PREFERENCE_LABEL_KEYS[candidate.audioPreference])}{candidate.preferredAudioLanguage ? ` ${formatShortLanguageCode(candidate.preferredAudioLanguage)}` : ''}
        </span>
      ) : null}
      {candidate.audioCompatibility ? <CompatibilityBadge evalResult={candidate.audioCompatibility} /> : null}
    </div>
  );
}

type Props = {
  friend: FriendItem;
  candidate: SeriesRecommendationCandidate | undefined;
  selected: boolean;
  disabled: boolean;
  onToggle: (userId: string) => void;
};

export function ShareCandidateRow({ friend, candidate, selected, disabled, onToggle }: Props) {
  const displayName = formatFriendName(friend.displayName, friend.username);
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-control border p-3 transition ${selected ? 'border-ds-accent/60 bg-ds-accent/10' : 'border-ds-border bg-ds-elevated/40 hover:border-ds-accent/30'}`}>
      <input type="checkbox" checked={selected} disabled={disabled} onChange={() => onToggle(friend.userId)} className="mt-0.5 h-4 w-4 rounded border-ds-border text-ds-accent focus:ring-ds-accent" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-semibold text-ds-text">{displayName}</span>
          <span className="text-xs text-ds-muted">@{friend.username}</span>
        </div>
        {candidate ? <CandidateBadges candidate={candidate} /> : null}
      </div>
    </label>
  );
}
