import { useId, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { ProfileAvatar } from '@/components/profile/ProfileAvatar';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import type { FriendCircleSummary } from '@/types/friendCircle';
import type { FriendItem } from '@/types/friendship';

type Props = {
  isOpen: boolean;
  circle: FriendCircleSummary | null;
  friends: FriendItem[];
  busy?: boolean;
  onClose: () => void;
  onSave: (circleId: string, friendUserIds: string[]) => Promise<void>;
};

export function CircleMembersModal({ isOpen, circle, friends, busy = false, onClose, onSave }: Props) {
  const { t } = useI18n();
  const titleId = useId();
  const dialogRef = useDialogFocus(isOpen);
  const [selected, setSelected] = useState<string[]>(circle?.memberUserIds ?? []);
  const [filter, setFilter] = useState('');
  useEscapeKey(isOpen && !busy, onClose);
  if (!isOpen || !circle) return null;
  const selectedSet = new Set(selected);
  const needle = filter.trim().toLowerCase();
  const visible = friends.filter((f) => !needle || f.username.toLowerCase().includes(needle) || (f.displayName ?? '').toLowerCase().includes(needle));
  const toggle = (id: string) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const handleSubmit = async (e: FormEvent) => { e.preventDefault(); await onSave(circle.id, selected); };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="w-full max-w-md rounded-card border border-ds-accent/35 bg-ds-surface p-5 shadow-neon outline-none">
        <h2 id={titleId} className="font-display text-lg font-bold text-ds-text">{t('circlesMembersModalTitle').replace('{name}', circle.name)}</h2>
        <form onSubmit={(e) => { void handleSubmit(e); }} className="mt-4 space-y-3">
          {friends.length === 0 ? <p className="text-sm text-ds-muted">{t('circlesMembersEmpty')}</p> : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t('circlesMembersSearchPlaceholder')} aria-label={t('circlesMembersSearchPlaceholder')} className="min-w-0 flex-1 rounded-control border border-ds-border bg-ds-elevated px-3 py-1.5 text-sm text-ds-text" />
                <button type="button" onClick={() => setSelected(friends.map((f) => f.userId))} className="text-xs font-semibold text-ds-accent hover:underline">{t('circlesMembersSelectAll')}</button>
                <button type="button" onClick={() => setSelected([])} className="text-xs font-semibold text-ds-muted hover:underline">{t('circlesMembersClear')}</button>
              </div>
              <ul className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
                {visible.map((f) => (
                  <li key={f.userId}>
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-control border border-ds-border bg-ds-elevated/50 px-3 py-2">
                      <input type="checkbox" checked={selectedSet.has(f.userId)} onChange={() => toggle(f.userId)} className="h-4 w-4 accent-ds-accent" />
                      <ProfileAvatar displayName={f.displayName} username={f.username} avatarColor={f.avatarColor} size="sm" />
                      <span className="min-w-0 truncate text-sm text-ds-text">{f.displayName ?? `@${f.username}`} <span className="text-xs text-ds-muted">@{f.username}</span></span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" disabled={busy} onClick={onClose} className="min-h-[40px] rounded-control border border-ds-border px-4 py-2 text-sm font-semibold text-ds-muted">{t('circlesFormCancel')}</button>
            <button type="submit" disabled={busy || friends.length === 0} className="min-h-[40px] rounded-control bg-ds-accent px-4 py-2 text-sm font-semibold text-ds-ink shadow-neon disabled:opacity-50">{t('circlesMembersSave')}</button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
