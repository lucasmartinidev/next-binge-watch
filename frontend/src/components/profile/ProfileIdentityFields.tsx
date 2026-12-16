import { useI18n } from '@/hooks/useI18n';
import type { ProfileAvatarColor, ProfileVisibility, ProfileVisibilityKey, ProfileVisibilitySettings } from '@/types/userProfile';
import { ProfileAvatarColorPicker } from './ProfileAvatarColorPicker';
import { VisibilitySelect } from './ProfilePrivacyFields';
import { PROFILE_BIO_MAX, PROFILE_DISPLAY_NAME_MAX, type ProfileErrorTarget } from './userProfileUtils';

type ProfileIdentityFieldsProps = {
  baseId: string;
  username: string;
  displayName: string;
  bio: string;
  avatarColor: ProfileAvatarColor;
  country: string;
  visibility: ProfileVisibilitySettings;
  errorTarget: ProfileErrorTarget;
  errorId?: string;
  onChangeDisplayName: (value: string) => void;
  onChangeBio: (value: string) => void;
  onChangeAvatarColor: (value: ProfileAvatarColor) => void;
  onChangeCountry: (value: string) => void;
  onChangeVisibility: (key: ProfileVisibilityKey, value: ProfileVisibility) => void;
};

function fieldBorderClass(isInvalid: boolean): string {
  return isInvalid ? 'border-rose-400 focus-visible:ring-rose-400' : 'border-ds-border focus-visible:ring-ds-accent';
}

type FieldHeaderProps = {
  htmlFor: string;
  label: string;
  visId: string;
  visValue: ProfileVisibility;
  nowrap?: boolean;
  onChangeVis: (value: ProfileVisibility) => void;
};

function IdentityFieldHeader({ htmlFor, label, visId, visValue, nowrap, onChangeVis }: FieldHeaderProps) {
  const { t } = useI18n();
  const visWord = t('profileVisibilityGroupLabel');
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label htmlFor={htmlFor} className={`${nowrap ? 'whitespace-nowrap ' : ''}text-sm font-semibold text-ds-text`}>{label}</label>
      <VisibilitySelect id={visId} label={visWord} ariaLabel={`${label} — ${visWord}`} value={visValue} onChange={onChangeVis} />
    </div>
  );
}

export function ProfileIdentityFields(props: ProfileIdentityFieldsProps) {
  const { t } = useI18n();
  const { baseId, displayName, bio, country, visibility, errorTarget, errorId } = props;
  const bioCounterId = `${baseId}-bio-counter`;
  const bioDescribedBy = errorTarget === 'bio' && errorId ? `${bioCounterId} ${errorId}` : bioCounterId;
  return (
    <fieldset className="space-y-4 rounded-control border border-ds-border/80 bg-ds-elevated/40 p-4">
      <legend className="px-1 text-xs font-bold uppercase tracking-wider text-ds-accent">{t('profileIdentityGroupHeading')}</legend>
      <div className="space-y-1.5">
        <IdentityFieldHeader htmlFor={`${baseId}-displayName`} label={t('profileDisplayNameLabel')} visId={`${baseId}-vis-displayName`} visValue={visibility.displayName} onChangeVis={(v) => props.onChangeVisibility('displayName', v)} />
        <input id={`${baseId}-displayName`} type="text" maxLength={PROFILE_DISPLAY_NAME_MAX} value={displayName} aria-invalid={errorTarget === 'displayName'} aria-describedby={errorTarget === 'displayName' ? errorId : undefined} onChange={(e) => props.onChangeDisplayName(e.target.value)} placeholder={t('profileDisplayNamePlaceholder')} className={`w-full rounded-control border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus-visible:outline-none focus-visible:ring-2 ${fieldBorderClass(errorTarget === 'displayName')}`} />
      </div>
      <ProfileAvatarColorPicker baseId={baseId} username={props.username} displayName={displayName} avatarColor={props.avatarColor} visibility={visibility.avatar} onChangeColor={props.onChangeAvatarColor} onChangeVisibility={(v) => props.onChangeVisibility('avatar', v)} />
      <div className="space-y-1.5">
        <IdentityFieldHeader htmlFor={`${baseId}-bio`} label={t('profileBioLabel')} visId={`${baseId}-vis-bio`} visValue={visibility.bio} onChangeVis={(v) => props.onChangeVisibility('bio', v)} />
        <textarea id={`${baseId}-bio`} rows={3} maxLength={PROFILE_BIO_MAX} value={bio} aria-invalid={errorTarget === 'bio'} aria-describedby={bioDescribedBy} onChange={(e) => props.onChangeBio(e.target.value)} placeholder={t('profileBioPlaceholder')} className={`w-full rounded-control border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus-visible:outline-none focus-visible:ring-2 ${fieldBorderClass(errorTarget === 'bio')}`} />
        <p id={bioCounterId} className="text-right text-xs text-ds-muted">{bio.length}/{PROFILE_BIO_MAX}</p>
      </div>
      <div className="space-y-1.5">
        <IdentityFieldHeader htmlFor={`${baseId}-country`} label={t('profileCountryInputLabel')} visId={`${baseId}-vis-country`} visValue={visibility.country} nowrap onChangeVis={(v) => props.onChangeVisibility('country', v)} />
        <input id={`${baseId}-country`} type="text" maxLength={2} value={country} aria-invalid={errorTarget === 'country'} aria-describedby={errorTarget === 'country' ? errorId : undefined} onChange={(e) => props.onChangeCountry(e.target.value.toUpperCase())} placeholder={t('profileCountryPlaceholder')} className={`w-28 rounded-control border bg-ds-elevated px-3 py-2 text-sm uppercase text-ds-text focus-visible:outline-none focus-visible:ring-2 ${fieldBorderClass(errorTarget === 'country')}`} />
      </div>
    </fieldset>
  );
}
