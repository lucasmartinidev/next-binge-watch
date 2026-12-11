import { X } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { toErrorMessage } from '@/hooks/asyncErrors';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import { LIST_COLOR_IDS, LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { OwnerUserProfile, ProfileAvatarColor, ProfileVisibility, ProfileVisibilityKey, ProfileVisibilitySettings, UpdateUserProfileInput } from '@/types/userProfile';
import { ProfileSectionPrivacyFields, VisibilitySelect } from './ProfilePrivacyFields';
import { PROFILE_BIO_MAX, PROFILE_DISPLAY_NAME_MAX, validateProfileFormFields } from './userProfileUtils';

type ProfileEditModalProps = {
  profile: OwnerUserProfile;
  saving: boolean;
  onClose: () => void;
  onSave: (input: UpdateUserProfileInput) => Promise<void>;
};

export function ProfileEditModal({ profile, saving, onClose, onSave }: ProfileEditModalProps) {
  const { t } = useI18n();
  const baseId = useId();
  const dialogRef = useDialogFocus(true);
  useEscapeKey(!saving, onClose);
  const [displayName, setDisplayName] = useState(profile.displayName ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [avatarColor, setAvatarColor] = useState<ProfileAvatarColor>(profile.avatarColor);
  const [country, setCountry] = useState(profile.country ?? '');
  const [visibility, setVisibility] = useState<ProfileVisibilitySettings>(profile.visibility);
  const [error, setError] = useState<string | null>(null);
  const updateVis = (key: ProfileVisibilityKey, value: ProfileVisibility) => setVisibility((prev) => ({ ...prev, [key]: value }));
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const key = validateProfileFormFields({ displayName, bio, country });
    if (key) { setError(t(key)); return; }
    setError(null);
    try {
      await onSave({ displayName: displayName.trim() || null, bio: bio.trim() || null, avatarColor, country: country.trim().toUpperCase() || null, visibility });
      onClose();
    } catch (err) { setError(toErrorMessage(err, t('genericError'))); }
  };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={`${baseId}-title`} tabIndex={-1} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-panel border border-ds-accent/40 bg-ds-surface p-6 shadow-neon focus:outline-none">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 id={`${baseId}-title`} className="font-display text-xl font-bold text-ds-text">{t('profileEditModalTitle')}</h2>
          <button type="button" onClick={onClose} disabled={saving} aria-label={t('profileEditModalClose')} className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-control border border-ds-border text-ds-muted hover:text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
          {error ? <div role="alert" className="rounded-control border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-sm text-rose-200">{error}</div> : null}
          <fieldset className="space-y-4 rounded-control border border-ds-border/80 bg-ds-elevated/40 p-4">
            <legend className="px-1 text-xs font-bold uppercase tracking-wider text-ds-accent">{t('profileIdentityGroupHeading')}</legend>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={`${baseId}-displayName`} className="text-sm font-semibold text-ds-text">{t('profileDisplayNameLabel')}</label>
                <VisibilitySelect id={`${baseId}-vis-displayName`} label={t('profileVisibilityGroupLabel')} value={visibility.displayName} onChange={(v) => updateVis('displayName', v)} />
              </div>
              <input id={`${baseId}-displayName`} type="text" maxLength={PROFILE_DISPLAY_NAME_MAX} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder={t('profileDisplayNamePlaceholder')} className="w-full rounded-control border border-ds-border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ds-text">{t('profileAvatarColorLabel')}</span>
                <VisibilitySelect id={`${baseId}-vis-avatar`} label={t('profileVisibilityGroupLabel')} value={visibility.avatar} onChange={(v) => updateVis('avatar', v)} />
              </div>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('profileAvatarColorLabel')}>
                {LIST_COLOR_IDS.map((color) => (
                  <button key={color} type="button" role="radio" aria-checked={avatarColor === color} aria-label={color} onClick={() => setAvatarColor(color)} className={`h-8 w-8 rounded-full border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent ${LIST_COLOR_STYLES[color].swatch} ${avatarColor === color ? 'scale-110 border-white ring-2 ring-ds-accent' : 'border-transparent opacity-75 hover:opacity-100'}`} />
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={`${baseId}-bio`} className="text-sm font-semibold text-ds-text">{t('profileBioLabel')}</label>
                <VisibilitySelect id={`${baseId}-vis-bio`} label={t('profileVisibilityGroupLabel')} value={visibility.bio} onChange={(v) => updateVis('bio', v)} />
              </div>
              <textarea id={`${baseId}-bio`} rows={3} maxLength={PROFILE_BIO_MAX} value={bio} onChange={(e) => setBio(e.target.value)} placeholder={t('profileBioPlaceholder')} className="w-full rounded-control border border-ds-border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent" />
              <p className="text-right text-xs text-ds-muted">{bio.length}/{PROFILE_BIO_MAX}</p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={`${baseId}-country`} className="text-sm font-semibold text-ds-text">{t('profileCountryInputLabel')}</label>
                <VisibilitySelect id={`${baseId}-vis-country`} label={t('profileVisibilityGroupLabel')} value={visibility.country} onChange={(v) => updateVis('country', v)} />
              </div>
              <input id={`${baseId}-country`} type="text" maxLength={2} value={country} onChange={(e) => setCountry(e.target.value.toUpperCase())} placeholder={t('profileCountryPlaceholder')} className="w-28 rounded-control border border-ds-border bg-ds-elevated px-3 py-2 text-sm uppercase text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent" />
            </div>
          </fieldset>
          <ProfileSectionPrivacyFields baseId={baseId} email={profile.email} visibility={visibility} onChangeVisibility={updateVis} />
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} disabled={saving} className="min-h-[40px] rounded-control border border-ds-border px-4 py-2 text-sm font-semibold text-ds-muted hover:text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">{t('profileCancelButton')}</button>
            <button type="submit" disabled={saving} className="min-h-[40px] rounded-control bg-ds-accent px-5 py-2 text-sm font-bold text-ds-ink shadow-neon hover:brightness-110 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">{saving ? t('profileSavingButton') : t('profileSaveButton')}</button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
