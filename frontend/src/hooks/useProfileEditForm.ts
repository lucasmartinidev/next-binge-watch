import { useEffect, useRef, useState, type FormEvent } from 'react';
import { toErrorMessage } from '@/hooks/asyncErrors';
import { useI18n } from '@/hooks/useI18n';
import type { AudioLanguageCode, AudioPreference } from '@/types/audioPreference';
import type {
  OwnerUserProfile,
  ProfileAvatarColor,
  ProfileVisibility,
  ProfileVisibilityKey,
  ProfileVisibilitySettings,
  UpdateUserProfileInput,
} from '@/types/userProfile';
import {
  resolveProfileErrorTarget,
  validateProfileFormFields,
  type ProfileErrorTarget,
} from '@/components/profile/userProfileUtils';

type UseProfileEditFormParams = {
  profile: OwnerUserProfile;
  onSave: (input: UpdateUserProfileInput) => Promise<void>;
  onClose: () => void;
};

export type ProfileFormDraft = {
  displayName: string;
  bio: string;
  avatarColor: ProfileAvatarColor;
  country: string;
  audioPreference: AudioPreference | '';
  preferredAudioLanguage: AudioLanguageCode | '';
  visibility: ProfileVisibilitySettings;
};

function createInitialDraft(profile: OwnerUserProfile): ProfileFormDraft {
  return {
    displayName: profile.displayName ?? '',
    bio: profile.bio ?? '',
    avatarColor: profile.avatarColor,
    country: profile.country ?? '',
    audioPreference: profile.audioPreference ?? '',
    preferredAudioLanguage: profile.preferredAudioLanguage ?? '',
    visibility: profile.visibility,
  };
}

function buildUpdatePayload(draft: ProfileFormDraft): UpdateUserProfileInput {
  return {
    displayName: draft.displayName.trim() || null,
    bio: draft.bio.trim() || null,
    avatarColor: draft.avatarColor,
    country: draft.country.trim().toUpperCase() || null,
    audioPreference: draft.audioPreference || null,
    preferredAudioLanguage: draft.preferredAudioLanguage || null,
    visibility: draft.visibility,
  };
}

export function useProfileEditForm({ profile, onSave, onClose }: UseProfileEditFormParams) {
  const { t } = useI18n();
  const alertRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<ProfileFormDraft>(() => createInitialDraft(profile));
  const [error, setError] = useState<string | null>(null);
  const [errorTarget, setErrorTarget] = useState<ProfileErrorTarget>(null);
  useEffect(() => {
    if (error && alertRef.current && typeof alertRef.current.scrollIntoView === 'function') {
      alertRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [error]);
  const setField = <K extends keyof ProfileFormDraft>(key: K, value: ProfileFormDraft[K]) => {
    setError(null);
    setErrorTarget(null);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };
  const setVisibility = (key: ProfileVisibilityKey, value: ProfileVisibility) => {
    setDraft((prev) => ({ ...prev, visibility: { ...prev.visibility, [key]: value } }));
  };
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const key = validateProfileFormFields(draft);
    if (key) { setError(t(key)); setErrorTarget(resolveProfileErrorTarget(key)); return; }
    setError(null);
    setErrorTarget(null);
    try { await onSave(buildUpdatePayload(draft)); onClose(); } catch (err) { setError(toErrorMessage(err, t('genericError'))); setErrorTarget('form'); }
  };
  return { draft, error, errorTarget, alertRef, setField, setVisibility, handleSubmit };
}
