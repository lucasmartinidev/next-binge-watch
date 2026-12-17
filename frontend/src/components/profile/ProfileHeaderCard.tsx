import { Calendar, Globe2, KeyRound, Pencil } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/hooks/useI18n';
import type { ProfileVisibility, UserProfile } from '@/types/userProfile';
import { ProfileAvatar } from './ProfileAvatar';
import { ProfileVisibilityBadge } from './ProfileVisibilityBadge';
import { formatMemberSince } from './userProfileUtils';

type ProfileHeaderCardProps = { profile: UserProfile; onEdit?: () => void; actionSlot?: ReactNode };

function ProfileIdentityTitle({ profile }: { profile: UserProfile }) {
  const { t } = useI18n();
  const vis = profile.isOwner ? profile.visibility : null;
  if (profile.displayName) {
    return (
      <>
        <div className="flex flex-wrap items-center gap-2">
          <h1 id="profile-username-heading" className="break-words font-display text-2xl font-bold text-ds-text">{profile.displayName}</h1>
          {vis ? <ProfileVisibilityBadge visibility={vis.displayName} /> : null}
        </div>
        <p className="text-sm font-semibold text-ds-accent">@{profile.username}</p>
      </>
    );
  }
  return (
    <>
      <h1 id="profile-username-heading" className="break-words font-display text-2xl font-bold text-ds-accent">@{profile.username}</h1>
      {vis ? <div className="flex flex-wrap items-center gap-2 text-xs text-ds-muted"><span>{t('profileDisplayNameEmpty')}</span><ProfileVisibilityBadge visibility={vis.displayName} /></div> : null}
    </>
  );
}

function ProfileMetaRow({ profile }: { profile: UserProfile }) {
  const { t, locale } = useI18n();
  const vis = profile.isOwner ? profile.visibility : null;
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-ds-muted">
      {profile.country || vis ? (
        <span className="inline-flex items-center gap-1.5">
          {profile.country ? <Globe2 className="h-3.5 w-3.5 text-ds-accent" aria-hidden="true" /> : null}
          <span>{t('profileCountryLabel')}: {profile.country ?? '—'}</span>
          {vis ? <ProfileVisibilityBadge visibility={vis.country} /> : null}
        </span>
      ) : null}
      {profile.memberSince ? (
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-ds-accent" aria-hidden="true" />
          <span>{t('profileMemberSinceLabel')}: {formatMemberSince(profile.memberSince, locale)}</span>
          {vis ? <ProfileVisibilityBadge visibility={vis.memberSince} /> : null}
        </span>
      ) : null}
    </div>
  );
}

function ProfileBioSection({ bio, visibility }: { bio: string | null; visibility?: ProfileVisibility }) {
  const { t } = useI18n();
  return (
    <div className="mt-4 flex flex-wrap items-start justify-between gap-2 border-t border-ds-border/60 pt-4">
      <p className="min-w-0 flex-1 break-words text-sm text-ds-text/90">{bio ?? <span className="text-ds-muted">{t('profileBioEmpty')}</span>}</p>
      {visibility ? <ProfileVisibilityBadge visibility={visibility} /> : null}
    </div>
  );
}

function OwnerActions({ onEdit }: { onEdit: () => void }) {
  const { t } = useI18n();
  return (
    <>
      <button type="button" onClick={onEdit} className="inline-flex min-h-[40px] items-center gap-2 rounded-control border border-ds-accent/60 bg-ds-accent/15 px-4 py-2 text-sm font-semibold text-ds-accent hover:bg-ds-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent"><Pencil className="h-4 w-4" aria-hidden="true" /><span>{t('profileEditAction')}</span></button>
      <Link to="/account/password" className="inline-flex min-h-[40px] items-center gap-2 rounded-control border border-ds-border bg-ds-elevated/80 px-4 py-2 text-sm font-semibold text-ds-text hover:border-ds-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent"><KeyRound className="h-4 w-4 text-ds-accent" aria-hidden="true" /><span>{t('navChangePassword')}</span></Link>
    </>
  );
}

export function ProfileHeaderCard({ profile, onEdit, actionSlot }: ProfileHeaderCardProps) {
  const vis = profile.isOwner ? profile.visibility : null;
  return (
    <section aria-labelledby="profile-username-heading" className="rounded-panel border border-ds-border bg-ds-surface/90 p-6 shadow-card">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-col items-start gap-1.5 sm:items-center">
            <ProfileAvatar displayName={profile.displayName} username={profile.username} avatarColor={profile.avatarColor} />
            {vis ? <ProfileVisibilityBadge visibility={vis.avatar} /> : null}
          </div>
          <div className="min-w-0 space-y-2"><ProfileIdentityTitle profile={profile} /><ProfileMetaRow profile={profile} /></div>
        </div>
        <div className="flex flex-wrap items-center gap-2">{profile.isOwner && onEdit ? <OwnerActions onEdit={onEdit} /> : actionSlot}</div>
      </div>
      {profile.bio || vis ? <ProfileBioSection bio={profile.bio} visibility={vis?.bio} /> : null}
    </section>
  );
}
