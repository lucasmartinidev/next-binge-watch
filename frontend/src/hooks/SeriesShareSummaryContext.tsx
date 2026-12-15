import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { getSeriesShareSummary } from '@/services/seriesShareApi';
import type { SeriesShareSummary } from '@/types/seriesShare';
import { DEFAULT_SERIES_SHARE_SUMMARY, SeriesShareSummaryContext } from './seriesShareSummaryContextValue';
import { useAuth } from './useAuth';
import { useI18n } from './useI18n';

export function SeriesShareSummaryProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const { locale } = useI18n();
  const location = useLocation();
  const [summary, setSummary] = useState<SeriesShareSummary>(DEFAULT_SERIES_SHARE_SUMMARY);
  const [loading, setLoading] = useState(false);

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setSummary(DEFAULT_SERIES_SHARE_SUMMARY);
      return;
    }
    setLoading(true);
    try {
      setSummary(await getSeriesShareSummary(locale));
    } catch {
      setSummary((prev) => prev);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, locale]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    if (!isAuthenticated) return () => controller.abort();
    getSeriesShareSummary(locale, controller.signal)
      .then((next) => { if (active) setSummary(next); })
      .catch(() => undefined);
    return () => { active = false; controller.abort(); };
  }, [isAuthenticated, locale, location.pathname]);

  const effectiveSummary = isAuthenticated ? summary : DEFAULT_SERIES_SHARE_SUMMARY;
  return (
    <SeriesShareSummaryContext.Provider value={{ summary: effectiveSummary, loading, refreshUnreadCount }}>
      {children}
    </SeriesShareSummaryContext.Provider>
  );
}
