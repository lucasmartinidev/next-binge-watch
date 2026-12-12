import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { ProfileAvatar } from '@/components/profile/ProfileAvatar';
import { useI18n } from '@/hooks/useI18n';
import { LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { FriendCircleSummary } from '@/types/friendCircle';
import type { FriendItem } from '@/types/friendship';

export type CircleFriendPickerProps = {
  friends: FriendItem[];
  circles: FriendCircleSummary[];
  selectedUserIds: string[];
  onChangeSelectedUserIds: (nextUserIds: string[]) => void;
  disabled?: boolean;
};

function SelectedChips({ friends, selectedSet, disabled, onRemove }: { friends: FriendItem[]; selectedSet: Set<string>; disabled: boolean; onRemove: (id: string) => void }) {
  const { t } = useI18n();
  const chosen = friends.filter((f) => selectedSet.has(f.userId));
  if (chosen.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {chosen.map((f) => (
        <span key={f.userId} className="inline-flex items-center gap-1.5 rounded-full border border-ds-accent/40 bg-ds-accent/10 px-2.5 py-1 text-xs font-semibold text-ds-text">
          <span>{f.displayName ?? `@${f.username}`}</span>
          <button type="button" disabled={disabled} onClick={() => onRemove(f.userId)} aria-label={t('circlesPickerRemoveRecipient').replace('{name}', f.displayName ?? `@${f.username}`)} className="rounded-full p-0.5 text-ds-muted hover:text-ds-text disabled:opacity-50">
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
    </div>
  );
}

function CirclePills({ circles, activeCircleId, selectedSet, disabled, onFilter, onBulkToggle }: {
  circles: FriendCircleSummary[]; activeCircleId: string | null; selectedSet: Set<string>; disabled: boolean;
  onFilter: (id: string | null) => void; onBulkToggle: (circle: FriendCircleSummary, allSelected: boolean) => void;
}) {
  const { t } = useI18n();
  const activeCircle = circles.find((c) => c.id === activeCircleId) ?? null;
  const activeAllSelected = Boolean(activeCircle && activeCircle.memberUserIds.length > 0 && activeCircle.memberUserIds.every((id) => selectedSet.has(id)));
  if (circles.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label={t('circlesPickerFilterLabel')}>
      <button type="button" disabled={disabled} aria-pressed={activeCircleId === null} onClick={() => onFilter(null)} className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${activeCircleId === null ? 'border-ds-accent bg-ds-accent text-ds-ink' : 'border-ds-border text-ds-muted hover:text-ds-text'}`}>{t('circlesFilterAll')}</button>
      {circles.map((c) => (
        <button key={c.id} type="button" disabled={disabled} aria-pressed={activeCircleId === c.id} onClick={() => onFilter(activeCircleId === c.id ? null : c.id)} className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${activeCircleId === c.id ? LIST_COLOR_STYLES[c.color].pill : 'border-ds-border text-ds-muted hover:text-ds-text'}`}>
          <span className={`h-2 w-2 rounded-full ${LIST_COLOR_STYLES[c.color].swatch}`} aria-hidden="true" />
          <span>{c.name} ({c.memberCount})</span>
        </button>
      ))}
      {activeCircle && activeCircle.memberUserIds.length > 0 ? (
        <button type="button" disabled={disabled} onClick={() => onBulkToggle(activeCircle, activeAllSelected)} className="ml-auto rounded-control border border-ds-accent/50 px-2.5 py-1 text-xs font-semibold text-ds-accent hover:bg-ds-accent/10">
          {activeAllSelected ? t('circlesPickerDeselectCircle') : t('circlesPickerSelectCircle')}
        </button>
      ) : null}
    </div>
  );
}

export function CircleFriendPicker({ friends, circles, selectedUserIds, onChangeSelectedUserIds, disabled = false }: CircleFriendPickerProps) {
  const { t } = useI18n();
  const [activeCircleId, setActiveCircleId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const selectedSet = useMemo(() => new Set(selectedUserIds), [selectedUserIds]);
  const activeCircle = circles.find((c) => c.id === activeCircleId) ?? null;
  const circleMemberSet = useMemo(() => (activeCircle ? new Set(activeCircle.memberUserIds) : null), [activeCircle]);
  const needle = query.trim().toLowerCase();
  const visible = friends.filter((f) => {
    if (circleMemberSet && !circleMemberSet.has(f.userId)) return false;
    return !needle || f.username.toLowerCase().includes(needle) || (f.displayName ?? '').toLowerCase().includes(needle);
  });
  const toggleOne = (id: string) => onChangeSelectedUserIds(selectedSet.has(id) ? selectedUserIds.filter((x) => x !== id) : [...selectedUserIds, id]);
  const bulkToggle = (circle: FriendCircleSummary, allSelected: boolean) => {
    if (allSelected) {
      const removeSet = new Set(circle.memberUserIds);
      onChangeSelectedUserIds(selectedUserIds.filter((id) => !removeSet.has(id)));
      return;
    }
    onChangeSelectedUserIds([...new Set([...selectedUserIds, ...circle.memberUserIds])]);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold text-ds-muted">
        <span>{t('circlesPickerTitle')}</span>
        <span>{t('circlesPickerSelectedCount').replace('{count}', String(selectedUserIds.length))}</span>
      </div>
      <SelectedChips friends={friends} selectedSet={selectedSet} disabled={disabled} onRemove={(id) => onChangeSelectedUserIds(selectedUserIds.filter((x) => x !== id))} />
      <CirclePills circles={circles} activeCircleId={activeCircleId} selectedSet={selectedSet} disabled={disabled} onFilter={setActiveCircleId} onBulkToggle={bulkToggle} />
      <input type="search" disabled={disabled} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('circlesPickerSearchPlaceholder')} aria-label={t('circlesPickerSearchPlaceholder')} className="w-full rounded-control border border-ds-border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
      {visible.length === 0 ? <p className="text-xs text-ds-muted">{t('circlesPickerEmpty')}</p> : (
        <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
          {visible.map((f) => (
            <li key={f.userId}>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-control border border-ds-border bg-ds-surface px-3 py-2 hover:border-ds-accent/40">
                <input type="checkbox" disabled={disabled} checked={selectedSet.has(f.userId)} onChange={() => toggleOne(f.userId)} className="h-4 w-4 accent-ds-accent" />
                <ProfileAvatar displayName={f.displayName} username={f.username} avatarColor={f.avatarColor} size="sm" />
                <span className="min-w-0 truncate text-sm font-medium text-ds-text">{f.displayName ?? `@${f.username}`} <span className="text-xs text-ds-muted">@{f.username}</span></span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
