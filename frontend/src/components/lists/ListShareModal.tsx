import { Check, Copy, Share2, X } from 'lucide-react';
import { useState } from 'react';
import { CircleFriendPicker } from '@/components/friends/CircleFriendPicker';
import { useAuth } from '@/hooks/useAuth';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useFriendCircles } from '@/hooks/useFriendCircles';
import { useFriendsHub } from '@/hooks/useFriendsHub';
import { useI18n } from '@/hooks/useI18n';
import { useListSharing } from '@/hooks/useListSharing';
import type { ListVisibility } from '@/types/list';
import type { ListSharingConfig } from '@/types/sharedList';

export type ListShareModalProps = {
  isOpen: boolean;
  list: { id: string; name: string } | null;
  onClose: () => void;
  onSaved?: (config: ListSharingConfig) => void;
};

const VISIBILITY_OPTIONS: ReadonlyArray<{ value: ListVisibility; labelKey: 'listVisibilityPrivate' | 'listVisibilitySelected' | 'listVisibilityFriends' | 'listVisibilityPublic'; hintKey: 'listVisibilityPrivateHint' | 'listVisibilitySelectedHint' | 'listVisibilityFriendsHint' | 'listVisibilityPublicHint' }> = [
  { value: 'private', labelKey: 'listVisibilityPrivate', hintKey: 'listVisibilityPrivateHint' },
  { value: 'selected', labelKey: 'listVisibilitySelected', hintKey: 'listVisibilitySelectedHint' },
  { value: 'friends', labelKey: 'listVisibilityFriends', hintKey: 'listVisibilityFriendsHint' },
  { value: 'public', labelKey: 'listVisibilityPublic', hintKey: 'listVisibilityPublicHint' },
];

function VisibilityRadioGroup({ value, disabled, onChange }: { value: ListVisibility; disabled: boolean; onChange: (next: ListVisibility) => void }) {
  const { t } = useI18n();
  return (
    <div role="radiogroup" aria-label={t('listVisibilityLabel')} className="grid gap-2 sm:grid-cols-2">
      {VISIBILITY_OPTIONS.map((opt) => (
        <button key={opt.value} type="button" role="radio" aria-checked={value === opt.value} disabled={disabled} onClick={() => onChange(opt.value)} className={`rounded-control border p-3 text-left transition ${value === opt.value ? 'border-ds-accent bg-ds-accent/15 text-ds-text' : 'border-ds-border bg-ds-elevated/60 text-ds-muted hover:border-ds-accent/40'}`}>
          <p className="text-sm font-semibold text-ds-text">{t(opt.labelKey)}</p>
          <p className="mt-0.5 text-xs text-ds-muted">{t(opt.hintKey)}</p>
        </button>
      ))}
    </div>
  );
}

function ShareModalFooter({ saving, canCopy, copied, onCopy, onClose, onSave }: { saving: boolean; canCopy: boolean; copied: boolean; onCopy: () => void; onClose: () => void; onSave: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ds-border pt-3">
      <div className="flex items-center gap-2">
        {canCopy ? <button type="button" onClick={onCopy} className="inline-flex items-center gap-1.5 rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-text hover:bg-ds-elevated">{copied ? <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}<span>{copied ? t('listShareCopiedLink') : t('listShareCopyLink')}</span></button> : null}
        <span aria-live="polite" className="text-xs text-emerald-300">{copied ? t('listShareCopiedLink') : ''}</span>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={onClose} className="rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-muted hover:text-ds-text">{t('listShareCancel')}</button>
        <button type="button" disabled={saving} onClick={onSave} className="rounded-control bg-ds-accent px-4 py-1.5 text-xs font-semibold text-ds-ink hover:opacity-90 disabled:opacity-50">{saving ? t('listShareSaving') : t('listShareSave')}</button>
      </div>
    </div>
  );
}

export function ListShareModal({ isOpen, list, onClose, onSaved }: ListShareModalProps) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { sharing, loading, saving, error, save } = useListSharing(isOpen && list ? list.id : null);
  const { friends } = useFriendsHub();
  const { circles } = useFriendCircles();
  const [draft, setDraft] = useState<{ listId: string; visibility: ListVisibility; recipientUserIds: string[] } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  useEscapeKey(isOpen, onClose);
  if (!isOpen || !list) return null;
  const activeVisibility = draft?.listId === list.id ? draft.visibility : (sharing?.visibility ?? 'private');
  const activeRecipients = draft?.listId === list.id ? draft.recipientUserIds : (sharing?.recipients.map((r) => r.userId) ?? []);
  const setVis = (v: ListVisibility) => { setValidationError(null); setDraft({ listId: list.id, visibility: v, recipientUserIds: activeRecipients }); };
  const setRecs = (ids: string[]) => { setValidationError(null); setDraft({ listId: list.id, visibility: activeVisibility, recipientUserIds: ids }); };
  const handleCopy = async () => {
    const url = `${window.location.origin}/u/${encodeURIComponent(user?.username ?? '')}/lists/${encodeURIComponent(list.id)}`;
    await navigator.clipboard?.writeText(url);
    setCopied(true);
  };
  const handleSave = async () => {
    if (activeVisibility === 'selected' && activeRecipients.length === 0) { setValidationError(t('listShareNeedsRecipient')); return; }
    const updated = await save({ visibility: activeVisibility, recipientUserIds: activeVisibility === 'selected' ? activeRecipients : undefined });
    if (updated) { setDraft(null); onSaved?.(updated); onClose(); }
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
            <VisibilityRadioGroup value={activeVisibility} disabled={saving} onChange={setVis} />
            {activeVisibility === 'selected' ? (friends.length === 0 ? <p className="rounded-control border border-ds-border bg-ds-elevated/50 p-3 text-xs text-ds-muted">{t('listShareNoFriends')}</p> : <CircleFriendPicker friends={friends} circles={circles} selectedUserIds={activeRecipients} onChangeSelectedUserIds={setRecs} disabled={saving} />) : null}
          </div>
        )}
        {(validationError || error) ? <p role="alert" className="text-xs font-medium text-rose-300">{validationError ?? error}</p> : null}
        <ShareModalFooter saving={saving} canCopy={activeVisibility !== 'private' && Boolean(user?.username)} copied={copied} onCopy={() => void handleCopy()} onClose={onClose} onSave={() => void handleSave()} />
      </div>
    </div>
  );
}
