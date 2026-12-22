import { X } from 'lucide-react';
import { useId } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import { useProfileEditForm } from '@/hooks/useProfileEditForm';
import type { OwnerUserProfile, UpdateUserProfileInput } from '@/types/userProfile';
import { ProfileAudioPreferenceFields } from './ProfileAudioPreferenceFields';
import { ProfileIdentityFields } from './ProfileIdentityFields';
import { ProfileSectionPrivacyFields } from './ProfilePrivacyFields';

type ProfileEditModalProps = {
  profile: OwnerUserProfile;
  saving: boolean;
  onClose: () => void;
  onSave: (input: UpdateUserProfileInput) => Promise<void>;
};

function ProfileEditModalHeader({ titleId, saving, onClose }: { titleId: string; saving: boolean; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <h2 id={titleId} className="font-display text-xl font-bold text-ds-text">{t('profileEditModalTitle')}</h2>
      <button type="button" onClick={onClose} disabled={saving} aria-label={t('profileEditModalClose')} className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-control border border-ds-border text-ds-muted hover:text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function ProfileEditModalActions({ saving, onClose }: { saving: boolean; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap justify-end gap-2 pt-2">
      <button type="button" onClick={onClose} disabled={saving} className="min-h-[40px] rounded-control border border-ds-border px-4 py-2 text-sm font-semibold text-ds-muted hover:text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">{t('profileCancelButton')}</button>
      <button type="submit" disabled={saving} className="min-h-[40px] rounded-control bg-ds-accent px-5 py-2 text-sm font-bold text-ds-ink shadow-neon hover:brightness-110 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">{saving ? t('profileSavingButton') : t('profileSaveButton')}</button>
    </div>
  );
}

export function ProfileEditModal({ profile, saving, onClose, onSave }: ProfileEditModalProps) {
  const baseId = useId();
  const dialogRef = useDialogFocus(true);
  useEscapeKey(!saving, onClose);
  const { draft, error, errorTarget, alertRef, setField, setVisibility, handleSubmit } = useProfileEditForm({ profile, onSave, onClose });
  const errorId = error ? `${baseId}-error` : undefined;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={`${baseId}-title`} tabIndex={-1} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-panel border border-ds-accent/40 bg-ds-surface p-6 shadow-neon focus:outline-none">
        <ProfileEditModalHeader titleId={`${baseId}-title`} saving={saving} onClose={onClose} />
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
          {error ? <div ref={alertRef} id={errorId} role="alert" className="rounded-control border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-sm text-rose-200">{error}</div> : null}
          <ProfileIdentityFields baseId={baseId} username={profile.username} displayName={draft.displayName} bio={draft.bio} avatarColor={draft.avatarColor} country={draft.country} visibility={draft.visibility} errorTarget={errorTarget} errorId={errorId} onChangeDisplayName={(v) => setField('displayName', v)} onChangeBio={(v) => setField('bio', v)} onChangeAvatarColor={(v) => setField('avatarColor', v)} onChangeCountry={(v) => setField('country', v)} onChangeVisibility={setVisibility} />
          <ProfileAudioPreferenceFields baseId={baseId} audioPreference={draft.audioPreference} preferredAudioLanguage={draft.preferredAudioLanguage} onChangeMode={(v) => setField('audioPreference', v)} onChangeLanguage={(v) => setField('preferredAudioLanguage', v)} />
          <ProfileSectionPrivacyFields baseId={baseId} email={profile.email} visibility={draft.visibility} onChangeVisibility={setVisibility} />
          <ProfileEditModalActions saving={saving} onClose={onClose} />
        </form>
      </div>
    </div>,
    document.body,
  );
}
