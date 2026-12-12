import { useCallback, useEffect, useState } from 'react';
import { getUserProfile, updateOwnProfile } from '@/services/userProfileApi';
import { ApiClientError } from '@/types/api';
import type { Locale } from '@/types/locale';
import type { UpdateUserProfileInput, UserProfile } from '@/types/userProfile';

const HTTP_NOT_FOUND = 404;

export type UseUserProfileState = {
  profile: UserProfile | null;
  loading: boolean;
  notFound: boolean;
  error: string | null;
  saving: boolean;
  reload: () => void;
  updateProfile: (input: UpdateUserProfileInput) => Promise<void>;
};

type LoadCallbacks = {
  onLoaded: (profile: UserProfile) => void;
  onNotFound: () => void;
  onError: (message: string) => void;
  onDone: () => void;
};

function fetchUserProfileIntoState(username: string, locale: Locale, cb: LoadCallbacks): () => void {
  const controller = new AbortController();
  getUserProfile(username, locale, controller.signal)
    .then((loaded) => { if (!controller.signal.aborted) cb.onLoaded(loaded); })
    .catch((err: unknown) => {
      if (controller.signal.aborted) return;
      if (err instanceof ApiClientError && err.status === HTTP_NOT_FOUND) { cb.onNotFound(); return; }
      cb.onError(err instanceof Error ? err.message : '');
    })
    .finally(() => { if (!controller.signal.aborted) cb.onDone(); });
  return () => controller.abort();
}

export function useUserProfile(username: string, locale: Locale): UseUserProfileState {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    setError(null);
    return fetchUserProfileIntoState(username, locale, {
      onLoaded: setProfile,
      onNotFound: () => { setProfile(null); setNotFound(true); },
      onError: (message) => setError(message || null),
      onDone: () => setLoading(false),
    });
  }, [username, locale, reloadTick]);
  const reload = useCallback(() => setReloadTick((n) => n + 1), []);
  const updateProfile = useCallback(async (input: UpdateUserProfileInput) => {
    setSaving(true);
    try { setProfile(await updateOwnProfile(input, locale)); } finally { setSaving(false); }
  }, [locale]);
  return { profile, loading, notFound, error, saving, reload, updateProfile };
}
