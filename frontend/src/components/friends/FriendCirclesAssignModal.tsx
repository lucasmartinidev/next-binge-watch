import { useId, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import { LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { FriendCircleSummary } from '@/types/friendCircle';
import type { FriendItem } from '@/types/friendship';

type Props = {
  isOpen: boolean;
  friend: FriendItem | null;
  circles: FriendCircleSummary[];
  busy?: boolean;
  onClose: () => void;
  onSave: (friendUserId: string, circleIds: string[]) => Promise<void>;
};

export function FriendCirclesAssignModal({ isOpen, friend, circles, busy = false, onClose, onSave }: Props) {
  const { t } = useI18n();
  const titleId = useId();
  const dialogRef = useDialogFocus(isOpen);
  const initialIds = friend ? circles.filter((c) => c.memberUserIds.includes(friend.userId)).map((c) => c.id) : [];
  const [selected, setSelected] = useState<string[]>(initialIds);
  useEscapeKey(isOpen && !busy, onClose);
  if (!isOpen || !friend) return null;
  const toggle = (id: string) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const handleSubmit = async (e: FormEvent) => { e.preventDefault(); await onSave(friend.userId, selected); };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="w-full max-w-sm rounded-card border border-ds-accent/35 bg-ds-surface p-5 shadow-neon outline-none">
        <h2 id={titleId} className="font-display text-lg font-bold text-ds-text">{t('circlesAssignModalTitle').replace('{username}', friend.username)}</h2>
        <form onSubmit={(e) => { void handleSubmit(e); }} className="mt-4 space-y-3">
          {circles.length === 0 ? <p className="text-sm text-ds-muted">{t('circlesEmptyTitle')}</p> : (
            <ul className="max-h-56 space-y-2 overflow-y-auto">
              {circles.map((c) => (
                <li key={c.id}>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-control border border-ds-border bg-ds-elevated/50 px-3 py-2">
                    <input type="checkbox" checked={selected.includes(c.id)} onChange={() => toggle(c.id)} className="h-4 w-4 accent-ds-accent" />
                    <span className={`h-2.5 w-2.5 rounded-full ${LIST_COLOR_STYLES[c.color].swatch}`} aria-hidden="true" />
                    <span className="truncate text-sm font-medium text-ds-text">{c.name}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" disabled={busy} onClick={onClose} className="min-h-[40px] rounded-control border border-ds-border px-4 py-2 text-sm font-semibold text-ds-muted">{t('circlesFormCancel')}</button>
            <button type="submit" disabled={busy || circles.length === 0} className="min-h-[40px] rounded-control bg-ds-accent px-4 py-2 text-sm font-semibold text-ds-ink shadow-neon disabled:opacity-50">{t('circlesAssignSave')}</button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
