import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useFriendshipSummary } from '@/hooks/useFriendshipSummary';
import { useI18n } from '@/hooks/useI18n';
import { useSeriesShareSummary } from '@/hooks/useSeriesShareSummary';
import { acceptFriendRequest, blockUser, cancelFriendRequest, declineFriendRequest, sendFriendRequest, unblockUser, unfriendUser } from '@/services/friendshipApi';
import { ApiClientError } from '@/types/api';
import type { ProfileRelationshipSummary } from '@/types/friendship';
import { FriendInviteModal } from './FriendInviteModal';

type Props = { userId: string; username: string; relationship: ProfileRelationshipSummary; onChanged: () => Promise<void> | void };

const BTN_PRIMARY = 'min-h-[40px] rounded-control bg-ds-accent px-3.5 py-2 text-sm font-semibold text-ds-ink shadow-neon hover:opacity-95 disabled:opacity-50';
const BTN_SECONDARY = 'min-h-[40px] rounded-control border border-ds-border px-3.5 py-2 text-sm font-semibold text-ds-text hover:bg-ds-elevated disabled:opacity-50';
const BTN_DANGER = 'min-h-[40px] rounded-control border border-rose-400/50 bg-rose-500/15 px-3.5 py-2 text-sm font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50';

function ActionButtons({ relationship, busy, onInvite, onConfirm, onRun }: { relationship: ProfileRelationshipSummary; busy: boolean; onInvite: () => void; onConfirm: (mode: 'unfriend' | 'block') => void; onRun: (fn: (locale: 'en' | 'pt-BR') => Promise<unknown>) => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {relationship.status === 'none' ? <button type="button" disabled={busy} onClick={onInvite} className={BTN_PRIMARY}>{t('friendsInviteAction')}</button> : null}
      {relationship.status === 'pending_outgoing' && relationship.requestId ? <><span className="rounded-full border border-ds-accent/40 bg-ds-accent/10 px-2.5 py-1 text-xs font-semibold text-ds-accent">{t('friendsStatusPendingSent')}</span><button type="button" disabled={busy} onClick={() => onRun((l) => cancelFriendRequest(relationship.requestId!, l))} className={BTN_SECONDARY}>{t('friendsCancelRequest')}</button></> : null}
      {relationship.status === 'pending_incoming' && relationship.requestId ? <><span className="rounded-full border border-ds-accent-2/50 bg-ds-accent-2/15 px-2.5 py-1 text-xs font-semibold text-ds-text">{t('friendsStatusPendingIncoming')}</span><button type="button" disabled={busy} onClick={() => onRun((l) => acceptFriendRequest(relationship.requestId!, l))} className={BTN_PRIMARY}>{t('friendsAccept')}</button><button type="button" disabled={busy} onClick={() => onRun((l) => declineFriendRequest(relationship.requestId!, l))} className={BTN_SECONDARY}>{t('friendsDecline')}</button></> : null}
      {relationship.status === 'friends' ? <><span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-200">{t('friendsStatusFriends')}</span><button type="button" disabled={busy} onClick={() => onConfirm('unfriend')} className={BTN_SECONDARY}>{t('friendsUnfriend')}</button></> : null}
      {relationship.status !== 'blocked_by_me' ? <button type="button" disabled={busy} onClick={() => onConfirm('block')} className={BTN_DANGER}>{t('friendsBlock')}</button> : null}
    </div>
  );
}

export function ProfileRelationshipActions({ userId, username, relationship, onChanged }: Props) {
  const { t, locale } = useI18n();
  const { refreshSummary } = useFriendshipSummary();
  const { refreshUnreadCount } = useSeriesShareSummary();
  const [busy, setBusy] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [confirmMode, setConfirmMode] = useState<'unfriend' | 'block' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await Promise.all([refreshSummary(), refreshUnreadCount(), onChanged()]);
      setInviteOpen(false);
      setConfirmMode(null);
    } catch (err: unknown) { setError(err instanceof ApiClientError ? err.message : t('genericError')); } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      {relationship.status === 'blocked_by_me' ? <button type="button" disabled={busy} onClick={() => { void run(() => unblockUser(userId, locale)); }} className={BTN_PRIMARY}>{t('friendsUnblock')}</button> : <ActionButtons relationship={relationship} busy={busy} onInvite={() => setInviteOpen(true)} onConfirm={setConfirmMode} onRun={(fn) => { void run(() => fn(locale)); }} />}
      {relationship.status === 'pending_incoming' && relationship.message ? <p className="rounded-control border border-ds-border bg-ds-elevated/60 px-3 py-1.5 text-xs italic text-ds-muted">“{relationship.message}”</p> : null}
      {error ? <p role="alert" className="text-xs text-rose-300">{error}</p> : null}
      <FriendInviteModal isOpen={inviteOpen} targetUsername={username} busy={busy} error={error} onClose={() => setInviteOpen(false)} onSubmit={(msg) => run(() => sendFriendRequest({ targetUserId: userId, message: msg }, locale))} />
      <ConfirmDialog isOpen={confirmMode !== null} title={confirmMode === 'unfriend' ? t('friendsConfirmUnfriendTitle') : t('friendsConfirmBlockTitle').replace('{username}', username)} description={confirmMode === 'unfriend' ? t('friendsConfirmUnfriendBody').replace('{username}', username) : t('friendsConfirmBlockBody').replace(/\{username\}/g, username)} confirmLabel={confirmMode === 'unfriend' ? t('friendsUnfriend') : t('friendsBlock')} busy={busy} tone="danger" onCancel={() => setConfirmMode(null)} onConfirm={() => { void run(() => (confirmMode === 'unfriend' ? unfriendUser(userId, locale) : blockUser(userId, locale))); }} />
    </div>
  );
}
