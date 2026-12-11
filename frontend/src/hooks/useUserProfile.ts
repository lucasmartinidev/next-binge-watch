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

export function useUserProfile(username: string, locale: Locale): UseUserProfileState {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setNotFound(false);
    setError(null);
    getUserProfile(username, locale, controller.signal)
      .then((loaded) => {
        if (controller.signal.aborted) return;
        setProfile(loaded);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiClientError && err.status === HTTP_NOT_FOUND) {
          setProfile(null);
          setNotFound(true);
          return;
        }
        setError(err instanceof Error ? err.message : 'Failed to load profile.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [username, locale, reloadTick]);

  const reload = useCallback(() => setReloadTick((n) => n + 1), []);

  const updateProfile = useCallback(async (input: UpdateUserProfileInput) => {
    setSaving(true);
    try {
      const updated = await updateOwnProfile(input, locale);
      setProfile(updated);
    } finally {
      setSaving(false);
    }
  }, [locale]);

  return { profile, loading, notFound, error, saving, reload, updateProfile };
}
