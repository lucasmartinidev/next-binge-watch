import { Send, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/hooks/useI18n';
import type { FriendCircleSummary } from '@/types/friendCircle';
import type { FriendItem } from '@/types/friendship';
import type { SeriesRecommendationCandidate } from '@/types/seriesShareContext';
import { ShareCandidatePicker } from './ShareCandidatePicker';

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

export type ShareSeriesDialogProps = {
  seriesName: string;
  loading: boolean;
  friends: FriendItem[];
  circles: FriendCircleSummary[];
  candidates: SeriesRecommendationCandidate[];
  selectedIds: string[];
  note: string;
  submitting: boolean;
  error: string | null;
  onSelectIds: (ids: string[]) => void;
  onChangeNote: (note: string) => void;
  onClose: () => void;
  onSubmit: () => void;
};

export function ShareSeriesDialog(props: ShareSeriesDialogProps) {
  const { t } = useI18n();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="share-series-title" className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-card border border-ds-border bg-ds-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 id="share-series-title" className="inline-flex items-center gap-2 font-display text-lg font-bold text-ds-text"><Send className="h-4 w-4 text-ds-accent" aria-hidden="true" /><span>{t('seriesShareModalTitle')}: {props.seriesName}</span></h2>
          <button type="button" onClick={props.onClose} aria-label={t('seriesShareCancel')} className="rounded-control p-1 text-ds-muted hover:text-ds-text"><X className="h-4 w-4" /></button>
        </div>
        {props.loading ? <p role="status" className="py-4 text-sm text-ds-muted">{t('loading')}</p> : props.friends.length === 0 ? <ZeroFriendsNotice onClose={props.onClose} /> : (
          <div className="space-y-4">
            <ShareCandidatePicker friends={props.friends} circles={props.circles} candidates={props.candidates} selectedUserIds={props.selectedIds} onChangeSelectedUserIds={props.onSelectIds} disabled={props.submitting} />
            <NoteField note={props.note} disabled={props.submitting} onChange={props.onChangeNote} />
          </div>
        )}
        {props.error ? <p role="alert" className="text-xs font-medium text-rose-300">{props.error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-ds-border pt-3">
          <button type="button" onClick={props.onClose} className="rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-muted hover:text-ds-text">{t('seriesShareCancel')}</button>
          {props.friends.length > 0 ? <button type="button" disabled={props.submitting} onClick={props.onSubmit} className="rounded-control bg-ds-accent px-4 py-1.5 text-xs font-semibold text-ds-ink hover:opacity-90 disabled:opacity-50">{props.submitting ? t('seriesShareSubmitting') : t('seriesShareSubmit')}</button> : null}
        </div>
      </div>
    </div>
  );
}
