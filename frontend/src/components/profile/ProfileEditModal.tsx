import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { toErrorMessage } from '@/hooks/asyncErrors';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import type { OwnerUserProfile, ProfileAvatarColor, ProfileVisibility, ProfileVisibilityKey, ProfileVisibilitySettings, UpdateUserProfileInput } from '@/types/userProfile';
import { ProfileIdentityFields } from './ProfileIdentityFields';
import { ProfileSectionPrivacyFields } from './ProfilePrivacyFields';
import { resolveProfileErrorTarget, validateProfileFormFields, type ProfileErrorTarget } from './userProfileUtils';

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
  const alertRef = useRef<HTMLDivElement>(null);
  useEscapeKey(!saving, onClose);
  const [displayName, setDisplayName] = useState(profile.displayName ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [avatarColor, setAvatarColor] = useState<ProfileAvatarColor>(profile.avatarColor);
  const [country, setCountry] = useState(profile.country ?? '');
  const [visibility, setVisibility] = useState<ProfileVisibilitySettings>(profile.visibility);
  const [error, setError] = useState<string | null>(null);
  const [errorTarget, setErrorTarget] = useState<ProfileErrorTarget>(null);
  const clearError = () => { setError(null); setErrorTarget(null); };
  const updateVis = (key: ProfileVisibilityKey, value: ProfileVisibility) => setVisibility((prev) => ({ ...prev, [key]: value }));
  useEffect(() => {
    if (error && alertRef.current && typeof alertRef.current.scrollIntoView === 'function') {
      alertRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [error]);
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const key = validateProfileFormFields({ displayName, bio, country });
    if (key) { setError(t(key)); setErrorTarget(resolveProfileErrorTarget(key)); return; }
    clearError();
    try {
      await onSave({ displayName: displayName.trim() || null, bio: bio.trim() || null, avatarColor, country: country.trim().toUpperCase() || null, visibility });
      onClose();
    } catch (err) { setError(toErrorMessage(err, t('genericError'))); setErrorTarget('form'); }
  };
  const errorId = error ? `${baseId}-error` : undefined;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={`${baseId}-title`} tabIndex={-1} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-panel border border-ds-accent/40 bg-ds-surface p-6 shadow-neon focus:outline-none">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 id={`${baseId}-title`} className="font-display text-xl font-bold text-ds-text">{t('profileEditModalTitle')}</h2>
          <button type="button" onClick={onClose} disabled={saving} aria-label={t('profileEditModalClose')} className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-control border border-ds-border text-ds-muted hover:text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
          {error ? <div ref={alertRef} id={errorId} role="alert" className="rounded-control border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-sm text-rose-200">{error}</div> : null}
          <ProfileIdentityFields
            baseId={baseId}
            username={profile.username}
            displayName={displayName}
            bio={bio}
            avatarColor={avatarColor}
            country={country}
            visibility={visibility}
            errorTarget={errorTarget}
            errorId={errorId}
            onChangeDisplayName={(val) => { clearError(); setDisplayName(val); }}
            onChangeBio={(val) => { clearError(); setBio(val); }}
            onChangeAvatarColor={(val) => { clearError(); setAvatarColor(val); }}
            onChangeCountry={(val) => { clearError(); setCountry(val); }}
            onChangeVisibility={updateVis}
          />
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
