import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ProfileAvatar } from '@/components/profile/ProfileAvatar';
import { useFriendshipSummary } from '@/hooks/useFriendshipSummary';
import { useUsernameLookup } from '@/hooks/useUsernameLookup';
import { useI18n } from '@/hooks/useI18n';
import { acceptFriendRequest, cancelFriendRequest, declineFriendRequest, sendFriendRequest, unblockUser } from '@/services/friendshipApi';
import { ApiClientError } from '@/types/api';
import type { UsernameLookupResult } from '@/types/friendship';
import { FriendInviteModal } from './FriendInviteModal';

type Props = { onChanged: () => Promise<void> };

function LookupResultCard({ result, busy, onInvite, onAction }: { result: UsernameLookupResult; busy: boolean; onInvite: () => void; onAction: (fn: () => Promise<unknown>) => void }) {
  const { t, locale } = useI18n();
  const rel = result.relationship;
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-ds-border bg-ds-surface p-4">
      <div className="flex items-center gap-3">
        <ProfileAvatar displayName={result.displayName} username={result.username} avatarColor={result.avatarColor} size="sm" />
        <div>
          <p className="font-semibold text-ds-text">{result.displayName ?? `@${result.username}`}</p>
          <p className="text-xs text-ds-accent">@{result.username}</p>
          {result.isSelf ? <p className="text-xs text-ds-muted">{t('friendsLookupSelfNote')}</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link to={`/u/${encodeURIComponent(result.username)}`} className="min-h-[40px] inline-flex items-center rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-text hover:bg-ds-elevated">{t('friendsViewProfile')}</Link>
        {!result.isSelf && rel?.status === 'none' ? <button type="button" disabled={busy} onClick={onInvite} className="min-h-[40px] rounded-control bg-ds-accent px-3.5 py-1.5 text-xs font-semibold text-ds-ink shadow-neon">{t('friendsInviteAction')}</button> : null}
        {!result.isSelf && rel?.status === 'pending_outgoing' && rel.requestId ? <button type="button" disabled={busy} onClick={() => onAction(() => cancelFriendRequest(rel.requestId!, locale))} className="min-h-[40px] rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-text">{t('friendsCancelRequest')}</button> : null}
        {!result.isSelf && rel?.status === 'pending_incoming' && rel.requestId ? (
          <>
            <button type="button" disabled={busy} onClick={() => onAction(() => acceptFriendRequest(rel.requestId!, locale))} className="min-h-[40px] rounded-control bg-ds-accent px-3 py-1.5 text-xs font-semibold text-ds-ink">{t('friendsAccept')}</button>
            <button type="button" disabled={busy} onClick={() => onAction(() => declineFriendRequest(rel.requestId!, locale))} className="min-h-[40px] rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-text">{t('friendsDecline')}</button>
          </>
        ) : null}
        {!result.isSelf && rel?.status === 'friends' ? <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-200">{t('friendsStatusFriends')}</span> : null}
        {!result.isSelf && rel?.status === 'blocked_by_me' ? <button type="button" disabled={busy} onClick={() => onAction(() => unblockUser(result.userId, locale))} className="min-h-[40px] rounded-control bg-ds-accent px-3 py-1.5 text-xs font-semibold text-ds-ink">{t('friendsUnblock')}</button> : null}
      </div>
    </div>
  );
}

export function AddFriendPanel({ onChanged }: Props) {
  const { t, locale } = useI18n();
  const { refreshSummary } = useFriendshipSummary();
  const { query, setQuery, result, searching, error, notFound, search } = useUsernameLookup();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const handleSubmit = (e: FormEvent) => { e.preventDefault(); setActionError(null); void search(); };
  const runAction = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      await Promise.all([refreshSummary(), onChanged(), search(query)]);
      setInviteOpen(false);
    } catch (err: unknown) {
      setActionError(err instanceof ApiClientError ? err.message : t('genericError'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3 rounded-card border border-ds-border bg-ds-surface p-4">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="exact-username-input" className="mb-1 block text-xs font-semibold text-ds-muted">{t('friendsLookupLabel')}</label>
          <input id="exact-username-input" type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('friendsLookupPlaceholder')} className="w-full rounded-control border border-ds-border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
        </div>
        <button type="submit" disabled={searching} className="min-h-[40px] rounded-control bg-ds-accent px-4 py-2 text-sm font-semibold text-ds-ink shadow-neon disabled:opacity-50">{t('friendsLookupSubmit')}</button>
      </form>
      {error || actionError ? <p role="alert" className="text-sm text-rose-300">{error ?? actionError}</p> : null}
      {notFound ? <p role="status" className="rounded-card border border-ds-border bg-ds-surface p-4 text-sm text-ds-muted">{t('friendsLookupNotFound')}</p> : null}
      {result ? <LookupResultCard result={result} busy={busy} onInvite={() => setInviteOpen(true)} onAction={(fn) => { void runAction(fn); }} /> : null}
      {result ? <FriendInviteModal isOpen={inviteOpen} targetUsername={result.username} busy={busy} error={actionError} onClose={() => setInviteOpen(false)} onSubmit={(msg) => runAction(() => sendFriendRequest({ targetUserId: result.userId, message: msg }, locale))} /> : null}
    </div>
  );
}
