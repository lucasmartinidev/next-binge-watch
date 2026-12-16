import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ProfileAvatar } from '@/components/profile/ProfileAvatar';
import { useI18n } from '@/hooks/useI18n';
import { LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { FriendCircleSummary } from '@/types/friendCircle';
import type { FriendItem } from '@/types/friendship';
import { CircleFilterBar, type CircleFilterValue } from './CircleFilterBar';
import { FriendCirclesAssignModal } from './FriendCirclesAssignModal';

type Props = {
  friends: FriendItem[];
  circles: FriendCircleSummary[];
  actingId: string | null;
  savingCircles?: boolean;
  onUnfriend: (userId: string) => Promise<void>;
  onBlock: (userId: string) => Promise<void>;
  onSaveFriendCircles: (friendUserId: string, circleIds: string[]) => Promise<unknown>;
};

export function MyFriendsPanel({ friends, circles, actingId, savingCircles = false, onUnfriend, onBlock, onSaveFriendCircles }: Props) {
  const { t, locale } = useI18n();
  const [filter, setFilter] = useState('');
  const [circleFilter, setCircleFilter] = useState<CircleFilterValue>('all');
  const [assignTarget, setAssignTarget] = useState<FriendItem | null>(null);
  const [confirm, setConfirm] = useState<{ mode: 'unfriend' | 'block'; friend: FriendItem } | null>(null);
  const circlesByUser = useMemo(() => {
    const map = new Map<string, FriendCircleSummary[]>();
    for (const c of circles) for (const uid of c.memberUserIds) map.set(uid, [...(map.get(uid) ?? []), c]);
    return map;
  }, [circles]);
  const needle = filter.trim().toLowerCase();
  const visible = friends.filter((f) => {
    const memberOf = circlesByUser.get(f.userId) ?? [];
    if (circleFilter === 'uncategorized' && memberOf.length > 0) return false;
    if (circleFilter !== 'all' && circleFilter !== 'uncategorized' && !memberOf.some((c) => c.id === circleFilter)) return false;
    return !needle || f.username.toLowerCase().includes(needle) || (f.displayName ?? '').toLowerCase().includes(needle);
  });
  if (friends.length === 0) {
    return (
      <div className="rounded-card border border-ds-border bg-ds-surface/80 p-6 text-center">
        <h2 className="font-display text-lg font-bold text-ds-text">{t('friendsEmptyTitle')}</h2>
        <p className="mt-1 text-sm text-ds-muted">{t('friendsEmptyBody')}</p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t('friendsLookupPlaceholder')} aria-label={t('friendsTabList')} className="w-full max-w-sm rounded-control border border-ds-border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
        <CircleFilterBar circles={circles} selected={circleFilter} onSelect={setCircleFilter} />
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {visible.map((friend) => (
          <li key={friend.userId} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-ds-border bg-ds-surface p-4">
            <div className="flex min-w-0 items-center gap-3">
              <ProfileAvatar displayName={friend.displayName} username={friend.username} avatarColor={friend.avatarColor} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-ds-text">{friend.displayName ?? `@${friend.username}`}</p>
                <p className="truncate text-xs text-ds-accent">@{friend.username}</p>
                <p className="text-xs text-ds-muted">{t('friendsSinceLabel').replace('{date}', new Date(friend.friendsSince).toLocaleDateString(locale))}</p>
                {(circlesByUser.get(friend.userId) ?? []).length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {(circlesByUser.get(friend.userId) ?? []).map((c) => <span key={c.id} className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${LIST_COLOR_STYLES[c.color].pill}`}>{c.name}</span>)}
                  </div>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setAssignTarget(friend)} className="min-h-[40px] rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-text hover:bg-ds-elevated">{t('circlesAssignButton')}</button>
              <Link to={`/u/${encodeURIComponent(friend.username)}`} className="min-h-[40px] inline-flex items-center rounded-control border border-ds-accent/40 px-3 py-1.5 text-xs font-semibold text-ds-accent hover:bg-ds-accent/10">{t('friendsViewProfile')}</Link>
              <button type="button" disabled={actingId === friend.userId} onClick={() => setConfirm({ mode: 'unfriend', friend })} className="min-h-[40px] rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-text hover:bg-ds-elevated disabled:opacity-50">{t('friendsUnfriend')}</button>
              <button type="button" disabled={actingId === friend.userId} onClick={() => setConfirm({ mode: 'block', friend })} className="min-h-[40px] rounded-control border border-rose-400/50 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 disabled:opacity-50">{t('friendsBlock')}</button>
            </div>
          </li>
        ))}
      </ul>
      {assignTarget ? <FriendCirclesAssignModal key={assignTarget.userId} isOpen friend={assignTarget} circles={circles} busy={savingCircles} onClose={() => setAssignTarget(null)} onSave={async (id, ids) => { await onSaveFriendCircles(id, ids); setAssignTarget(null); }} /> : null}
      <ConfirmDialog isOpen={confirm !== null} title={confirm?.mode === 'unfriend' ? t('friendsConfirmUnfriendTitle') : t('friendsConfirmBlockTitle').replace('{username}', confirm?.friend.username ?? '')} description={confirm?.mode === 'unfriend' ? t('friendsConfirmUnfriendBody').replace('{username}', confirm?.friend.username ?? '') : t('friendsConfirmBlockBody').replace(/\{username\}/g, confirm?.friend.username ?? '')} confirmLabel={confirm?.mode === 'unfriend' ? t('friendsUnfriend') : t('friendsBlock')} busy={confirm ? actingId === confirm.friend.userId : false} tone="danger" onCancel={() => setConfirm(null)} onConfirm={() => { if (confirm) void (confirm.mode === 'unfriend' ? onUnfriend(confirm.friend.userId) : onBlock(confirm.friend.userId)).then(() => setConfirm(null)); }} />
    </div>
  );
}
