import { Send, X } from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { CircleFriendPicker } from '@/components/friends/CircleFriendPicker';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useFriendCircles } from '@/hooks/useFriendCircles';
import { useFriendsHub } from '@/hooks/useFriendsHub';
import { useI18n } from '@/hooks/useI18n';
import { createSeriesShares } from '@/services/seriesShareApi';
import { ApiClientError } from '@/types/api';

export type ShareSeriesModalProps = {
  isOpen: boolean;
  series: { id: number; name: string };
  onClose: () => void;
  onShared?: (deliveredCount: number) => void;
};

function NoteField({ note, disabled, onChange }: { note: string; disabled: boolean; onChange: (v: string) => void }) {
  const { t } = useI18n();
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs font-semibold text-ds-muted">
        <label htmlFor="series-share-note">{t('seriesShareNoteLabel')}</label>
        <span id="series-share-note-counter">{t('seriesShareNoteCounter').replace('{count}', String(note.length))}</span>
      </div>
      <textarea
        id="series-share-note"
        rows={2}
        maxLength={280}
        disabled={disabled}
        value={note}
        aria-describedby="series-share-note-counter"
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('seriesShareNotePlaceholder')}
        className="w-full rounded-control border border-ds-border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none disabled:opacity-50"
      />
    </div>
  );
}

function ZeroFriendsNotice({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  return (
    <div className="space-y-3 rounded-control border border-ds-border bg-ds-elevated/50 p-4 text-sm text-ds-muted">
      <p>{t('seriesShareZeroFriends')}</p>
      <Link to="/friends" onClick={onClose} className="inline-flex rounded-control bg-ds-accent px-3 py-1.5 text-xs font-semibold text-ds-ink hover:opacity-90">{t('seriesShareGoToFriends')}</Link>
    </div>
  );
}

export function ShareSeriesModal({ isOpen, series, onClose, onShared }: ShareSeriesModalProps) {
  const { locale, t } = useI18n();
  const { friends, loading } = useFriendsHub();
  const { circles } = useFriendCircles();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEscapeKey(isOpen, onClose);
  if (!isOpen) return null;
  const handleSubmit = async () => {
    if (selectedIds.length === 0) { setError(t('seriesShareNeedRecipient')); return; }
    setSubmitting(true);
    setError(null);
    try {
      const res = await createSeriesShares({ seriesId: series.id, recipientUserIds: selectedIds, note: note.trim() || null }, locale);
      setSelectedIds([]);
      setNote('');
      onShared?.(res.deliveredCount);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof ApiClientError ? err.message : t('genericError'));
    } finally { setSubmitting(false); }
  };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="share-series-title" className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-card border border-ds-border bg-ds-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 id="share-series-title" className="inline-flex items-center gap-2 font-display text-lg font-bold text-ds-text"><Send className="h-4 w-4 text-ds-accent" aria-hidden="true" /><span>{t('seriesShareModalTitle')}: {series.name}</span></h2>
          <button type="button" onClick={onClose} aria-label={t('seriesShareCancel')} className="rounded-control p-1 text-ds-muted hover:text-ds-text"><X className="h-4 w-4" /></button>
        </div>
        {loading ? <p role="status" className="py-4 text-sm text-ds-muted">{t('loading')}</p> : friends.length === 0 ? <ZeroFriendsNotice onClose={onClose} /> : (
          <div className="space-y-4">
            <CircleFriendPicker friends={friends} circles={circles} selectedUserIds={selectedIds} onChangeSelectedUserIds={(ids) => { setError(null); setSelectedIds(ids); }} disabled={submitting} />
            <NoteField note={note} disabled={submitting} onChange={setNote} />
          </div>
        )}
        {error ? <p role="alert" className="text-xs font-medium text-rose-300">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-ds-border pt-3">
          <button type="button" onClick={onClose} className="rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-muted hover:text-ds-text">{t('seriesShareCancel')}</button>
          {friends.length > 0 ? <button type="button" disabled={submitting} onClick={() => void handleSubmit()} className="rounded-control bg-ds-accent px-4 py-1.5 text-xs font-semibold text-ds-ink hover:opacity-90 disabled:opacity-50">{submitting ? t('seriesShareSubmitting') : t('seriesShareSubmit')}</button> : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
