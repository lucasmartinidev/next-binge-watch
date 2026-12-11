import { Calendar, Globe2, Pencil } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '@/hooks/useI18n';
import type { UserProfile } from '@/types/userProfile';
import { ProfileAvatar } from './ProfileAvatar';
import { ProfileVisibilityBadge } from './ProfileVisibilityBadge';
import { formatMemberSince } from './userProfileUtils';

type ProfileHeaderCardProps = {
  profile: UserProfile;
  onEdit?: () => void;
  actionSlot?: ReactNode;
};

export function ProfileHeaderCard({ profile, onEdit, actionSlot }: ProfileHeaderCardProps) {
  const { t, locale } = useI18n();
  const vis = profile.isOwner ? profile.visibility : null;
  return (
    <section aria-labelledby="profile-username-heading" className="rounded-panel border border-ds-border bg-ds-surface/90 p-6 shadow-card">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-col items-start gap-1.5 sm:items-center">
            <ProfileAvatar displayName={profile.displayName} username={profile.username} avatarColor={profile.avatarColor} />
            {vis ? <ProfileVisibilityBadge visibility={vis.avatar} /> : null}
          </div>
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {profile.displayName ? (
                <h1 id="profile-username-heading" className="break-words font-display text-2xl font-bold text-ds-text">
                  {profile.displayName}
                </h1>
              ) : null}
              {vis ? <ProfileVisibilityBadge visibility={vis.displayName} /> : null}
            </div>
            <p className="text-sm font-semibold text-ds-accent" id={profile.displayName ? undefined : 'profile-username-heading'}>
              @{profile.username}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-ds-muted">
              {profile.country ? (
                <span className="inline-flex items-center gap-1.5">
                  <Globe2 className="h-3.5 w-3.5 text-ds-accent" aria-hidden="true" />
                  <span>{t('profileCountryLabel')}: {profile.country}</span>
                  {vis ? <ProfileVisibilityBadge visibility={vis.country} /> : null}
                </span>
              ) : vis ? (
                <span className="inline-flex items-center gap-1.5">
                  <span>{t('profileCountryLabel')}: —</span>
                  <ProfileVisibilityBadge visibility={vis.country} />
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
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {profile.isOwner && onEdit ? (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-control border border-ds-accent/60 bg-ds-accent/15 px-4 py-2 text-sm font-semibold text-ds-accent hover:bg-ds-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              <span>{t('profileEditAction')}</span>
            </button>
          ) : actionSlot}
        </div>
      </div>
      {profile.bio || vis ? (
        <div className="mt-4 flex flex-wrap items-start justify-between gap-2 border-t border-ds-border/60 pt-4">
          <p className="min-w-0 flex-1 break-words text-sm text-ds-text/90">
            {profile.bio ?? <span className="text-ds-muted">—</span>}
          </p>
          {vis ? <ProfileVisibilityBadge visibility={vis.bio} /> : null}
        </div>
      ) : null}
    </section>
  );
}
