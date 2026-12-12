import { useState } from 'react';
import { ErrorState } from '@/components/common/ErrorState';
import { AddFriendPanel } from '@/components/friends/AddFriendPanel';
import { BlockedUsersPanel } from '@/components/friends/BlockedUsersPanel';
import { CirclesPanel } from '@/components/friends/CirclesPanel';
import { FriendRequestsPanel } from '@/components/friends/FriendRequestsPanel';
import { FriendsTabBar, type FriendsTabId } from '@/components/friends/FriendsTabBar';
import { MyFriendsPanel } from '@/components/friends/MyFriendsPanel';
import { useFriendCircles } from '@/hooks/useFriendCircles';
import { useFriendsHub } from '@/hooks/useFriendsHub';
import { useI18n } from '@/hooks/useI18n';

export function FriendsView() {
  const { t } = useI18n();
  const [tab, setTab] = useState<FriendsTabId>('friends');
  const hub = useFriendsHub();
  const circles = useFriendCircles();
  if (hub.loading) return <p role="status" className="py-12 text-center text-sm text-ds-muted">{t('loading')}</p>;
  if (hub.error && hub.friends.length === 0 && hub.requests.incoming.length === 0 && hub.requests.sent.length === 0) {
    return <ErrorState message={hub.error} onRetry={() => { void hub.reload(); }} />;
  }
  const unfriendAndSync = async (id: string) => { await hub.unfriend(id); await circles.reload(); };
  const blockAndSync = async (id: string) => { await hub.block(id); await circles.reload(); };
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-ds-text sm:text-3xl">{t('friendsTitle')}</h1>
        <p className="text-sm text-ds-muted">{t('friendsSubtitle')}</p>
      </header>
      <FriendsTabBar activeTab={tab} friendsCount={hub.friends.length} circlesCount={circles.circles.length} incomingCount={hub.requests.incoming.length} blockedCount={hub.blocked.length} onSelect={setTab} />
      {hub.error ? <p role="alert" className="rounded-control border border-rose-400/40 bg-rose-500/10 px-4 py-2 text-sm text-rose-200">{hub.error}</p> : null}
      <div role="tabpanel">
        {tab === 'friends' ? <MyFriendsPanel friends={hub.friends} circles={circles.circles} actingId={hub.actingId} savingCircles={circles.saving} onUnfriend={unfriendAndSync} onBlock={blockAndSync} onSaveFriendCircles={circles.saveFriendCircles} /> : null}
        {tab === 'circles' ? <CirclesPanel circles={circles.circles} friends={hub.friends} saving={circles.saving} error={circles.error} onCreate={circles.create} onUpdate={circles.update} onDelete={circles.remove} onSaveMembers={circles.saveMembers} /> : null}
        {tab === 'requests' ? <FriendRequestsPanel requests={hub.requests} actingId={hub.actingId} onAccept={hub.accept} onDecline={hub.decline} onCancel={hub.cancel} onBlock={blockAndSync} /> : null}
        {tab === 'add' ? <AddFriendPanel onChanged={() => hub.reload()} /> : null}
        {tab === 'blocked' ? <BlockedUsersPanel blocked={hub.blocked} actingId={hub.actingId} onUnblock={hub.unblock} /> : null}
      </div>
    </div>
  );
}
