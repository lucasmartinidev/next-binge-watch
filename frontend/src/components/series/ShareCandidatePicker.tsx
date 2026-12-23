import { useMemo, useState } from 'react';
import { useI18n } from '@/hooks/useI18n';
import type { FriendCircleSummary } from '@/types/friendCircle';
import type { FriendItem } from '@/types/friendship';
import type { SeriesRecommendationCandidate } from '@/types/seriesShareContext';
import { filterShareCandidates } from './shareCandidateFilters';
import { ShareCandidateRow } from './ShareCandidateRow';

type Props = {
  friends: FriendItem[];
  circles: FriendCircleSummary[];
  candidates: SeriesRecommendationCandidate[];
  selectedUserIds: string[];
  disabled: boolean;
  onChangeSelectedUserIds: (ids: string[]) => void;
};

function QuickFilterToggle({ label, pressed, onClick }: { label: string; pressed: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition focus:outline-none focus:ring-2 focus:ring-ds-accent ${pressed ? 'border-ds-accent bg-ds-accent/20 text-ds-accent' : 'border-ds-border bg-ds-elevated text-ds-muted hover:text-ds-text'}`}
    >
      {label}
    </button>
  );
}

export function ShareCandidatePicker({ friends, circles, candidates, selectedUserIds, disabled, onChangeSelectedUserIds }: Props) {
  const { t } = useI18n();
  const [circleId, setCircleId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [hideAlreadySaved, setHideAlreadySaved] = useState(false);
  const [onlyMatchingStreaming, setOnlyMatchingStreaming] = useState(false);
  const candidatesById = useMemo(() => new Map(candidates.map((c) => [c.userId, c])), [candidates]);
  const activeCircle = circles.find((c) => c.id === circleId) ?? null;
  const circleMemberIds = useMemo(() => (activeCircle ? new Set(activeCircle.memberUserIds) : null), [activeCircle]);
  const visibleFriends = filterShareCandidates({ friends, candidatesById, circleMemberIds, search, hideAlreadySaved, onlyMatchingStreaming });
  const selectedSet = new Set(selectedUserIds);
  const toggleFriend = (userId: string) => {
    onChangeSelectedUserIds(selectedSet.has(userId) ? selectedUserIds.filter((id) => id !== userId) : [...selectedUserIds, userId]);
  };
  return (
    <div className="space-y-3">
      {circles.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          <QuickFilterToggle label={t('circlesFilterAll')} pressed={circleId === null} onClick={() => setCircleId(null)} />
          {circles.map((circle) => <QuickFilterToggle key={circle.id} label={circle.name} pressed={circleId === circle.id} onClick={() => setCircleId(circle.id)} />)}
        </div>
      ) : null}
      <input
        type="search"
        value={search}
        disabled={disabled}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={t('circlesPickerSearchPlaceholder')}
        className="w-full rounded-control border border-ds-border bg-ds-elevated px-3 py-1.5 text-sm text-ds-text focus:border-ds-accent focus:outline-none"
      />
      <div className="flex flex-wrap gap-1.5">
        <QuickFilterToggle label={t('candFilterHideSaved')} pressed={hideAlreadySaved} onClick={() => setHideAlreadySaved((v) => !v)} />
        <QuickFilterToggle label={t('candFilterMatchingStream')} pressed={onlyMatchingStreaming} onClick={() => setOnlyMatchingStreaming((v) => !v)} />
      </div>
      {visibleFriends.length === 0 ? (
        <p className="py-3 text-center text-xs text-ds-muted">{t('candNoMatchFilters')}</p>
      ) : (
        <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
          {visibleFriends.map((friend) => (
            <ShareCandidateRow key={friend.userId} friend={friend} candidate={candidatesById.get(friend.userId)} selected={selectedSet.has(friend.userId)} disabled={disabled} onToggle={toggleFriend} />
          ))}
        </div>
      )}
    </div>
  );
}
