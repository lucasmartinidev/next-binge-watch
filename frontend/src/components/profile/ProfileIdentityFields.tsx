import { useI18n } from '@/hooks/useI18n';
import type { TranslationKey } from '@/i18n/en';
import { LIST_COLOR_IDS, LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { ProfileAvatarColor, ProfileVisibility, ProfileVisibilityKey, ProfileVisibilitySettings } from '@/types/userProfile';
import { ProfileAvatar } from './ProfileAvatar';
import { VisibilitySelect } from './ProfilePrivacyFields';
import { PROFILE_BIO_MAX, PROFILE_DISPLAY_NAME_MAX, type ProfileErrorTarget } from './userProfileUtils';

const COLOR_LABEL_KEYS: Record<ProfileAvatarColor, TranslationKey> = {
  cyan: 'profileColorCyan',
  violet: 'profileColorViolet',
  pink: 'profileColorPink',
  amber: 'profileColorAmber',
  emerald: 'profileColorEmerald',
  orange: 'profileColorOrange',
  sky: 'profileColorSky',
  yellow: 'profileColorYellow',
};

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

export function ProfileIdentityFields(props: ProfileIdentityFieldsProps) {
  const { t } = useI18n();
  const { baseId, username, displayName, bio, avatarColor, country, visibility, errorTarget, errorId } = props;
  const visWord = t('profileVisibilityGroupLabel');
  const bioCounterId = `${baseId}-bio-counter`;
  const bioDescribedBy = errorTarget === 'bio' && errorId ? `${bioCounterId} ${errorId}` : bioCounterId;
  return (
    <fieldset className="space-y-4 rounded-control border border-ds-border/80 bg-ds-elevated/40 p-4">
      <legend className="px-1 text-xs font-bold uppercase tracking-wider text-ds-accent">{t('profileIdentityGroupHeading')}</legend>
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`${baseId}-displayName`} className="text-sm font-semibold text-ds-text">{t('profileDisplayNameLabel')}</label>
          <VisibilitySelect id={`${baseId}-vis-displayName`} label={visWord} ariaLabel={`${t('profileDisplayNameLabel')} — ${visWord}`} value={visibility.displayName} onChange={(v) => props.onChangeVisibility('displayName', v)} />
        </div>
        <input id={`${baseId}-displayName`} type="text" maxLength={PROFILE_DISPLAY_NAME_MAX} value={displayName} aria-invalid={errorTarget === 'displayName'} aria-describedby={errorTarget === 'displayName' ? errorId : undefined} onChange={(e) => props.onChangeDisplayName(e.target.value)} placeholder={t('profileDisplayNamePlaceholder')} className={`w-full rounded-control border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus-visible:outline-none focus-visible:ring-2 ${fieldBorderClass(errorTarget === 'displayName')}`} />
      </div>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-ds-text">{t('profileAvatarColorLabel')}</span>
          <VisibilitySelect id={`${baseId}-vis-avatar`} label={visWord} ariaLabel={`${t('profileAvatarColorLabel')} — ${visWord}`} value={visibility.avatar} onChange={(v) => props.onChangeVisibility('avatar', v)} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ProfileAvatar displayName={displayName.trim() || null} username={username} avatarColor={avatarColor} size="sm" />
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('profileAvatarColorLabel')}>
            {LIST_COLOR_IDS.map((color) => (
              <button key={color} type="button" role="radio" aria-checked={avatarColor === color} aria-label={t(COLOR_LABEL_KEYS[color])} onClick={() => props.onChangeAvatarColor(color)} className={`h-8 w-8 rounded-full border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent ${LIST_COLOR_STYLES[color].swatch} ${avatarColor === color ? 'scale-110 border-white ring-2 ring-ds-accent' : 'border-transparent opacity-75 hover:opacity-100'}`} />
            ))}
          </div>
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`${baseId}-bio`} className="text-sm font-semibold text-ds-text">{t('profileBioLabel')}</label>
          <VisibilitySelect id={`${baseId}-vis-bio`} label={visWord} ariaLabel={`${t('profileBioLabel')} — ${visWord}`} value={visibility.bio} onChange={(v) => props.onChangeVisibility('bio', v)} />
        </div>
        <textarea id={`${baseId}-bio`} rows={3} maxLength={PROFILE_BIO_MAX} value={bio} aria-invalid={errorTarget === 'bio'} aria-describedby={bioDescribedBy} onChange={(e) => props.onChangeBio(e.target.value)} placeholder={t('profileBioPlaceholder')} className={`w-full rounded-control border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus-visible:outline-none focus-visible:ring-2 ${fieldBorderClass(errorTarget === 'bio')}`} />
        <p id={bioCounterId} className="text-right text-xs text-ds-muted">{bio.length}/{PROFILE_BIO_MAX}</p>
      </div>
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`${baseId}-country`} className="whitespace-nowrap text-sm font-semibold text-ds-text">{t('profileCountryInputLabel')}</label>
          <VisibilitySelect id={`${baseId}-vis-country`} label={visWord} ariaLabel={`${t('profileCountryInputLabel')} — ${visWord}`} value={visibility.country} onChange={(v) => props.onChangeVisibility('country', v)} />
        </div>
        <input id={`${baseId}-country`} type="text" maxLength={2} value={country} aria-invalid={errorTarget === 'country'} aria-describedby={errorTarget === 'country' ? errorId : undefined} onChange={(e) => props.onChangeCountry(e.target.value.toUpperCase())} placeholder={t('profileCountryPlaceholder')} className={`w-28 rounded-control border bg-ds-elevated px-3 py-2 text-sm uppercase text-ds-text focus-visible:outline-none focus-visible:ring-2 ${fieldBorderClass(errorTarget === 'country')}`} />
      </div>
    </fieldset>
  );
}
