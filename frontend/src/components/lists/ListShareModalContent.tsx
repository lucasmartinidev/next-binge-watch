import { Check, Copy } from 'lucide-react';
import { CircleFriendPicker } from '@/components/friends/CircleFriendPicker';
import { useI18n } from '@/hooks/useI18n';
import type { FriendCircleSummary } from '@/types/friendCircle';
import type { FriendItem } from '@/types/friendship';
import type { ListVisibility } from '@/types/list';

const VISIBILITY_OPTIONS: ReadonlyArray<{ value: ListVisibility; labelKey: 'listVisibilityPrivate' | 'listVisibilitySelected' | 'listVisibilityFriends' | 'listVisibilityPublic'; hintKey: 'listVisibilityPrivateHint' | 'listVisibilitySelectedHint' | 'listVisibilityFriendsHint' | 'listVisibilityPublicHint' }> = [
  { value: 'private', labelKey: 'listVisibilityPrivate', hintKey: 'listVisibilityPrivateHint' },
  { value: 'selected', labelKey: 'listVisibilitySelected', hintKey: 'listVisibilitySelectedHint' },
  { value: 'friends', labelKey: 'listVisibilityFriends', hintKey: 'listVisibilityFriendsHint' },
  { value: 'public', labelKey: 'listVisibilityPublic', hintKey: 'listVisibilityPublicHint' },
];

export function VisibilityRadioGroup({ value, disabled, onChange }: { value: ListVisibility; disabled: boolean; onChange: (next: ListVisibility) => void }) {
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

export function ShareRecipientsSection(props: { visibility: ListVisibility; friends: FriendItem[]; circles: FriendCircleSummary[]; selectedUserIds: string[]; disabled: boolean; onChange: (ids: string[]) => void }) {
  const { t } = useI18n();
  if (props.visibility !== 'selected') return null;
  if (props.friends.length === 0) {
    return <p className="rounded-control border border-ds-border bg-ds-elevated/50 p-3 text-xs text-ds-muted">{t('listShareNoFriends')}</p>;
  }
  return <CircleFriendPicker friends={props.friends} circles={props.circles} selectedUserIds={props.selectedUserIds} onChangeSelectedUserIds={props.onChange} disabled={props.disabled} />;
}

export function ShareModalFooter(props: { saving: boolean; canCopy: boolean; copied: boolean; onCopy: () => void; onClose: () => void; onSave: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ds-border pt-3">
      <div className="flex items-center gap-2">
        {props.canCopy ? <button type="button" onClick={props.onCopy} className="inline-flex items-center gap-1.5 rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-text hover:bg-ds-elevated">{props.copied ? <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}<span>{props.copied ? t('listShareCopiedLink') : t('listShareCopyLink')}</span></button> : null}
        <span aria-live="polite" className="sr-only">{props.copied ? t('listShareCopiedLink') : ''}</span>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={props.onClose} className="rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-muted hover:text-ds-text">{t('listShareCancel')}</button>
        <button type="button" disabled={props.saving} onClick={props.onSave} className="rounded-control bg-ds-accent px-4 py-1.5 text-xs font-semibold text-ds-ink hover:opacity-90 disabled:opacity-50">{props.saving ? t('listShareSaving') : t('listShareSave')}</button>
      </div>
    </div>
  );
}
