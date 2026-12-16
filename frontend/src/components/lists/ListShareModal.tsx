import { Share2, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useFriendCircles } from '@/hooks/useFriendCircles';
import { useFriendsHub } from '@/hooks/useFriendsHub';
import { useI18n } from '@/hooks/useI18n';
import { useListSharing } from '@/hooks/useListSharing';
import type { ListVisibility } from '@/types/list';
import type { ListSharingConfig } from '@/types/sharedList';
import { ShareModalFooter, ShareRecipientsSection, VisibilityRadioGroup } from './ListShareModalContent';

export type ListShareModalProps = {
  isOpen: boolean;
  list: { id: string; name: string } | null;
  onClose: () => void;
  onSaved?: (config: ListSharingConfig) => void;
};

type ShareDraft = { listId: string; visibility: ListVisibility; recipientUserIds: string[] };

function useShareDraftState(listId: string | null, sharing: ListSharingConfig | null) {
  const [draft, setDraft] = useState<ShareDraft | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const visibility = listId && draft?.listId === listId ? draft.visibility : (sharing?.visibility ?? 'private');
  const recipients = listId && draft?.listId === listId ? draft.recipientUserIds : (sharing?.recipients.map((r) => r.userId) ?? []);
  const setVisibility = (v: ListVisibility) => { if (!listId) return; setValidationError(null); setDraft({ listId, visibility: v, recipientUserIds: recipients }); };
  const setRecipients = (ids: string[]) => { if (!listId) return; setValidationError(null); setDraft({ listId, visibility, recipientUserIds: ids }); };
  return { visibility, recipients, validationError, setValidationError, copied, setCopied, setVisibility, setRecipients, resetDraft: () => setDraft(null) };
}

export function ListShareModal({ isOpen, list, onClose, onSaved }: ListShareModalProps) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { sharing, loading, saving, error, save } = useListSharing(isOpen && list ? list.id : null);
  const { friends } = useFriendsHub();
  const { circles } = useFriendCircles();
  const state = useShareDraftState(list?.id ?? null, sharing);
  useEscapeKey(isOpen, onClose);
  if (!isOpen || !list) return null;
  const handleCopy = async () => {
    await navigator.clipboard?.writeText(`${window.location.origin}/u/${encodeURIComponent(user?.username ?? '')}/lists/${encodeURIComponent(list.id)}`);
    state.setCopied(true);
  };
  const handleSave = async () => {
    if (state.visibility === 'selected' && state.recipients.length === 0) { state.setValidationError(t('listShareNeedsRecipient')); return; }
    const updated = await save({ visibility: state.visibility, recipientUserIds: state.visibility === 'selected' ? state.recipients : undefined });
    if (updated) { state.resetDraft(); onSaved?.(updated); onClose(); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="share-modal-title" className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-card border border-ds-border bg-ds-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 id="share-modal-title" className="inline-flex items-center gap-2 font-display text-lg font-bold text-ds-text"><Share2 className="h-4 w-4 text-ds-accent" aria-hidden="true" /><span>{t('listShareModalTitle')}: {list.name}</span></h2>
          <button type="button" onClick={onClose} aria-label={t('listShareCancel')} className="rounded-control p-1 text-ds-muted hover:text-ds-text"><X className="h-4 w-4" /></button>
        </div>
        {loading ? <p role="status" className="py-4 text-sm text-ds-muted">{t('loading')}</p> : (
          <div className="space-y-4">
            <VisibilityRadioGroup value={state.visibility} disabled={saving} onChange={state.setVisibility} />
            <ShareRecipientsSection visibility={state.visibility} friends={friends} circles={circles} selectedUserIds={state.recipients} disabled={saving} onChange={state.setRecipients} />
          </div>
        )}
        {(state.validationError || error) ? <p role="alert" className="text-xs font-medium text-rose-300">{state.validationError ?? error}</p> : null}
        <ShareModalFooter saving={saving} canCopy={state.visibility !== 'private' && Boolean(user?.username)} copied={state.copied} onCopy={() => void handleCopy()} onClose={onClose} onSave={() => void handleSave()} />
      </div>
    </div>
  );
}
