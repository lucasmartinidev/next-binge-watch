import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ProfileAvatar } from '@/components/profile/ProfileAvatar';
import { useI18n } from '@/hooks/useI18n';
import type { FriendRequestItem, FriendRequestList } from '@/types/friendship';

type Props = {
  requests: FriendRequestList;
  actingId: string | null;
  onAccept: (requestId: string) => Promise<void>;
  onDecline: (requestId: string) => Promise<void>;
  onCancel: (requestId: string) => Promise<void>;
  onBlock: (userId: string) => Promise<void>;
};

function RequestRow({ item, actingId, children }: { item: FriendRequestItem; actingId: string | null; children: ReactNode }) {
  const busy = actingId === item.id || actingId === item.user.userId;
  return (
    <li className={`flex flex-wrap items-center justify-between gap-3 rounded-card border border-ds-border bg-ds-surface p-4 ${busy ? 'opacity-70' : ''}`}>
      <div className="flex min-w-0 items-center gap-3">
        <ProfileAvatar displayName={item.user.displayName} username={item.user.username} avatarColor={item.user.avatarColor} size="sm" />
        <div className="min-w-0">
          <Link to={`/u/${encodeURIComponent(item.user.username)}`} className="block truncate font-semibold text-ds-text hover:text-ds-accent">{item.user.displayName ?? `@${item.user.username}`}</Link>
          <p className="truncate text-xs text-ds-accent">@{item.user.username}</p>
          {item.message ? <p className="mt-1 rounded border border-ds-border bg-ds-elevated/60 px-2.5 py-1 text-xs italic text-ds-muted">“{item.message}”</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </li>
  );
}

export function FriendRequestsPanel({ requests, actingId, onAccept, onDecline, onCancel, onBlock }: Props) {
  const { t } = useI18n();
  const [blockTarget, setBlockTarget] = useState<{ userId: string; username: string } | null>(null);
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-ds-text">{t('friendsIncomingHeading')}</h2>
        {requests.incoming.length === 0 ? <p className="text-sm text-ds-muted">{t('friendsNoIncoming')}</p> : (
          <ul className="space-y-3">
            {requests.incoming.map((item) => (
              <RequestRow key={item.id} item={item} actingId={actingId}>
                <button type="button" disabled={actingId === item.id} onClick={() => { void onAccept(item.id); }} className="min-h-[40px] rounded-control bg-ds-accent px-3 py-1.5 text-xs font-semibold text-ds-ink shadow-neon disabled:opacity-50">{t('friendsAccept')}</button>
                <button type="button" disabled={actingId === item.id} onClick={() => { void onDecline(item.id); }} className="min-h-[40px] rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-text hover:bg-ds-elevated disabled:opacity-50">{t('friendsDecline')}</button>
                <button type="button" disabled={actingId === item.user.userId} onClick={() => setBlockTarget({ userId: item.user.userId, username: item.user.username })} className="min-h-[40px] rounded-control border border-rose-400/50 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 disabled:opacity-50">{t('friendsBlock')}</button>
              </RequestRow>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-ds-text">{t('friendsSentHeading')}</h2>
        {requests.sent.length === 0 ? <p className="text-sm text-ds-muted">{t('friendsNoSent')}</p> : (
          <ul className="space-y-3">
            {requests.sent.map((item) => (
              <RequestRow key={item.id} item={item} actingId={actingId}>
                <button type="button" disabled={actingId === item.id} onClick={() => { void onCancel(item.id); }} className="min-h-[40px] rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-text hover:bg-ds-elevated disabled:opacity-50">{t('friendsCancelRequest')}</button>
              </RequestRow>
            ))}
          </ul>
        )}
      </section>
      <ConfirmDialog isOpen={blockTarget !== null} title={t('friendsConfirmBlockTitle').replace('{username}', blockTarget?.username ?? '')} description={t('friendsConfirmBlockBody').replace(/\{username\}/g, blockTarget?.username ?? '')} confirmLabel={t('friendsBlock')} busy={blockTarget ? actingId === blockTarget.userId : false} tone="danger" onCancel={() => setBlockTarget(null)} onConfirm={() => { if (blockTarget) void onBlock(blockTarget.userId).then(() => setBlockTarget(null)); }} />
    </div>
  );
}
