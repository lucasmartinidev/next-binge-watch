import { useI18n } from '@/hooks/useI18n';
import type { ProfileVisibility, ProfileVisibilityKey, ProfileVisibilitySettings } from '@/types/userProfile';

type VisibilitySelectProps = {
  id: string;
  label: string;
  ariaLabel?: string;
  value: ProfileVisibility;
  onChange: (value: ProfileVisibility) => void;
};

export function VisibilitySelect({ id, label, ariaLabel, value, onChange }: VisibilitySelectProps) {
  const { t } = useI18n();
  return (
    <div className="flex shrink-0 items-center justify-between gap-2">
      <label htmlFor={id} className="text-xs font-medium text-ds-muted">
        {label}
      </label>
      <select
        id={id}
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value as ProfileVisibility)}
        className="min-h-[36px] rounded-control border border-ds-border bg-ds-elevated px-2.5 py-1 text-xs font-semibold text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent"
      >
        <option value="private">{t('profileVisibilityPrivate')}</option>
        <option value="friends">{t('profileVisibilityFriends')}</option>
        <option value="public">{t('profileVisibilityPublic')}</option>
      </select>
    </div>
  );
}

type SectionPrivacyFieldsProps = {
  baseId: string;
  email: string;
  visibility: ProfileVisibilitySettings;
  onChangeVisibility: (key: ProfileVisibilityKey, value: ProfileVisibility) => void;
};

export function ProfileSectionPrivacyFields({ baseId, email, visibility, onChangeVisibility }: SectionPrivacyFieldsProps) {
  const { t } = useI18n();
  return (
    <fieldset className="space-y-3 rounded-control border border-ds-border/80 bg-ds-elevated/40 p-4">
      <legend className="px-1 text-xs font-bold uppercase tracking-wider text-ds-accent">
        {t('profileSectionsGroupHeading')}
      </legend>
      <div className="rounded-control border border-ds-border/60 bg-ds-surface/70 px-3 py-2 text-xs">
        <p className="font-semibold text-ds-text">
          {t('profileEmailPrivateLabel')}: <span className="break-all font-normal text-ds-muted">{email}</span>
        </p>
        <p className="mt-0.5 text-ds-muted">{t('profileEmailPrivateHint')}</p>
      </div>
      <VisibilitySelect id={`${baseId}-vis-memberSince`} label={t('profileMemberSinceLabel')} value={visibility.memberSince} onChange={(val) => onChangeVisibility('memberSince', val)} />
      <VisibilitySelect id={`${baseId}-vis-stats`} label={t('profileStatsHeading')} value={visibility.stats} onChange={(val) => onChangeVisibility('stats', val)} />
      <VisibilitySelect id={`${baseId}-vis-subscriptions`} label={t('profileSubscriptionsHeading')} value={visibility.subscriptions} onChange={(val) => onChangeVisibility('subscriptions', val)} />
      <div className="space-y-1">
        <VisibilitySelect id={`${baseId}-vis-audioPreference`} label={t('profilePrivacyAudioPreferenceLabel')} value={visibility.audioPreference} onChange={(val) => onChangeVisibility('audioPreference', val)} />
        <p className="text-[11px] text-ds-muted">{t('profilePrivacyAudioPreferenceHint')}</p>
      </div>
      <div className="space-y-1">
        <VisibilitySelect id={`${baseId}-vis-watchingProgress`} label={t('profilePrivacyWatchingProgressLabel')} value={visibility.watchingProgress} onChange={(val) => onChangeVisibility('watchingProgress', val)} />
        <p className="text-[11px] text-ds-muted">{t('profilePrivacyWatchingProgressHint')}</p>
      </div>
      <p className="text-xs text-ds-muted">{t('profileFriendsHint')}</p>
    </fieldset>
  );
}
