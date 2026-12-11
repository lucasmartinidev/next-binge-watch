import { Lock } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProfileEditModal } from '@/components/profile/ProfileEditModal';
import { ProfileHeaderCard } from '@/components/profile/ProfileHeaderCard';
import { ProfileStatsCard } from '@/components/profile/ProfileStatsCard';
import { ProfileSubscriptionsCard } from '@/components/profile/ProfileSubscriptionsCard';
import { hasVisibleProfileDetails } from '@/components/profile/userProfileUtils';
import { useI18n } from '@/hooks/useI18n';
import { useUserProfile } from '@/hooks/useUserProfile';
import type { UpdateUserProfileInput } from '@/types/userProfile';

export function UserProfileView() {
  const { username = '' } = useParams();
  const { t, locale } = useI18n();
  const { profile, loading, notFound, error, saving, reload, updateProfile } = useUserProfile(username, locale);
  const [editing, setEditing] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = async (input: UpdateUserProfileInput) => {
    await updateProfile(input);
    setSavedNotice(true);
  };

  if (loading) return <p role="status" className="py-12 text-center text-sm text-ds-muted">{t('loading')}</p>;
  if (notFound) {
    return (
      <section className="mx-auto max-w-lg rounded-panel border border-ds-border bg-ds-surface p-8 text-center">
        <h1 className="font-display text-2xl font-bold text-ds-text">{t('profileNotFoundTitle')}</h1>
        <p className="mt-2 text-sm text-ds-muted">{t('profileNotFoundBody')}</p>
        <Link to="/" className="mt-5 inline-flex min-h-[40px] items-center rounded-control bg-ds-accent px-4 py-2 text-sm font-bold text-ds-ink">{t('backHome')}</Link>
      </section>
    );
  }
  if (error || !profile) {
    return (
      <section role="alert" className="mx-auto max-w-lg rounded-panel border border-rose-500/40 bg-rose-500/10 p-6 text-center">
        <p className="text-sm text-rose-200">{error ?? t('genericError')}</p>
        <button type="button" onClick={reload} className="mt-4 min-h-[40px] rounded-control border border-ds-border px-4 py-2 text-sm font-semibold text-ds-text">{t('retry')}</button>
      </section>
    );
  }
  const vis = profile.isOwner ? profile.visibility : null;
  const showPrivateFallback = !profile.isOwner && !hasVisibleProfileDetails(profile);
  return (
    <div className="space-y-6">
      {savedNotice ? (
        <div role="status" className="rounded-control border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-medium text-emerald-200">
          {t('profileSavedNotice')}
        </div>
      ) : null}
      <ProfileHeaderCard profile={profile} onEdit={() => { setSavedNotice(false); setEditing(true); }} />
      {showPrivateFallback ? (
        <section className="flex items-center gap-3 rounded-panel border border-ds-border bg-ds-surface/75 p-5 text-sm text-ds-muted">
          <Lock className="h-4 w-4 shrink-0 text-ds-accent" aria-hidden="true" />
          <p>{t('profilePrivateNotice')}</p>
        </section>
      ) : null}
      {profile.stats ? <ProfileStatsCard stats={profile.stats} visibility={vis?.stats} /> : null}
      {profile.subscriptions ? <ProfileSubscriptionsCard subscriptions={profile.subscriptions} visibility={vis?.subscriptions} /> : null}
      {profile.isOwner && editing ? (
        <ProfileEditModal profile={profile} saving={saving} onClose={() => setEditing(false)} onSave={handleSave} />
      ) : null}
    </div>
  );
}
