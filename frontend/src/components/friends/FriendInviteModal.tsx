import { useId, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';

const MAX_MESSAGE_LENGTH = 200;

export type FriendInviteModalProps = {
  isOpen: boolean;
  targetUsername: string;
  busy?: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (message: string | null) => Promise<void> | void;
};

export function FriendInviteModal({ isOpen, targetUsername, busy = false, error = null, onClose, onSubmit }: FriendInviteModalProps) {
  const { t } = useI18n();
  const titleId = useId();
  const errorId = useId();
  const [message, setMessage] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const dialogRef = useDialogFocus(isOpen);
  useEscapeKey(isOpen, () => { if (!busy) onClose(); });
  if (!isOpen) return null;
  const activeError = localError ?? error;
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = message.trim();
    if (trimmed.length > MAX_MESSAGE_LENGTH) { setLocalError(t('friendsInviteMessageTooLong')); return; }
    setLocalError(null);
    await onSubmit(trimmed.length > 0 ? trimmed : null);
  };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="w-full max-w-md rounded-card border border-ds-accent/35 bg-ds-surface p-5 shadow-neon outline-none">
        <h2 id={titleId} className="font-display text-lg font-bold text-ds-text">{t('friendsInviteModalTitle').replace('{username}', targetUsername)}</h2>
        <form onSubmit={(e) => { void handleSubmit(e); }} className="mt-4 space-y-4">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-semibold text-ds-muted">
              <label htmlFor="invite-note-input">{t('friendsInviteMessageLabel')}</label>
              <span>{t('friendsInviteMessageCounter').replace('{count}', String(message.trim().length))}</span>
            </div>
            <textarea id="invite-note-input" rows={3} value={message} onChange={(e) => { setMessage(e.target.value); setLocalError(null); }} placeholder={t('friendsInviteMessagePlaceholder')} aria-invalid={Boolean(activeError)} aria-describedby={activeError ? errorId : undefined} className="w-full rounded-control border border-ds-border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
          </div>
          {activeError ? <p id={errorId} role="alert" className="text-sm text-rose-300">{activeError}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" disabled={busy} onClick={onClose} className="min-h-[40px] rounded-control border border-ds-border px-4 py-2 text-sm font-semibold text-ds-muted hover:bg-ds-elevated hover:text-ds-text disabled:opacity-50">{t('friendsInviteCancel')}</button>
            <button type="submit" disabled={busy} className="min-h-[40px] rounded-control bg-ds-accent px-4 py-2 text-sm font-semibold text-ds-ink shadow-neon hover:opacity-95 disabled:opacity-50">{busy ? t('friendsInviteSending') : t('friendsInviteSubmit')}</button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
