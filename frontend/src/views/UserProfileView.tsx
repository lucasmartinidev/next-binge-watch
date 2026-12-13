import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ProfileRelationshipActions } from '@/components/friends/ProfileRelationshipActions';
import { ListShareModal } from '@/components/lists/ListShareModal';
import { ProfileEditModal } from '@/components/profile/ProfileEditModal';
import { ProfileHeaderCard } from '@/components/profile/ProfileHeaderCard';
import { ProfileListsSection } from '@/components/profile/ProfileListsSection';
import { ProfileStatsCard } from '@/components/profile/ProfileStatsCard';
import { ProfileErrorState, ProfileNotFoundState, ProfilePrivateNotice } from '@/components/profile/ProfileStatusStates';
import { ProfileSubscriptionsCard } from '@/components/profile/ProfileSubscriptionsCard';
import { hasVisibleProfileDetails } from '@/components/profile/userProfileUtils';
import { useI18n } from '@/hooks/useI18n';
import { useProfileLists } from '@/hooks/useProfileLists';
import { useUserProfile } from '@/hooks/useUserProfile';
import type { ProfileVisibleListItem } from '@/types/sharedList';
import type { UpdateUserProfileInput } from '@/types/userProfile';

export function UserProfileView() {
  const { username = '' } = useParams();
  const { t, locale } = useI18n();
  const { profile, loading, notFound, error, saving, reload, updateProfile } = useUserProfile(username, locale);
  const profileLists = useProfileLists(profile?.username);
  const [editing, setEditing] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [shareList, setShareList] = useState<ProfileVisibleListItem | null>(null);
  const handleSave = async (input: UpdateUserProfileInput) => { await updateProfile(input); setSavedNotice(true); };
  if (loading) return <p role="status" className="py-12 text-center text-sm text-ds-muted">{t('loading')}</p>;
  if (notFound) return <ProfileNotFoundState />;
  if (error || !profile) return <ProfileErrorState error={error} onRetry={reload} />;
  const vis = profile.isOwner ? profile.visibility : null;
  const isBlockedByMe = !profile.isOwner && profile.relationship.status === 'blocked_by_me';
  const showPrivateFallback = !profile.isOwner && !isBlockedByMe && !hasVisibleProfileDetails(profile);
  const actionSlot = !profile.isOwner ? <ProfileRelationshipActions userId={profile.userId} username={profile.username} relationship={profile.relationship} onChanged={reload} /> : undefined;
  return (
    <div className="space-y-6">
      {savedNotice ? <div role="status" className="rounded-control border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-medium text-emerald-200">{t('profileSavedNotice')}</div> : null}
      <ProfileHeaderCard profile={profile} onEdit={() => { setSavedNotice(false); setEditing(true); }} actionSlot={actionSlot} />
      {isBlockedByMe ? <p role="status" className="rounded-card border border-ds-border bg-ds-surface p-5 text-sm text-ds-muted">{t('friendsBlockedNotice').replace('{username}', profile.username)}</p> : null}
      {showPrivateFallback ? <ProfilePrivateNotice /> : null}
      {profile.stats ? <ProfileStatsCard stats={profile.stats} visibility={vis?.stats} /> : null}
      {profile.subscriptions ? <ProfileSubscriptionsCard subscriptions={profile.subscriptions} visibility={vis?.subscriptions} /> : null}
      {!isBlockedByMe ? <ProfileListsSection username={profile.username} isOwner={profile.isOwner} lists={profileLists.lists} loading={profileLists.loading} error={profileLists.error} onRetry={() => void profileLists.reload()} onShareList={profile.isOwner ? setShareList : undefined} /> : null}
      {profile.isOwner && editing ? <ProfileEditModal profile={profile} saving={saving} onClose={() => setEditing(false)} onSave={handleSave} /> : null}
      {profile.isOwner ? <ListShareModal isOpen={shareList !== null} list={shareList} onClose={() => setShareList(null)} onSaved={() => void profileLists.reload()} /> : null}
    </div>
  );
}
