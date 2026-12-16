import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useI18n } from './useI18n';
import { getFriendshipSummary } from '@/services/friendshipApi';
import type { FriendshipSummary } from '@/types/friendship';
import {
  DEFAULT_FRIENDSHIP_SUMMARY,
  FriendshipSummaryContext,
} from './friendshipSummaryContextValue';
import { useAuth } from './useAuth';

export function FriendshipSummaryProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const { locale } = useI18n();
  const location = useLocation();
  const [summary, setSummary] = useState<FriendshipSummary>(DEFAULT_FRIENDSHIP_SUMMARY);
  const [loading, setLoading] = useState(false);

  const refreshSummary = useCallback(async () => {
    if (!isAuthenticated) {
      setSummary(DEFAULT_FRIENDSHIP_SUMMARY);
      return;
    }
    setLoading(true);
    try {
      const next = await getFriendshipSummary(locale);
      setSummary(next);
    } catch {
      setSummary((prev) => prev);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, locale]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    if (!isAuthenticated) {
      setSummary(DEFAULT_FRIENDSHIP_SUMMARY);
      return () => controller.abort();
    }
    getFriendshipSummary(locale, controller.signal)
      .then((next) => {
        if (active) setSummary(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      controller.abort();
    };
  }, [isAuthenticated, locale, location.pathname]);

  return (
    <FriendshipSummaryContext.Provider value={{ summary, loading, refreshSummary }}>
      {children}
    </FriendshipSummaryContext.Provider>
  );
}
